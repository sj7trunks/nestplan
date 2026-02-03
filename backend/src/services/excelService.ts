import * as XLSX from 'xlsx';
import { PrismaClient } from '@prisma/client';
import { calculateAge } from '../utils/calculations.js';

const prisma = new PrismaClient();

interface ExportData {
  userId: string;
}

export async function exportToExcel(data: ExportData): Promise<Buffer> {
  const { userId } = data;

  // Get user info
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error('User not found');
  }

  // Get accounts
  const accounts = await prisma.account.findMany({
    where: { userId },
    orderBy: { displayOrder: 'asc' },
  });

  // Get yearly data
  const yearlyData = await prisma.yearlyData.findMany({
    where: { userId },
    orderBy: { year: 'asc' },
    include: { account: true },
  });

  // Group by year
  const yearMap = new Map<number, Record<string, any>>();

  for (const data of yearlyData) {
    if (!yearMap.has(data.year)) {
      yearMap.set(data.year, {
        Year: data.year,
        Age: calculateAge(user.birthYear, data.year),
      });
    }

    const row = yearMap.get(data.year)!;
    const accountName = data.account.name;

    row[`${accountName} Starting`] = data.startingAmount;
    row[`${accountName} Contribution`] = data.contributionAmount;
    row[`${accountName} End`] = data.endAmount;
  }

  // Calculate totals
  for (const [year, row] of yearMap) {
    let total = 0;
    for (const account of accounts) {
      total += row[`${account.name} End`] || 0;
    }
    row['Total Amount'] = total;
    row['If I Retired This Year'] = total * 0.04;
  }

  // Convert to array and sort
  const rows = Array.from(yearMap.values()).sort((a, b) => a.Year - b.Year);

  // Create workbook
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Retirement Projections');

  // Generate buffer
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  return buffer;
}

interface ImportResult {
  success: boolean;
  yearsImported: number;
  errors: string[];
}

interface YearAccountData {
  startingAmount?: number;
  contributionAmount?: number;
  endAmount?: number;
}

export async function importFromExcel(
  userId: string,
  fileBuffer: Buffer
): Promise<ImportResult> {
  const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet);

  const errors: string[] = [];
  let yearsImported = 0;

  // Get user info
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    return { success: false, yearsImported: 0, errors: ['User not found'] };
  }

  // Get existing accounts
  const accounts = await prisma.account.findMany({
    where: { userId },
  });

  const accountMap = new Map<string, typeof accounts[0]>();
  for (const account of accounts) {
    accountMap.set(account.name.toLowerCase(), account);
  }

  // Collect all account names mentioned in the file
  const accountNamesInFile = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      const match = key.match(/^(.+?)\s+(Starting|Contribution|End)$/i);
      if (match) {
        accountNamesInFile.add(match[1]);
      }
    }
  }

  // Create any missing accounts before processing data
  for (const accountName of accountNamesInFile) {
    if (!accountMap.has(accountName.toLowerCase())) {
      const newAccount = await prisma.account.create({
        data: {
          userId,
          name: accountName,
          type: 'CUSTOM',
          expectedInterestRate: 0.07,
          contributionAmount: 0,
          displayOrder: accountMap.size,
        },
      });
      accountMap.set(accountName.toLowerCase(), newAccount);
    }
  }

  // First pass: collect all data for each year/account combination
  const dataMap = new Map<string, { year: number; accountId: string; data: YearAccountData }>();

  for (const row of rows) {
    const year = row['Year'] as number;
    if (!year || typeof year !== 'number') {
      errors.push(`Invalid year in row: ${JSON.stringify(row)}`);
      continue;
    }

    // Process each column that matches account pattern
    for (const [key, value] of Object.entries(row)) {
      if (key === 'Year' || key === 'Age' || key === 'Total Amount' || key === 'If I Retired This Year') {
        continue;
      }

      // Try to match column to account
      const match = key.match(/^(.+?)\s+(Starting|Contribution|End)$/i);
      if (!match) continue;

      const accountName = match[1].toLowerCase();
      const fieldType = match[2].toLowerCase();
      const account = accountMap.get(accountName);

      if (!account) continue;

      const mapKey = `${year}-${account.id}`;
      if (!dataMap.has(mapKey)) {
        dataMap.set(mapKey, {
          year,
          accountId: account.id,
          data: {},
        });
      }

      const numValue = typeof value === 'number' ? value : parseFloat(value as string) || 0;
      const entry = dataMap.get(mapKey)!;

      if (fieldType === 'starting') entry.data.startingAmount = numValue;
      if (fieldType === 'contribution') entry.data.contributionAmount = numValue;
      if (fieldType === 'end') entry.data.endAmount = numValue;
    }
  }

  // Second pass: upsert complete records
  const processedYears = new Set<number>();

  for (const { year, accountId, data } of dataMap.values()) {
    const account = [...accountMap.values()].find(a => a.id === accountId);
    if (!account) continue;

    // Get existing data to preserve any fields not in the import
    const existing = await prisma.yearlyData.findUnique({
      where: {
        userId_accountId_year: {
          userId,
          accountId,
          year,
        },
      },
    });

    const startingAmount = data.startingAmount ?? existing?.startingAmount ?? 0;
    const contributionAmount = data.contributionAmount ?? existing?.contributionAmount ?? 0;
    const endAmount = data.endAmount ?? existing?.endAmount ?? 0;

    await prisma.yearlyData.upsert({
      where: {
        userId_accountId_year: {
          userId,
          accountId,
          year,
        },
      },
      create: {
        userId,
        accountId,
        year,
        startingAmount,
        contributionAmount,
        endAmount,
        interestRate: account.expectedInterestRate,
        isProjected: false,
      },
      update: {
        startingAmount,
        contributionAmount,
        endAmount,
        interestRate: account.expectedInterestRate,
        isProjected: false,
      },
    });

    processedYears.add(year);
  }

  yearsImported = processedYears.size;

  return {
    success: errors.length === 0,
    yearsImported,
    errors,
  };
}
