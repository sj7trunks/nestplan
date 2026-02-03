export interface User {
  id: string;
  username: string;
  currentAge: number;
  birthYear: number;
  targetRetirementAge: number | null;
  createdAt?: string;
}

export interface Account {
  id: string;
  userId: string;
  name: string;
  type: 'IRA' | 'ROTH_IRA' | '401K' | 'BROKERAGE' | 'CUSTOM';
  expectedInterestRate: number;
  contributionAmount: number;
  contributionIncreaseType: 'FIXED' | 'PERCENTAGE';
  contributionIncreaseValue: number;
  contributionLimit: number | null;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface YearlyAccountData {
  startingAmount: number;
  contributionAmount: number;
  endAmount: number;
  interestRate: number;
  isProjected: boolean;
}

export interface YearData {
  year: number;
  age: number;
  accounts: Record<string, YearlyAccountData>;
  totalAmount: number;
  retirementIncome: number;
  isRetirementYear: boolean;
}

export interface YearlyDataResponse {
  user: User;
  accounts: Pick<Account, 'id' | 'name' | 'type' | 'isActive' | 'expectedInterestRate'>[];
  years: YearData[];
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface RegisterData {
  username: string;
  password: string;
  age: number;
  targetRetirementAge?: number;
}

export interface CreateAccountData {
  name: string;
  type: Account['type'];
  expectedInterestRate?: number;
  contributionAmount?: number;
  contributionIncreaseType?: 'FIXED' | 'PERCENTAGE';
  contributionIncreaseValue?: number;
  contributionLimit?: number | null;
}

export interface UpdateAccountData {
  name?: string;
  expectedInterestRate?: number;
  contributionAmount?: number;
  contributionIncreaseType?: 'FIXED' | 'PERCENTAGE';
  contributionIncreaseValue?: number;
  contributionLimit?: number | null;
  isActive?: boolean;
  displayOrder?: number;
}

export interface InitialYearData {
  year: number;
  accounts: {
    accountId: string;
    startingAmount: number;
    contributionAmount: number;
  }[];
  endAge?: number;
}
