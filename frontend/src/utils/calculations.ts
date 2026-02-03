// Calculate implied interest rate from actual data
export function calculateImpliedRate(
  startingAmount: number,
  contributionAmount: number,
  endAmount: number
): number {
  const totalInput = startingAmount + contributionAmount;
  if (totalInput === 0) return 0;
  return (endAmount / totalInput) - 1;
}

// Calculate end balance from inputs
export function calculateEndBalance(
  startingAmount: number,
  contributionAmount: number,
  interestRate: number
): number {
  return (startingAmount + contributionAmount) * (1 + interestRate);
}

// Calculate years until retirement
export function yearsUntilRetirement(
  currentAge: number,
  targetRetirementAge: number
): number {
  return Math.max(0, targetRetirementAge - currentAge);
}

// Get current year
export function getCurrentYear(): number {
  return new Date().getFullYear();
}
