import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { GrowthChart } from '../components/Chart';
import { DataTable } from '../components/DataTable';
import { useYearlyData } from '../hooks/useYearlyData';

export function Dashboard() {
  const { data, isLoading, error, updateYearData, generateProjections } = useYearlyData();
  const navigate = useNavigate();
  const [showInactive, setShowInactive] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);

  if (isLoading) {
    return (
      <Layout>
        <div className="loading">
          <div className="loading-spinner"></div>
        </div>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <div className="alert alert-error">{error}</div>
      </Layout>
    );
  }

  if (!data || data.accounts.length === 0) {
    return (
      <Layout>
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h2 className="mb-4">Welcome to NestPlan!</h2>
          <p className="text-muted mb-4">
            Let's set up your retirement accounts to start tracking your projections.
          </p>
          <button className="btn btn-primary btn-lg" onClick={() => navigate('/setup')}>
            Set Up Accounts
          </button>
        </div>
      </Layout>
    );
  }

  if (data.years.length === 0) {
    return (
      <Layout>
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h2 className="mb-4">No Projections Yet</h2>
          <p className="text-muted mb-4">
            Generate your first retirement projections based on your current accounts.
          </p>
          <button
            className="btn btn-primary btn-lg"
            onClick={async () => {
              setIsRegenerating(true);
              await generateProjections();
              setIsRegenerating(false);
            }}
            disabled={isRegenerating}
          >
            {isRegenerating ? 'Generating...' : 'Generate Projections'}
          </button>
        </div>
      </Layout>
    );
  }

  const handleUpdateYear = async (year: number, accountId: string, field: string, value: number) => {
    // Backend handles isProjected logic - marks as non-projected when starting amount is edited
    await updateYearData(year, accountId, { [field]: value });
  };

  const handleRegenerate = async () => {
    setIsRegenerating(true);
    try {
      await generateProjections();
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <Layout>
      <div className="flex justify-between items-center mb-4">
        <h1>Retirement Projections</h1>
        <div className="flex gap-2">
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
            />
            Show inactive accounts
          </label>
          <button
            className="btn btn-secondary"
            onClick={handleRegenerate}
            disabled={isRegenerating}
          >
            {isRegenerating ? 'Regenerating...' : 'Regenerate'}
          </button>
        </div>
      </div>

      <GrowthChart
        years={data.years}
        accounts={data.accounts}
        targetRetirementAge={data.user.targetRetirementAge}
      />

      <DataTable
        years={data.years}
        accounts={data.accounts}
        onUpdateYear={handleUpdateYear}
        showInactive={showInactive}
      />
    </Layout>
  );
}
