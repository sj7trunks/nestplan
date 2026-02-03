import { PrismaClient, Account, YearlyData } from '@prisma/client';
import {
  calculateYearEndBalance,
  getContributionForYear,
  calculateAge,
  getCurrentYear,
} from '../utils/calculations.js';

const prisma = new PrismaClient();

interface ProjectionInput {
  userId: string;
  startYear?: number;
  endAge?: number;
}

interface AccountProjection {
  accountId: string;
  year: number;
  startingAmount: number;
  contributionAmount: number;
  endAmount: number;
  interestRate: number;
  isProjected: boolean;
}

export async function generateProjections(input: ProjectionInput): Promise<YearlyData[]> {
  const { userId, endAge = 65 } = input;

  // Get user info
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error('User not found');
  }

  // Get active accounts
  const accounts = await prisma.account.findMany({
    where: { userId, isActive: true },
    orderBy: { displayOrder: 'asc' },
  });

  if (accounts.length === 0) {
    return [];
  }

  const currentYear = input.startYear || getCurrentYear();
  const currentAge = calculateAge(user.birthYear, currentYear);
  const yearsToProject = Math.max(endAge - currentAge, 1);
  const endYear = currentYear + yearsToProject;

  // Get existing yearly data to preserve historical entries
  const existingData = await prisma.yearlyData.findMany({
    where: {
      userId,
      year: { gte: currentYear },
    },
    orderBy: { year: 'asc' },
  });

  // Create a map of existing data by account and year
  const existingMap = new Map<string, YearlyData>();
  for (const data of existingData) {
    existingMap.set(`${data.accountId}-${data.year}`, data);
  }

  const projections: AccountProjection[] = [];

  for (const account of accounts) {
    let previousEndAmount = 0;

    // Find starting balance for first year
    const firstYearExisting = existingMap.get(`${account.id}-${currentYear}`);
    if (firstYearExisting && !firstYearExisting.isProjected) {
      previousEndAmount = firstYearExisting.startingAmount;
    } else {
      // Get last year's data if available
      const lastYearData = await prisma.yearlyData.findFirst({
        where: { accountId: account.id, year: currentYear - 1 },
      });
      previousEndAmount = lastYearData?.endAmount || 0;
    }

    for (let year = currentYear; year <= endYear; year++) {
      const yearsFromBase = year - currentYear;
      const existingEntry = existingMap.get(`${account.id}-${year}`);

      // Skip non-projected (historical) data - preserve it as-is
      if (existingEntry && !existingEntry.isProjected) {
        // Use endAmount if it exists, otherwise calculate from starting + contribution
        previousEndAmount = existingEntry.endAmount > 0
          ? existingEntry.endAmount
          : calculateYearEndBalance(
              existingEntry.startingAmount,
              existingEntry.contributionAmount,
              account.expectedInterestRate
            );
        continue;
      }

      const startingAmount = year === currentYear
        ? previousEndAmount
        : previousEndAmount;

      const contributionAmount = getContributionForYear(
        account.contributionAmount,
        account.contributionIncreaseType as 'FIXED' | 'PERCENTAGE',
        account.contributionIncreaseValue,
        yearsFromBase
      );

      const endAmount = calculateYearEndBalance(
        startingAmount,
        contributionAmount,
        account.expectedInterestRate
      );

      projections.push({
        accountId: account.id,
        year,
        startingAmount,
        contributionAmount,
        endAmount,
        interestRate: account.expectedInterestRate,
        isProjected: true,
      });

      previousEndAmount = endAmount;
    }
  }

  // Upsert projections
  const results: YearlyData[] = [];
  for (const proj of projections) {
    const result = await prisma.yearlyData.upsert({
      where: {
        userId_accountId_year: {
          userId,
          accountId: proj.accountId,
          year: proj.year,
        },
      },
      create: {
        userId,
        accountId: proj.accountId,
        year: proj.year,
        startingAmount: proj.startingAmount,
        contributionAmount: proj.contributionAmount,
        endAmount: proj.endAmount,
        interestRate: proj.interestRate,
        isProjected: proj.isProjected,
      },
      update: {
        startingAmount: proj.startingAmount,
        contributionAmount: proj.contributionAmount,
        endAmount: proj.endAmount,
        interestRate: proj.interestRate,
        isProjected: proj.isProjected,
      },
    });
    results.push(result);
  }

  return results;
}

export async function getYearlyDataWithTotals(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error('User not found');
  }

  const accounts = await prisma.account.findMany({
    where: { userId },
    orderBy: { displayOrder: 'asc' },
  });

  const yearlyData = await prisma.yearlyData.findMany({
    where: { userId },
    orderBy: [{ year: 'asc' }, { accountId: 'asc' }],
    include: { account: true },
  });

  // Group by year
  const yearMap = new Map<number, {
    year: number;
    age: number;
    accounts: Record<string, {
      startingAmount: number;
      contributionAmount: number;
      endAmount: number;
      interestRate: number;
      isProjected: boolean;
    }>;
    totalAmount: number;
    retirementIncome: number;
    isRetirementYear: boolean;
  }>();

  for (const data of yearlyData) {
    if (!yearMap.has(data.year)) {
      const age = calculateAge(user.birthYear, data.year);
      yearMap.set(data.year, {
        year: data.year,
        age,
        accounts: {},
        totalAmount: 0,
        retirementIncome: 0,
        isRetirementYear: user.targetRetirementAge ? age === user.targetRetirementAge : false,
      });
    }

    const yearEntry = yearMap.get(data.year)!;
    yearEntry.accounts[data.accountId] = {
      startingAmount: data.startingAmount,
      contributionAmount: data.contributionAmount,
      endAmount: data.endAmount,
      interestRate: data.interestRate,
      isProjected: data.isProjected,
    };
    yearEntry.totalAmount += data.endAmount;
  }

  // Calculate retirement income for each year
  for (const yearEntry of yearMap.values()) {
    yearEntry.retirementIncome = yearEntry.totalAmount * 0.04;
  }

  return {
    user: {
      id: user.id,
      username: user.username,
      currentAge: user.currentAge,
      birthYear: user.birthYear,
      targetRetirementAge: user.targetRetirementAge,
    },
    accounts: accounts.map(a => ({
      id: a.id,
      name: a.name,
      type: a.type,
      isActive: a.isActive,
      expectedInterestRate: a.expectedInterestRate,
    })),
    years: Array.from(yearMap.values()).sort((a, b) => a.year - b.year),
  };
}

export async function updateYearData(
  userId: string,
  year: number,
  accountId: string,
  updates: {
    startingAmount?: number;
    contributionAmount?: number;
    endAmount?: number;
    isProjected?: boolean;
  }
) {
  const result = await prisma.yearlyData.update({
    where: {
      userId_accountId_year: {
        userId,
        accountId,
        year,
      },
    },
    data: {
      ...updates,
      updatedAt: new Date(),
    },
  });

  return result;
}
