import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccounts } from '../../hooks/useAccounts';
import { useAuth } from '../../hooks/useAuth';
import { yearsApi } from '../../services/api';
import { getCurrentYear } from '../../utils/calculations';
import { parseCurrency } from '../../utils/formatters';
import type { CreateAccountData } from '../../types';

interface AccountEntry {
  name: string;
  type: CreateAccountData['type'];
  startingBalance: string;
  annualContribution: string;
  interestRate: number;
  selected: boolean;
}

const DEFAULT_ACCOUNTS: AccountEntry[] = [
  { name: '401(k)', type: '401K', startingBalance: '', annualContribution: '', interestRate: 0.07, selected: false },
  { name: 'IRA', type: 'IRA', startingBalance: '', annualContribution: '', interestRate: 0.07, selected: false },
  { name: 'Roth IRA', type: 'ROTH_IRA', startingBalance: '', annualContribution: '', interestRate: 0.07, selected: false },
  { name: 'Brokerage', type: 'BROKERAGE', startingBalance: '', annualContribution: '', interestRate: 0.07, selected: false },
];

export function AccountSetup() {
  const { user } = useAuth();
  const { createAccount } = useAccounts();
  const navigate = useNavigate();

  const currentYear = getCurrentYear();
  const [accounts, setAccounts] = useState<AccountEntry[]>(DEFAULT_ACCOUNTS);
  const [customName, setCustomName] = useState('');
  const [startYear, setStartYear] = useState(currentYear.toString());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleToggle = (index: number) => {
    setAccounts(prev => prev.map((acc, i) =>
      i === index ? { ...acc, selected: !acc.selected } : acc
    ));
  };

  const handleChange = (index: number, field: keyof AccountEntry, value: string | number) => {
    setAccounts(prev => prev.map((acc, i) =>
      i === index ? { ...acc, [field]: value } : acc
    ));
  };

  const addCustomAccount = () => {
    if (!customName.trim()) return;
    setAccounts(prev => [
      ...prev,
      {
        name: customName.trim(),
        type: 'CUSTOM' as const,
        startingBalance: '',
        annualContribution: '',
        interestRate: 0.07,
        selected: true,
      },
    ]);
    setCustomName('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const selectedAccounts = accounts.filter(a => a.selected);
    if (selectedAccounts.length === 0) {
      setError('Please select at least one account type');
      setIsLoading(false);
      return;
    }

    try {
      // Create accounts
      const createdAccounts = await Promise.all(
        selectedAccounts.map(acc =>
          createAccount({
            name: acc.name,
            type: acc.type,
            expectedInterestRate: acc.interestRate,
            contributionAmount: parseCurrency(acc.annualContribution),
          })
        )
      );

      // Set initial year data and generate projections
      const yearNum = parseInt(startYear, 10) || currentYear;
      await yearsApi.setInitial({
        year: yearNum,
        accounts: createdAccounts.map((created, i) => ({
          accountId: created.id,
          startingAmount: parseCurrency(selectedAccounts[i].startingBalance),
          contributionAmount: parseCurrency(selectedAccounts[i].annualContribution),
        })),
        endAge: user?.targetRetirementAge || 65,
      });

      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set up accounts');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem' }}>
      <div className="card">
        <h1 className="card-header">Set Up Your Accounts</h1>

        <p className="text-muted mb-4">
          Select the retirement accounts you have and enter your current balances and
          planned annual contributions.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group mb-4">
            <label className="form-label" htmlFor="startYear">
              Start Year
              <span className="text-muted" style={{ fontWeight: 'normal', marginLeft: '0.5rem' }}>
                (Enter a past year to include historical data)
              </span>
            </label>
            <input
              type="number"
              id="startYear"
              className="form-input"
              value={startYear}
              onChange={(e) => setStartYear(e.target.value)}
              min={currentYear - 50}
              max={currentYear}
              style={{ width: '150px' }}
            />
          </div>

          <table className="data-table">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Account</th>
                <th>Starting Balance</th>
                <th>Annual Contribution</th>
                <th>Interest Rate</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((account, index) => (
                <tr key={index}>
                  <td style={{ textAlign: 'left' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={account.selected}
                        onChange={() => handleToggle(index)}
                      />
                      {account.name}
                    </label>
                  </td>
                  <td>
                    <input
                      type="text"
                      className="form-input"
                      value={account.startingBalance}
                      onChange={(e) => handleChange(index, 'startingBalance', e.target.value)}
                      disabled={!account.selected}
                      placeholder="$0"
                      style={{ textAlign: 'right' }}
                    />
                  </td>
                  <td>
                    <input
                      type="text"
                      className="form-input"
                      value={account.annualContribution}
                      onChange={(e) => handleChange(index, 'annualContribution', e.target.value)}
                      disabled={!account.selected}
                      placeholder="$0"
                      style={{ textAlign: 'right' }}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="form-input"
                      value={(account.interestRate * 100).toFixed(1)}
                      onChange={(e) => handleChange(index, 'interestRate', (parseFloat(e.target.value) || 0) / 100)}
                      disabled={!account.selected}
                      step={0.1}
                      min={0}
                      max={20}
                      style={{ textAlign: 'right', width: '80px' }}
                    />
                    %
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex gap-2 mt-4 mb-4">
            <input
              type="text"
              className="form-input"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Add custom account (e.g., HSA)"
              style={{ flex: 1 }}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={addCustomAccount}
              disabled={!customName.trim()}
            >
              Add
            </button>
          </div>

          <div className="flex gap-2 justify-between">
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>
              Skip for now
            </button>
            <button type="submit" className="btn btn-primary btn-lg" disabled={isLoading}>
              {isLoading ? 'Setting up...' : 'Generate Projections'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
