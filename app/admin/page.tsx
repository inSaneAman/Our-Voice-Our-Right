'use client';

import { useState, useEffect } from 'react';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import ErrorState from '@/components/ui/ErrorState';

interface ETLRun {
  _id?: string;
  started_at: string | Date;
  finished_at: string | Date | null;
  status: 'success' | 'partial' | 'failed';
  notes?: string | null;
  counts: {
    inserted: number;
    updated: number;
  };
  state_code?: string | null;
  duration_ms?: number | null;
}

export default function AdminPage() {
  const [token, setToken] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Manual sync state
  const [syncState, setSyncState] = useState('');
  const [startYear, setStartYear] = useState<number>(new Date().getFullYear());
  const [startMonth, setStartMonth] = useState<number>(new Date().getMonth() + 1);
  const [endYear, setEndYear] = useState<number>(new Date().getFullYear());
  const [endMonth, setEndMonth] = useState<number>(new Date().getMonth() + 1);
  const [syncRunning, setSyncRunning] = useState(false);
  
  // ETL runs state
  const [etlRuns, setEtlRuns] = useState<ETLRun[]>([]);
  const [loadingRuns, setLoadingRuns] = useState(false);
  
  // Cache warming state
  const [warmingCache, setWarmingCache] = useState(false);
  const [cacheResult, setCacheResult] = useState<any>(null);

  useEffect(() => {
    // Check if already authenticated via localStorage
    const savedToken = localStorage.getItem('admin_token');
    if (savedToken) {
      setToken(savedToken);
      setAuthenticated(true);
      loadETLRuns(savedToken);
    }
  }, []);

  const handleLogin = () => {
    if (!token.trim()) {
      setError('Please enter a token');
      return;
    }
    
    localStorage.setItem('admin_token', token);
    setAuthenticated(true);
    setError(null);
    loadETLRuns(token);
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    setAuthenticated(false);
    setToken('');
    setEtlRuns([]);
  };

  const loadETLRuns = async (authToken: string) => {
    setLoadingRuns(true);
    try {
      const response = await fetch('/api/admin/etl-runs', {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setEtlRuns(data.runs || []);
      } else if (response.status === 401) {
        setAuthenticated(false);
        localStorage.removeItem('admin_token');
        setError('Authentication failed');
      }
    } catch (err: any) {
      console.error('Failed to load ETL runs:', err);
      setError(err.message);
    } finally {
      setLoadingRuns(false);
    }
  };

  const handleManualSync = async () => {
    setSyncRunning(true);
    setError(null);

    try {
      const response = await fetch('/api/ingest/trigger', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          stateCode: syncState || undefined,
          startYear,
          startMonth,
          endYear,
          endMonth,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        alert(`Sync initiated successfully!\nStatus: ${data.status}\nOptions: ${JSON.stringify(data.options, null, 2)}`);
        
        // Refresh ETL runs after a short delay
        setTimeout(() => {
          loadETLRuns(token);
        }, 2000);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to start sync');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to start sync');
    } finally {
      setSyncRunning(false);
    }
  };

  const handleWarmCache = async () => {
    setWarmingCache(true);
    setError(null);
    setCacheResult(null);

    try {
      const response = await fetch('/api/admin/warm-cache', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setCacheResult(data);
        alert(`Cache warmed successfully!\nWarmed: ${data.warmed} districts\n${data.errors ? `Errors: ${data.errors.length}` : ''}`);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to warm cache');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to warm cache');
    } finally {
      setWarmingCache(false);
    }
  };

  const formatDuration = (ms: number | null): string => {
    if (!ms) return '—';
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  };

  const formatDate = (date: string | Date): string => {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'success':
        return 'text-green-600 bg-green-50';
      case 'partial':
        return 'text-yellow-600 bg-yellow-50';
      case 'failed':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen p-4 md:p-8 max-w-2xl mx-auto flex items-center justify-center">
        <Card className="w-full p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Admin Panel</h1>
          <div className="space-y-4">
            <div>
              <label htmlFor="token" className="block text-sm font-medium text-gray-700 mb-2">
                Admin Token
              </label>
              <input
                id="token"
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-base min-h-[44px] focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="Enter ADMIN_SYNC_TOKEN"
              />
            </div>
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {error}
              </div>
            )}
            <Button
              onClick={handleLogin}
              className="w-full min-h-[44px]"
              aria-label="Login"
            >
              Login
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-gray-900">Admin Panel</h1>
          <Button
            onClick={handleLogout}
            variant="outline"
            size="sm"
            className="min-h-[44px]"
          >
            Logout
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Manual Sync */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Manual Sync</h2>
          <div className="space-y-4">
            <div>
              <label htmlFor="sync-state" className="block text-sm font-medium text-gray-700 mb-2">
                State Code (optional)
              </label>
              <input
                id="sync-state"
                type="text"
                value={syncState}
                onChange={(e) => setSyncState(e.target.value.toUpperCase())}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg text-base min-h-[44px] focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="e.g., UP"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="start-year" className="block text-sm font-medium text-gray-700 mb-2">
                  Start Year
                </label>
                <input
                  id="start-year"
                  type="number"
                  value={startYear}
                  onChange={(e) => setStartYear(parseInt(e.target.value, 10))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg text-base min-h-[44px] focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
              <div>
                <label htmlFor="start-month" className="block text-sm font-medium text-gray-700 mb-2">
                  Start Month
                </label>
                <input
                  id="start-month"
                  type="number"
                  min="1"
                  max="12"
                  value={startMonth}
                  onChange={(e) => setStartMonth(parseInt(e.target.value, 10))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg text-base min-h-[44px] focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="end-year" className="block text-sm font-medium text-gray-700 mb-2">
                  End Year
                </label>
                <input
                  id="end-year"
                  type="number"
                  value={endYear}
                  onChange={(e) => setEndYear(parseInt(e.target.value, 10))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg text-base min-h-[44px] focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
              <div>
                <label htmlFor="end-month" className="block text-sm font-medium text-gray-700 mb-2">
                  End Month
                </label>
                <input
                  id="end-month"
                  type="number"
                  min="1"
                  max="12"
                  value={endMonth}
                  onChange={(e) => setEndMonth(parseInt(e.target.value, 10))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg text-base min-h-[44px] focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>

            <Button
              onClick={handleManualSync}
              disabled={syncRunning}
              className="w-full min-h-[44px]"
            >
              {syncRunning ? 'Running...' : 'Run Manual Sync'}
            </Button>
          </div>
        </Card>

        {/* Cache Warming */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Cache Management</h2>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Warm cache for popular districts to improve response times for common queries.
            </p>
            <Button
              onClick={handleWarmCache}
              disabled={warmingCache}
              variant="outline"
              className="w-full min-h-[44px]"
            >
              {warmingCache ? 'Warming Cache...' : 'Warm Cache for Popular Districts'}
            </Button>
            {cacheResult && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm">
                <p className="font-medium text-green-900">Warmed {cacheResult.warmed} districts</p>
                {cacheResult.errors && cacheResult.errors.length > 0 && (
                  <p className="text-green-700 mt-1">
                    {cacheResult.errors.length} errors occurred
                  </p>
                )}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* ETL Runs History */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Last 10 ETL Runs</h2>
          <Button
            onClick={() => loadETLRuns(token)}
            variant="outline"
            size="sm"
            disabled={loadingRuns}
            className="min-h-[44px]"
          >
            {loadingRuns ? 'Loading...' : 'Refresh'}
          </Button>
        </div>

        {loadingRuns ? (
          <div className="text-center py-8 text-gray-500">Loading...</div>
        ) : etlRuns.length === 0 ? (
          <div className="text-center py-8 text-gray-500">No ETL runs found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Started</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Duration</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">State</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Inserted</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Updated</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Notes</th>
                </tr>
              </thead>
              <tbody>
                {etlRuns.map((run) => (
                  <tr key={run._id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-900">
                      {formatDate(run.started_at)}
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {formatDuration(run.duration_ms || null)}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(run.status)}`}>
                        {run.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {run.state_code || '—'}
                    </td>
                    <td className="py-3 px-4 text-gray-900 font-mono">
                      {run.counts.inserted.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-gray-900 font-mono">
                      {run.counts.updated.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-gray-600 text-xs max-w-xs truncate">
                      {run.notes || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

