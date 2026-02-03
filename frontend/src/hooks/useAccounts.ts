import { useState, useEffect, useCallback } from 'react';
import { accountsApi } from '../services/api';
import type { Account, CreateAccountData, UpdateAccountData } from '../types';

export function useAccounts(includeInactive = false) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAccounts = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await accountsApi.list(includeInactive);
      setAccounts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load accounts');
    } finally {
      setIsLoading(false);
    }
  }, [includeInactive]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const createAccount = async (data: CreateAccountData): Promise<Account> => {
    const account = await accountsApi.create(data);
    setAccounts((prev) => [...prev, account]);
    return account;
  };

  const updateAccount = async (id: string, data: UpdateAccountData): Promise<Account> => {
    const updated = await accountsApi.update(id, data);
    setAccounts((prev) => prev.map((a) => (a.id === id ? updated : a)));
    return updated;
  };

  const deleteAccount = async (id: string): Promise<void> => {
    await accountsApi.delete(id);
    if (includeInactive) {
      // Soft delete - update the account
      setAccounts((prev) => prev.map((a) => (a.id === id ? { ...a, isActive: false } : a)));
    } else {
      // Remove from list
      setAccounts((prev) => prev.filter((a) => a.id !== id));
    }
  };

  const reorderAccounts = async (accountIds: string[]): Promise<void> => {
    const updated = await accountsApi.reorder(accountIds);
    setAccounts(updated);
  };

  return {
    accounts,
    isLoading,
    error,
    refetch: fetchAccounts,
    createAccount,
    updateAccount,
    deleteAccount,
    reorderAccounts,
  };
}
