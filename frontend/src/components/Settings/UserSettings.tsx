import React, { useState, useRef } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { AccountList } from '../Accounts/AccountList';
import { importExportApi } from '../../services/api';

export function UserSettings() {
  const { user, updateUser } = useAuth();
  const [currentAge, setCurrentAge] = useState(user?.currentAge?.toString() || '');
  const [targetRetirementAge, setTargetRetirementAge] = useState(user?.targetRetirementAge?.toString() || '');
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateMessage, setUpdateMessage] = useState('');
  const [importMessage, setImportMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdating(true);
    setUpdateMessage('');

    try {
      await updateUser({
        currentAge: parseInt(currentAge, 10),
        targetRetirementAge: targetRetirementAge ? parseInt(targetRetirementAge, 10) : null,
      });
      setUpdateMessage('Profile updated successfully');
    } catch (err) {
      setUpdateMessage(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleExport = async () => {
    try {
      const blob = await importExportApi.exportExcel();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nestplan-export-${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to export data');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportMessage('');

    try {
      const result = await importExportApi.importExcel(file);
      if (result.success) {
        setImportMessage(`Successfully imported ${result.yearsImported} years of data`);
      } else {
        setImportMessage(`Import completed with errors: ${result.errors.join(', ')}`);
      }
    } catch (err) {
      setImportMessage(err instanceof Error ? err.message : 'Failed to import data');
    }

    // Clear the input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
      <h1 className="mb-4">Settings</h1>

      <div className="card">
        <h2 className="card-header">Profile</h2>

        <form onSubmit={handleProfileUpdate}>
          <div className="flex gap-4 flex-wrap">
            <div className="form-group" style={{ width: '200px' }}>
              <label className="form-label">Username</label>
              <input
                type="text"
                className="form-input"
                value={user?.username || ''}
                disabled
              />
            </div>

            <div className="form-group" style={{ width: '150px' }}>
              <label className="form-label">Current Age</label>
              <input
                type="number"
                className="form-input"
                value={currentAge}
                onChange={(e) => setCurrentAge(e.target.value)}
                min={18}
                max={100}
                required
              />
            </div>

            <div className="form-group" style={{ width: '180px' }}>
              <label className="form-label">Target Retirement Age</label>
              <input
                type="number"
                className="form-input"
                value={targetRetirementAge}
                onChange={(e) => setTargetRetirementAge(e.target.value)}
                min={50}
                max={100}
                placeholder="Not set"
              />
            </div>
          </div>

          {updateMessage && (
            <div className={`alert ${updateMessage.includes('success') ? 'alert-success' : 'alert-error'}`}>
              {updateMessage}
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={isUpdating}>
            {isUpdating ? 'Updating...' : 'Update Profile'}
          </button>
        </form>
      </div>

      <AccountList />

      <div className="card">
        <h2 className="card-header">Import / Export</h2>

        <div className="flex gap-4 flex-wrap">
          <div>
            <h4 className="mb-2">Export Data</h4>
            <p className="text-muted mb-2">Download your projections as an Excel file.</p>
            <button className="btn btn-primary" onClick={handleExport}>
              Export to Excel
            </button>
          </div>

          <div>
            <h4 className="mb-2">Import Data</h4>
            <p className="text-muted mb-2">Upload an Excel file to import historical data.</p>
            <input
              type="file"
              ref={fileInputRef}
              accept=".xlsx,.xls"
              onChange={handleImport}
              style={{ display: 'none' }}
            />
            <button className="btn btn-secondary" onClick={() => fileInputRef.current?.click()}>
              Import from Excel
            </button>
          </div>
        </div>

        {importMessage && (
          <div className={`alert mt-4 ${importMessage.includes('Success') ? 'alert-success' : 'alert-warning'}`}>
            {importMessage}
          </div>
        )}
      </div>
    </div>
  );
}
