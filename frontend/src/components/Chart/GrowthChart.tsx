import { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import type { YearData } from '../../types';
import { formatCurrency } from '../../utils/formatters';

interface Account {
  id: string;
  name: string;
  isActive: boolean;
}

interface GrowthChartProps {
  years: YearData[];
  accounts: Account[];
  targetRetirementAge?: number | null; // eslint-disable-line @typescript-eslint/no-unused-vars
}

const COLORS = [
  '#2563eb', // blue
  '#16a34a', // green
  '#dc2626', // red
  '#f59e0b', // amber
  '#8b5cf6', // purple
  '#06b6d4', // cyan
  '#ec4899', // pink
];

export function GrowthChart({ years, accounts, targetRetirementAge: _targetRetirementAge }: GrowthChartProps) {
  const [visibleLines, setVisibleLines] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = { total: true };
    accounts.filter(a => a.isActive).forEach(a => {
      initial[a.id] = true;
    });
    return initial;
  });

  const activeAccounts = accounts.filter(a => a.isActive);

  // Transform data for chart
  const chartData = years.map(year => {
    const dataPoint: Record<string, number> = {
      year: year.year,
      age: year.age,
      total: year.totalAmount,
    };

    activeAccounts.forEach(account => {
      dataPoint[account.id] = year.accounts[account.id]?.endAmount || 0;
    });

    return dataPoint;
  });

  const toggleLine = (key: string) => {
    setVisibleLines(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const retirementYear = years.find(y => y.isRetirementYear)?.year;

  return (
    <div className="card">
      <div className="card-header flex justify-between items-center">
        <span>Growth Projection</span>
        <div className="flex gap-2 flex-wrap">
          <button
            className={`btn btn-sm ${visibleLines.total ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => toggleLine('total')}
          >
            Total
          </button>
          {activeAccounts.map((account, index) => (
            <button
              key={account.id}
              className={`btn btn-sm ${visibleLines[account.id] ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => toggleLine(account.id)}
              style={visibleLines[account.id] ? { backgroundColor: COLORS[index % COLORS.length] } : {}}
            >
              {account.name}
            </button>
          ))}
        </div>
      </div>

      <div className="chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="year"
              tick={{ fontSize: 12 }}
              tickFormatter={(value) => value.toString()}
            />
            <YAxis
              tick={{ fontSize: 12 }}
              tickFormatter={(value) => formatCurrency(value, true)}
              width={80}
            />
            <Tooltip
              formatter={(value: number, name: string) => [
                formatCurrency(value),
                name === 'total' ? 'Total' : activeAccounts.find(a => a.id === name)?.name || name,
              ]}
              labelFormatter={(label) => {
                const year = chartData.find(d => d.year === label);
                return year ? `${label} (Age ${year.age})` : label;
              }}
            />
            <Legend
              formatter={(value) =>
                value === 'total' ? 'Total' : activeAccounts.find(a => a.id === value)?.name || value
              }
            />

            {retirementYear && (
              <ReferenceLine
                x={retirementYear}
                stroke="#16a34a"
                strokeDasharray="5 5"
                label={{ value: 'Retirement', fill: '#16a34a', fontSize: 12 }}
              />
            )}

            {visibleLines.total && (
              <Line
                type="monotone"
                dataKey="total"
                stroke="#111827"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            )}

            {activeAccounts.map((account, index) =>
              visibleLines[account.id] ? (
                <Line
                  key={account.id}
                  type="monotone"
                  dataKey={account.id}
                  stroke={COLORS[index % COLORS.length]}
                  strokeWidth={1.5}
                  dot={false}
                  activeDot={{ r: 3 }}
                />
              ) : null
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
