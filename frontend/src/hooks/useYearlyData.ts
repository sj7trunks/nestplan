import { useState, useEffect, useCallback } from 'react';
import { yearsApi } from '../services/api';
import type { YearlyDataResponse, InitialYearData } from '../types';

export function useYearlyData() {
  const [data, setData] = useState<YearlyDataResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await yearsApi.getAll();
      setData(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const updateYearData = async (
    year: number,
    accountId: string,
    updates: {
      startingAmount?: number;
      contributionAmount?: number;
      endAmount?: number;
      isProjected?: boolean;
    }
  ): Promise<void> => {
    await yearsApi.updateYear(year, accountId, updates);
    await fetchData(); // Refetch to get recalculated data
  };

  const generateProjections = async (startYear?: number, endAge?: number): Promise<void> => {
    await yearsApi.generate(startYear, endAge);
    await fetchData();
  };

  const setInitialData = async (initialData: InitialYearData): Promise<void> => {
    await yearsApi.setInitial(initialData);
    await fetchData();
  };

  const clearProjections = async (): Promise<void> => {
    await yearsApi.clear();
    await fetchData();
  };

  return {
    data,
    isLoading,
    error,
    refetch: fetchData,
    updateYearData,
    generateProjections,
    setInitialData,
    clearProjections,
  };
}
