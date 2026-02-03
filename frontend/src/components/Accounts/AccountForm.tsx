import { useState, FormEvent } from 'react';
import type { Account, CreateAccountData, UpdateAccountData } from '../../types';

interface AccountFormProps {
  account?: Account;
  onSubmit: (data: CreateAccountData | UpdateAccountData) => Promise<void>;
  onCancel: () => void;
}

export function AccountForm({ account, onSubmit, onCancel }: AccountFormProps) {
  const [name, setName] = useState(account?.name || '');
  const [type, setType] = useState<Account['type']>(account?.type || 'CUSTOM');
  const [interestRate, setInterestRate] = useState((account?.expectedInterestRate || 0.07) * 100);
  const [contribution, setContribution] = useState(account?.contributionAmount || 0);
  const [increaseType, setIncreaseType] = useState<'FIXED' | 'PERCENTAGE'>(account?.contributionIncreaseType || 'FIXED');
  const [increaseValue, setIncreaseValue] = useState(account?.contributionIncreaseValue || 0);
  const [limit, setLimit] = useState<string>(account?.contributionLimit?.toString() || '');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const data: CreateAccountData | UpdateAccountData = {
        name,
        type,
        expectedInterestRate: interestRate / 100,
        contributionAmount: contribution,
        contributionIncreaseType: increaseType as 'FIXED' | 'PERCENTAGE',
        contributionIncreaseValue: increaseValue,
        contributionLimit: limit ? parseFloat(limit) : null,
      };

      await onSubmit(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save account');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="flex gap-4 flex-wrap">
        <div className="form-group" style={{ flex: 1, minWidth: '200px' }}>
          <label className="form-label">Name</label>
          <input
            type="text"
            className="form-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        {!account && (
          <div className="form-group" style={{ width: '150px' }}>
            <label className="form-label">Type</label>
            <select
              className="form-input"
              value={type}
              onChange={(e) => setType(e.target.value as Account['type'])}
            >
              <option value="401K">401(k)</option>
              <option value="IRA">IRA</option>
              <option value="ROTH_IRA">Roth IRA</option>
              <option value="BROKERAGE">Brokerage</option>
              <option value="CUSTOM">Custom</option>
            </select>
          </div>
        )}

        <div className="form-group" style={{ width: '120px' }}>
          <label className="form-label">Interest Rate (%)</label>
          <input
            type="number"
            className="form-input"
            value={interestRate}
            onChange={(e) => setInterestRate(parseFloat(e.target.value) || 0)}
            step={0.1}
            min={0}
            max={20}
          />
        </div>
      </div>

      <div className="flex gap-4 flex-wrap">
        <div className="form-group" style={{ width: '150px' }}>
          <label className="form-label">Annual Contribution</label>
          <input
            type="number"
            className="form-input"
            value={contribution || ''}
            onChange={(e) => setContribution(parseFloat(e.target.value) || 0)}
            min={0}
          />
        </div>

        <div className="form-group" style={{ width: '150px' }}>
          <label className="form-label">Yearly Increase</label>
          <select
            className="form-input"
            value={increaseType}
            onChange={(e) => setIncreaseType(e.target.value as 'FIXED' | 'PERCENTAGE')}
          >
            <option value="FIXED">Fixed $</option>
            <option value="PERCENTAGE">Percentage %</option>
          </select>
        </div>

        <div className="form-group" style={{ width: '120px' }}>
          <label className="form-label">Increase Value</label>
          <input
            type="number"
            className="form-input"
            value={increaseValue || ''}
            onChange={(e) => setIncreaseValue(parseFloat(e.target.value) || 0)}
            step={increaseType === 'PERCENTAGE' ? 0.1 : 100}
            min={0}
          />
        </div>

        <div className="form-group" style={{ width: '150px' }}>
          <label className="form-label">Contribution Limit</label>
          <input
            type="number"
            className="form-input"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            placeholder="No limit"
            min={0}
          />
        </div>
      </div>

      <div className="flex gap-2 justify-end mt-4">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={isLoading}>
          {isLoading ? 'Saving...' : account ? 'Update' : 'Add Account'}
        </button>
      </div>
    </form>
  );
}
