// Year-over-year growth calculation
// End Balance = (Starting Amount + Contribution) * (1 + Interest Rate)
export function calculateYearEndBalance(
  startingAmount: number,
  contributionAmount: number,
  interestRate: number
): number {
  return (startingAmount + contributionAmount) * (1 + interestRate);
}

// Calculate safe withdrawal rate (4% rule)
export function calculateRetirementIncome(
  totalBalance: number,
  withdrawalRate: number = 0.04
): number {
  return totalBalance * withdrawalRate;
}

// Get contribution with annual increase applied
export function getContributionForYear(
  baseContribution: number,
  increaseType: 'FIXED' | 'PERCENTAGE',
  increaseValue: number,
  yearsFromBase: number
): number {
  if (yearsFromBase <= 0) return baseContribution;

  if (increaseType === 'PERCENTAGE') {
    return baseContribution * Math.pow(1 + increaseValue, yearsFromBase);
  } else {
    return baseContribution + (increaseValue * yearsFromBase);
  }
}

// IRS contribution limits for 2024 (can be updated via ContributionLimit table)
export const DEFAULT_LIMITS: Record<string, { standard: number; catchUp: number }> = {
  '401K': { standard: 23000, catchUp: 7500 },
  'IRA': { standard: 7000, catchUp: 1000 },
  'ROTH_IRA': { standard: 7000, catchUp: 1000 },
  'HSA': { standard: 4150, catchUp: 1000 }, // Single coverage
};

// Get catch-up contribution amount if eligible
export function getCatchUpAmount(
  accountType: string,
  age: number,
  catchUpAge: number = 50
): number {
  if (age < catchUpAge) return 0;
  return DEFAULT_LIMITS[accountType]?.catchUp || 0;
}

// Calculate total contribution limit including catch-up
export function getTotalContributionLimit(
  accountType: string,
  age: number,
  catchUpAge: number = 50
): number | null {
  const limits = DEFAULT_LIMITS[accountType];
  if (!limits) return null;

  const catchUp = age >= catchUpAge ? limits.catchUp : 0;
  return limits.standard + catchUp;
}

// Calculate age for a given year based on birth year
export function calculateAge(birthYear: number, year: number): number {
  return year - birthYear;
}

// Get current year
export function getCurrentYear(): number {
  return new Date().getFullYear();
}
