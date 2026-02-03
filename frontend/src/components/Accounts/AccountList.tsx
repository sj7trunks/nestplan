import { useState } from 'react';
import { useAccounts } from '../../hooks/useAccounts';
import { AccountForm } from './AccountForm';
import { formatCurrency, formatPercent, formatAccountType } from '../../utils/formatters';
import type { Account, UpdateAccountData } from '../../types';

export function AccountList() {
  const { accounts, isLoading, error, createAccount, updateAccount, deleteAccount, refetch } = useAccounts(true);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const handleCreate = async (data: UpdateAccountData) => {
    await createAccount(data as Parameters<typeof createAccount>[0]);
    setShowAddForm(false);
  };

  const handleUpdate = async (id: string, data: UpdateAccountData) => {
    await updateAccount(id, data);
    setEditingAccount(null);
    refetch();
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to disable this account? Historical data will be preserved.')) {
      await deleteAccount(id);
    }
  };

  const handleReactivate = async (id: string) => {
    await updateAccount(id, { isActive: true });
    refetch();
  };

  if (isLoading) {
    return <div className="loading"><div className="loading-spinner"></div></div>;
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  const activeAccounts = accounts.filter(a => a.isActive);
  const inactiveAccounts = accounts.filter(a => !a.isActive);

  return (
    <div className="card">
      <div className="card-header flex justify-between items-center">
        <span>Accounts</span>
        <button className="btn btn-primary btn-sm" onClick={() => setShowAddForm(true)}>
          Add Account
        </button>
      </div>

      {showAddForm && (
        <div className="mb-4" style={{ padding: '1rem', background: 'var(--color-gray-50)', borderRadius: '0.375rem' }}>
          <h3 className="mb-2">Add New Account</h3>
          <AccountForm
            onSubmit={handleCreate}
            onCancel={() => setShowAddForm(false)}
          />
        </div>
      )}

      {editingAccount && (
        <div className="mb-4" style={{ padding: '1rem', background: 'var(--color-gray-50)', borderRadius: '0.375rem' }}>
          <h3 className="mb-2">Edit {editingAccount.name}</h3>
          <AccountForm
            account={editingAccount}
            onSubmit={(data) => handleUpdate(editingAccount.id, data)}
            onCancel={() => setEditingAccount(null)}
          />
        </div>
      )}

      <table className="data-table">
        <thead>
          <tr>
            <th style={{ textAlign: 'left' }}>Name</th>
            <th>Type</th>
            <th>Interest Rate</th>
            <th>Contribution</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {activeAccounts.map(account => (
            <tr key={account.id}>
              <td style={{ textAlign: 'left' }}>{account.name}</td>
              <td>{formatAccountType(account.type)}</td>
              <td>{formatPercent(account.expectedInterestRate)}</td>
              <td>{formatCurrency(account.contributionAmount)}/yr</td>
              <td>
                <div className="flex gap-2 justify-end">
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditingAccount(account)}
                  >
                    Edit
                  </button>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(account.id)}
                  >
                    Disable
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {inactiveAccounts.length > 0 && (
        <>
          <h4 className="mt-4 mb-2 text-muted">Inactive Accounts</h4>
          <table className="data-table">
            <tbody>
              {inactiveAccounts.map(account => (
                <tr key={account.id} style={{ opacity: 0.6 }}>
                  <td style={{ textAlign: 'left' }}>{account.name}</td>
                  <td>{formatAccountType(account.type)}</td>
                  <td colSpan={2}></td>
                  <td>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleReactivate(account.id)}
                    >
                      Reactivate
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
