import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Activity, RefreshCw, CheckCircle2,
  Clock, Plus, X, Globe, Terminal, Check, Sliders, AlertCircle
} from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/features/auth/AuthContext';
import { useSEO } from '@/hooks/useSEO';
import { cn, formatDateTime } from '@/lib/utils';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { TableLoadingState } from '@/components/ui/LoadingState';

interface ConnectorTelemetry {
  id: string;
  name: string;
  slug: string;
  endpoint: string;
  protocol: string;
  status: 'healthy' | 'stale' | 'failed';
  last_sync_at: string | null;
  records_synced: number;
  linked_accounts: number;
  success_rate: string;
  rate_limit_used: number;
  rate_limit_max: number;
}

interface SyncLog {
  run_id: string;
  platform: string;
  started_at: string;
  duration_seconds: number;
  records: number;
  status: string;
}

interface TelemetryResponse {
  connectors: ConnectorTelemetry[];
  sync_logs: SyncLog[];
}

export default function IntegrationsPage() {
  useSEO({
    title: 'Integration Health & Telemetry Status',
    description: 'Real-time telemetry, API adapter health, rate limits, and ingestion jobs across integrated platforms.',
    canonicalPath: '/integrations',
  });

  const { hasRole } = useAuth();
  const canSync = hasRole('hod', 'admin', 'staff');
  const canCreateConnector = hasRole('hod', 'admin');
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery<TelemetryResponse>({
    queryKey: ['platforms-telemetry'],
    queryFn: async () => {
      const res = await api.get<TelemetryResponse>('/platforms/telemetry');
      return res.data;
    },
    staleTime: 30_000,
  });

  const connectors = data?.connectors ?? [];
  const syncLogs = data?.sync_logs ?? [];

  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [inspectConnector, setInspectConnector] = useState<ConnectorTelemetry | null>(null);
  const [addConnectorModalOpen, setAddConnectorModalOpen] = useState(false);
  const [cadenceModalOpen, setCadenceModalOpen] = useState(false);
  const [selectedCadence, setSelectedCadence] = useState('6');

  // New Connector form state
  const [newConnector, setNewConnector] = useState({
    name: '',
    slug: '',
    endpoint: '',
    protocol: 'REST JSON',
  });

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const invalidateTelemetry = () => {
    queryClient.invalidateQueries({ queryKey: ['platforms-telemetry'] });
    queryClient.invalidateQueries({ queryKey: ['platforms'] });
    queryClient.invalidateQueries({ queryKey: ['analytics'] });
    queryClient.invalidateQueries({ queryKey: ['audit'] });
  };

  const syncConnectorMutation = useMutation({
    mutationFn: async ({ id }: { id: string; name: string }) => {
      setSyncingId(id);
      const res = await api.post(`/platforms/${id}/sync`);
      return res.data;
    },
    onSuccess: (res, vars) => {
      invalidateTelemetry();
      showToast(`Synced ${res.accounts_synced ?? 0} account(s) for ${vars.name}.`);
    },
    onError: (err: unknown) => {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Failed to synchronize platform telemetry.';
      showToast(detail, 'error');
    },
    onSettled: () => setSyncingId(null),
  });

  const syncAllMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post<{ platforms_synced: number; accounts_synced: number }>('/platforms/sync-all');
      return res.data;
    },
    onSuccess: (res) => {
      invalidateTelemetry();
      showToast(`Synced ${res.platforms_synced} platform connector(s) (${res.accounts_synced} student accounts).`);
    },
    onError: (err: unknown) => {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Failed to run full platform telemetry sync.';
      showToast(detail, 'error');
    },
  });

  const createConnectorMutation = useMutation({
    mutationFn: async (payload: { display_name: string; slug?: string; website_url?: string; protocol: string }) => {
      const res = await api.post('/platforms', payload);
      return res.data;
    },
    onSuccess: (created) => {
      invalidateTelemetry();
      setAddConnectorModalOpen(false);
      showToast(`Integration connector "${created.display_name}" persisted to platform registry.`);
      setNewConnector({ name: '', slug: '', endpoint: '', protocol: 'REST JSON' });
    },
    onError: (err: unknown) => {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Failed to register platform connector.';
      showToast(detail, 'error');
    },
  });

  const handleSyncConnector = (id: string, name: string) => {
    syncConnectorMutation.mutate({ id, name });
  };

  const handleSyncAll = () => {
    syncAllMutation.mutate();
  };

  const handleAddConnectorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newConnector.name.trim() || !newConnector.endpoint.trim()) return;
    createConnectorMutation.mutate({
      display_name: newConnector.name.trim(),
      slug: newConnector.slug.trim() || undefined,
      website_url: newConnector.endpoint.trim(),
      protocol: newConnector.protocol,
    });
  };

  return (
    <>
      <div className="space-y-5 w-full animate-fade-in pb-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <Activity className="w-6 h-6 text-primary" />
            Integration Health &amp; Telemetry
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time status of external platform collectors, API rate limits, and automated ingestion cycles.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setCadenceModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-card border border-border hover:bg-accent text-xs font-semibold text-foreground transition-colors shadow-sm"
          >
            <Sliders className="w-3.5 h-3.5 text-muted-foreground" />
            Sync Cadence: Every {selectedCadence}h
          </button>
          {canCreateConnector && (
            <button
              onClick={() => setAddConnectorModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-card border border-border hover:bg-accent text-xs font-semibold text-foreground transition-colors shadow-sm"
            >
              <Plus className="w-3.5 h-3.5 text-primary" />
              Deploy Collector
            </button>
          )}
          {canSync && (
            <button
              onClick={handleSyncAll}
              disabled={syncAllMutation.isPending}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold transition-all disabled:opacity-50 shadow-md shadow-primary/20"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', syncAllMutation.isPending && 'animate-spin')} />
              {syncAllMutation.isPending ? 'Syncing...' : 'Trigger Full Sync'}
            </button>
          )}
        </div>
      </div>

      {/* Grid of Connectors */}
      {isLoading ? (
        <div className="glass-card overflow-hidden">
          <TableLoadingState
            title="Loading Platform Connectors…"
            subtitle="Querying PostgreSQL integration health & sync runs"
            rows={4}
            columns={['Connector', 'Status', 'Records', 'Last Sync']}
          />
        </div>
      ) : isError ? (
        <div className="glass-card p-8 flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <AlertCircle className="w-8 h-8 text-rose-500" />
          <p className="text-sm font-medium">Failed to retrieve platform telemetry from backend API.</p>
          <button onClick={() => refetch()} className="flex items-center gap-1.5 text-xs text-primary hover:underline font-semibold">
            <RefreshCw className="w-3.5 h-3.5" /> Reconnect
          </button>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {connectors.map((c) => {
          const effectiveStatus = syncingId === c.id || syncAllMutation.isPending ? 'syncing' : c.status;
          return (
          <div
            key={c.id}
            className="glass-card p-4 space-y-3 hover:border-primary/40 transition-all cursor-pointer group"
            onClick={() => setInspectConnector(c)}
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors">{c.name}</h3>
                <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{c.protocol}</p>
              </div>
              <span
                className={cn(
                  'badge text-[10px] font-mono capitalize',
                  effectiveStatus === 'healthy' ? 'badge-verified' : effectiveStatus === 'stale' || effectiveStatus === 'syncing' ? 'badge-pending' : 'badge-rejected'
                )}
              >
                {effectiveStatus}
              </span>
            </div>

            <div className="space-y-1.5 text-xs font-mono text-muted-foreground">
              <div className="flex justify-between">
                <span>Linked Accounts:</span>
                <span className="text-foreground font-semibold">{c.linked_accounts}</span>
              </div>
              <div className="flex justify-between">
                <span>Records:</span>
                <span className="text-foreground font-semibold">{c.records_synced}</span>
              </div>
              <div className="flex justify-between">
                <span>Success:</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">{c.success_rate}</span>
              </div>
            </div>

            {/* Rate limit usage bar */}
            <div className="pt-2 border-t border-border/50 space-y-1">
              <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                <span>API Quota:</span>
                <span>{c.rate_limit_used} / {c.rate_limit_max}</span>
              </div>
              <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full"
                  style={{ width: `${Math.min(100, Math.round((c.rate_limit_used / c.rate_limit_max) * 100))}%` }}
                />
              </div>
            </div>

            <div className="pt-1 flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground font-mono text-[10px] flex items-center gap-1">
                <Clock className="w-3 h-3" /> {c.last_sync_at ? formatDateTime(c.last_sync_at) : 'Never synced'}
              </span>
              {canSync && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSyncConnector(c.id, c.name);
                  }}
                  disabled={syncingId === c.id}
                  className="text-primary hover:underline font-bold disabled:opacity-50"
                >
                  {syncingId === c.id ? 'Syncing…' : 'Sync'}
                </button>
              )}
            </div>
          </div>
          );
        })}
      </div>
      )}

      {/* Sync Jobs Ledger */}
      <div className="glass-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="section-title">Telemetry Dispatch History &amp; Worker Jobs</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Automated asynchronous background cron executions and payload parsing logs.
            </p>
          </div>
          <span className="badge badge-verified">
            <CheckCircle2 className="w-3 h-3" /> Workers Active
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full data-table" aria-label="Ingestion log table">
            <thead>
              <tr>
                <th>Run Identifier</th>
                <th>Target Platform</th>
                <th>Started At</th>
                <th>Execution Time</th>
                <th>Records Ingested</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {syncLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-6 text-xs text-muted-foreground">
                    No sync job runs recorded yet. Trigger a sync above to dispatch telemetry jobs.
                  </td>
                </tr>
              ) : (
                syncLogs.map((log) => (
                  <tr key={log.run_id}>
                    <td>
                      <code className="text-xs font-mono text-primary font-bold">{log.run_id}</code>
                    </td>
                    <td>
                      <span className="font-semibold text-foreground text-xs">{log.platform}</span>
                    </td>
                    <td>
                      <span className="text-xs text-muted-foreground">{formatDateTime(log.started_at)}</span>
                    </td>
                    <td>
                      <span className="text-xs font-mono text-muted-foreground">{log.duration_seconds}s</span>
                    </td>
                    <td>
                      <span className="text-xs font-mono font-bold text-foreground">{log.records} telemetry items</span>
                    </td>
                    <td>
                      <span className={cn('badge capitalize', log.status === 'failed' ? 'badge-rejected' : 'badge-verified')}>
                        <Check className="w-3 h-3" /> {log.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          className={cn(
            'fixed bottom-6 right-6 z-50 bg-card text-foreground px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs animate-slide-in border',
            toast.type === 'error' ? 'border-rose-500/40' : 'border-emerald-500/40'
          )}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Connector Payload Inspector Modal */}
      {inspectConnector && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
              <div className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-primary" />
                <h2 className="font-bold text-sm text-foreground">API Telemetry Inspector — {inspectConnector.name}</h2>
              </div>
              <button
                onClick={() => setInspectConnector(null)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs font-mono">
              <div className="space-y-1">
                <span className="text-muted-foreground uppercase text-[10px] font-bold">Endpoint Route</span>
                <p className="p-2.5 rounded-lg bg-background border border-border text-primary break-all">{inspectConnector.endpoint}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-muted/20 border border-border/60">
                  <span className="text-muted-foreground text-[10px]">Linked Accounts</span>
                  <p className="text-base font-bold text-foreground mt-0.5">{inspectConnector.linked_accounts}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/20 border border-border/60">
                  <span className="text-muted-foreground text-[10px]">Ingestion Reliability</span>
                  <p className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">{inspectConnector.success_rate}</p>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-muted-foreground uppercase text-[10px] font-bold">Latest PostgreSQL Telemetry Snapshot</span>
                <pre className="p-3 rounded-xl bg-background border border-border text-[11px] text-muted-foreground overflow-x-auto max-h-48 leading-relaxed">
{JSON.stringify(
  {
    status: inspectConnector.status,
    adapter: inspectConnector.slug,
    protocol: inspectConnector.protocol,
    linked_accounts: inspectConnector.linked_accounts,
    records_synced: inspectConnector.records_synced,
    last_sync_at: inspectConnector.last_sync_at,
    rate_limits: {
      used: inspectConnector.rate_limit_used,
      capacity: inspectConnector.rate_limit_max,
    },
  },
  null,
  2
)}
                </pre>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setInspectConnector(null)}
                  className="px-4 py-2 font-sans font-semibold text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg"
                >
                  Close Inspector
                </button>
                {canSync && (
                  <button
                    onClick={() => {
                      handleSyncConnector(inspectConnector.id, inspectConnector.name);
                      setInspectConnector(null);
                    }}
                    className="px-4 py-2 font-sans font-bold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm"
                  >
                    Force Immediate Sync
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Deploy Custom Collector Modal */}
      {addConnectorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30 rounded-t-2xl">
              <div className="flex items-center gap-2">
                <Globe className="w-5 h-5 text-primary" />
                <h2 className="font-bold text-sm text-foreground">Deploy External Telemetry Collector</h2>
              </div>
              <button
                onClick={() => setAddConnectorModalOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddConnectorSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Collector Display Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. PicoCTF / Blue Team Labs"
                  value={newConnector.name}
                  onChange={(e) => setNewConnector({ ...newConnector, name: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-input rounded-lg text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">API / Ingestion Endpoint URL</label>
                <input
                  type="url"
                  required
                  placeholder="https://api.picoctf.org/v1/telemetry"
                  value={newConnector.endpoint}
                  onChange={(e) => setNewConnector({ ...newConnector, endpoint: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-input rounded-lg text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Integration Protocol</label>
                <CustomSelect
                  ariaLabel="Integration Protocol"
                  fullWidth
                  value={newConnector.protocol}
                  onChange={(val) => setNewConnector({ ...newConnector, protocol: val })}
                  options={[
                    { value: 'REST JSON', label: 'REST JSON API' },
                    { value: 'GraphQL v4', label: 'GraphQL Endpoint' },
                    { value: 'REST OAuth2', label: 'OAuth2 Authenticated API' },
                    { value: 'Audit Agent', label: 'Local Campus Audit Daemon' },
                  ]}
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setAddConnectorModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createConnectorMutation.isPending}
                  className="px-4 py-2 text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm disabled:opacity-50"
                >
                  {createConnectorMutation.isPending ? 'Deploying…' : 'Deploy Collector'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cadence Config Modal */}
      {cadenceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
              <div className="flex items-center gap-2">
                <Sliders className="w-5 h-5 text-primary" />
                <h2 className="font-bold text-sm text-foreground">Automated Ingestion Frequency</h2>
              </div>
              <button
                onClick={() => setCadenceModalOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-muted-foreground">
                Set how often the CyberTrack Nexus automated workers query TryHackMe, LeetCode, and HackTheBox APIs for student telemetry.
              </p>

              <div className="space-y-2">
                {['2', '6', '12', '24'].map((hours) => (
                  <label
                    key={hours}
                    className={cn(
                      'flex items-center justify-between p-3 rounded-xl border cursor-pointer text-xs transition-colors',
                      selectedCadence === hours
                        ? 'bg-primary/10 border-primary text-foreground font-bold'
                        : 'border-border hover:bg-accent/40 text-muted-foreground'
                    )}
                  >
                    <span>Poll Every {hours} Hours ({hours === '2' ? 'High Frequency' : hours === '6' ? 'Recommended' : 'Batch Economy'})</span>
                    <input
                      type="radio"
                      name="cadence"
                      value={hours}
                      checked={selectedCadence === hours}
                      onChange={() => setSelectedCadence(hours)}
                      className="accent-primary"
                    />
                  </label>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setCadenceModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm"
                >
                  Save Schedule
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
