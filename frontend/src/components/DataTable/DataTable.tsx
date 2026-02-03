import { useMemo, Fragment } from 'react';
import { EditableCell } from './EditableCell';
import { ColumnToggle } from './ColumnToggle';
import { useColumnVisibility } from '../../hooks/useResponsive';
import { formatCurrency } from '../../utils/formatters';
import type { YearData } from '../../types';

interface Account {
  id: string;
  name: string;
  isActive: boolean;
  expectedInterestRate?: number;
}

interface DataTableProps {
  years: YearData[];
  accounts: Account[];
  onUpdateYear: (year: number, accountId: string, field: string, value: number) => Promise<void>;
  showInactive?: boolean;
  onJumpToRetirement?: () => void;
}

// Sanitize account name for use as column key (remove special chars)
function sanitizeKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '_');
}

export function DataTable({
  years,
  accounts,
  onUpdateYear,
  showInactive = false,
  onJumpToRetirement,
}: DataTableProps) {
  const displayAccounts = useMemo(
    () => (showInactive ? accounts : accounts.filter(a => a.isActive)),
    [accounts, showInactive]
  );

  // Build default columns including account-specific ones
  // Default shows: year, age, starting amounts, contributions, total, retirement income
  // Calculated end amounts are available but hidden by default
  const defaultColumns = useMemo(() => {
    const cols = ['year', 'age'];
    displayAccounts.forEach(account => {
      cols.push(`${sanitizeKey(account.name)}-start`);
      cols.push(`${sanitizeKey(account.name)}-contrib`);
      // Note: -calc columns exist but are NOT in defaults (hidden by default)
    });
    cols.push('totalAmount', 'retirementIncome');
    return cols;
  }, [displayAccounts]);

  const { visibleColumns, toggleColumn, resetToDefaults, isColumnVisible } = useColumnVisibility(defaultColumns);

  const columns = useMemo(() => {
    const cols = [
      { key: 'year', label: 'Year' },
      { key: 'age', label: 'Age' },
    ];

    displayAccounts.forEach(account => {
      const keyBase = sanitizeKey(account.name);
      cols.push({ key: `${keyBase}-start`, label: `${account.name} Starting` });
      cols.push({ key: `${keyBase}-contrib`, label: `${account.name} Contrib.` });
      cols.push({ key: `${keyBase}-calc`, label: `${account.name} Calculated` });
    });

    cols.push({ key: 'totalAmount', label: 'Total' });
    cols.push({ key: 'retirementIncome', label: 'If Retired' });

    return cols;
  }, [displayAccounts]);

  // Helper to check if a column is visible (checks both specific key and generic fallback)
  const isColVisible = (key: string): boolean => {
    return isColumnVisible(key);
  };

  const retirementYearIndex = years.findIndex(y => y.isRetirementYear);

  const handleJumpToRetirement = () => {
    if (retirementYearIndex >= 0) {
      const row = document.getElementById(`year-row-${years[retirementYearIndex].year}`);
      row?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    onJumpToRetirement?.();
  };

  return (
    <div className="card">
      <div className="card-header flex justify-between items-center flex-wrap gap-2">
        <span>Projection Data</span>
        <div className="flex gap-2">
          {retirementYearIndex >= 0 && (
            <button className="btn btn-sm btn-secondary" onClick={handleJumpToRetirement}>
              Jump to Retirement Year
            </button>
          )}
          <ColumnToggle
            columns={columns}
            visibleColumns={visibleColumns}
            onToggle={toggleColumn}
            onReset={resetToDefaults}
          />
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              {isColVisible('year') && <th>Year</th>}
              {isColVisible('age') && <th>Age</th>}
              {displayAccounts.map(account => {
                const keyBase = sanitizeKey(account.name);
                return (
                  <Fragment key={account.id}>
                    {isColVisible(`${keyBase}-start`) && (
                      <th>{account.name} Starting</th>
                    )}
                    {isColVisible(`${keyBase}-contrib`) && (
                      <th>{account.name} Contrib.</th>
                    )}
                    {isColVisible(`${keyBase}-calc`) && (
                      <th>{account.name} Calculated</th>
                    )}
                  </Fragment>
                );
              })}
              {isColVisible('totalAmount') && <th>Total</th>}
              {isColVisible('retirementIncome') && <th>If Retired</th>}
            </tr>
          </thead>
          <tbody>
            {years.map((year, yearIndex) => {
              const previousYear = yearIndex > 0 ? years[yearIndex - 1] : null;

              return (
                <tr
                  key={year.year}
                  id={`year-row-${year.year}`}
                  className={year.isRetirementYear ? 'retirement-year' : ''}
                >
                  {isColVisible('year') && <td><span className="cell-value">{year.year}</span></td>}
                  {isColVisible('age') && <td><span className="cell-value">{year.age}</span></td>}
                  {displayAccounts.map(account => {
                    const keyBase = sanitizeKey(account.name);
                    const accountData = year.accounts[account.id];
                    const previousAccountData = previousYear?.accounts[account.id];
                    const isProjected = accountData?.isProjected ?? true;

                    return (
                      <Fragment key={account.id}>
                        {isColVisible(`${keyBase}-start`) && (
                          <td className="font-mono">
                            <EditableCell
                              value={accountData?.startingAmount || 0}
                              onChange={(value) =>
                                onUpdateYear(year.year, account.id, 'startingAmount', value)
                              }
                              isEditable={true}
                              showImpliedRate={!!previousAccountData}
                              expectedRate={account.expectedInterestRate || 0.07}
                              previousYearBase={(previousAccountData?.startingAmount || 0) + (previousAccountData?.contributionAmount || 0)}
                            />
                          </td>
                        )}
                        {isColVisible(`${keyBase}-contrib`) && (
                          <td className="font-mono">
                            <EditableCell
                              value={accountData?.contributionAmount || 0}
                              onChange={(value) =>
                                onUpdateYear(year.year, account.id, 'contributionAmount', value)
                              }
                              isEditable={true}
                            />
                          </td>
                        )}
                        {isColVisible(`${keyBase}-calc`) && (
                          <td className="font-mono">
                            <span className="cell-value">
                              {formatCurrency(accountData?.endAmount || 0)}
                            </span>
                          </td>
                        )}
                      </Fragment>
                    );
                  })}
                  {isColVisible('totalAmount') && (
                    <td className="font-mono" style={{ fontWeight: 600 }}>
                      <span className="cell-value">{formatCurrency(year.totalAmount)}</span>
                    </td>
                  )}
                  {isColVisible('retirementIncome') && (
                    <td className="font-mono">
                      <span className="cell-value">{formatCurrency(year.retirementIncome)}</span>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
