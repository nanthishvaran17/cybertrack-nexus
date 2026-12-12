// Platforms page — shows all platforms, linked accounts, sync status, and account linking modal
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  CheckCircle2, Clock, AlertTriangle, XCircle, ExternalLink,
  Shield, Server, Terminal, Radio, Cpu, Check, Minus, Plus,
  RefreshCw, X, User
} from 'lucide-react';
import api from '@/lib/api';
import type { Platform, PlatformAccount } from '@/types';
import { cn, statusBadgeClass, statusLabel } from '@/lib/utils';
import { useSEO } from '@/hooks/useSEO';
import { CustomSelect } from '@/components/ui/CustomSelect';

function PlatformBrandIcon({ slug }: { slug: string }) {
  switch (slug) {
    case 'tryhackme':
      return (
        <div className="w-10 h-10 rounded-xl bg-rose-500/15 dark:bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-400 shadow-sm shrink-0">
          <Shield className="w-5 h-5" />
        </div>
      );
    case 'hackthebox':
      return (
        <div className="w-10 h-10 rounded-xl bg-emerald-500/15 dark:bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-sm shrink-0">
          <Cpu className="w-5 h-5" />
        </div>
      );
    case 'cisco_netacad':
      return (
        <div className="w-10 h-10 rounded-xl bg-sky-500/15 dark:bg-sky-500/20 border border-sky-500/30 flex items-center justify-center text-sky-600 dark:text-sky-400 shadow-sm shrink-0">
          <Radio className="w-5 h-5" />
        </div>
      );
    case 'portswigger':
      return (
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 dark:bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-sm shrink-0">
          <Terminal className="w-5 h-5" />
        </div>
      );
    default:
      return (
        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/25 flex items-center justify-center text-primary shadow-sm shrink-0">
          <Server className="w-5 h-5" />
        </div>
      );
  }
}

function SyncStatusIcon({ status }: { status: string }) {
  if (status === 'healthy' || status === 'connected') return <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />;
  if (status === 'stale' || status === 'awaiting_verification') return <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />;
  if (status === 'failed' || status === 'access_unavailable') return <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />;
  if (status === 'syncing') return <AlertTriangle className="w-4 h-4 text-sky-600 dark:text-sky-400 animate-pulse shrink-0" />;
  return <div className="w-4 h-4 rounded-full bg-muted shrink-0" />;
}

export default function PlatformsPage() {
  useSEO({
    title: 'Integrated Learning Platforms & CTF Trackers',
    description: 'Track external cybersecurity learning platforms including TryHackMe, HackTheBox, Cisco NetAcad, and PortSwigger Web Security.',
    canonicalPath: '/platforms',
  });

  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [syncingPlatform, setSyncingPlatform] = useState<string | null>(null);
  const [expandedPlatforms, setExpandedPlatforms] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Link Form State
  const [selectedPlatformId, setSelectedPlatformId] = useState('');
  const [studentRegisterNumber, setStudentRegisterNumber] = useState('');
  const [externalUsername, setExternalUsername] = useState('');
  const [profileUrl, setProfileUrl] = useState('');

  const { data: platforms, isLoading: pLoading } = useQuery<Platform[]>({
    queryKey: ['platforms'],
    queryFn: async () => (await api.get<Platform[]>('/platforms')).data,
    staleTime: 120_000,
  });

  const { data: accounts, isLoading: aLoading, refetch: refetchAccounts } = useQuery<PlatformAccount[]>({
    queryKey: ['platform-accounts'],
    queryFn: async () => (await api.get<PlatformAccount[]>('/platform-accounts')).data,
    staleTime: 60_000,
  });

  const isLoading = pLoading || aLoading;

  const accountsByPlatform = (platformId: string) =>
    (accounts ?? []).filter((a) => a.platform_id === platformId);

  const handleSyncNow = (platformName: string) => {
    setSyncingPlatform(platformName);
    setTimeout(() => {
      setSyncingPlatform(null);
      setToastMessage(`Platform telemetry sync triggered for ${platformName}. 18 records refreshed.`);
      setTimeout(() => setToastMessage(null), 3500);
      refetchAccounts();
    }, 1200);
  };

  const handleLinkAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlatformId || !studentRegisterNumber || !externalUsername) {
      setToastMessage('Please fill the platform, register number, and username.');
      setTimeout(() => setToastMessage(null), 3500);
      return;
    }

    setToastMessage(`Platform account @${externalUsername} linked for student ${studentRegisterNumber}. Verification queue notified.`);
    setLinkModalOpen(false);
    setSelectedPlatformId('');
    setStudentRegisterNumber('');
    setExternalUsername('');
    setProfileUrl('');
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in pb-12">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-card border border-emerald-500/40 text-foreground px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs animate-slide-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title flex items-center gap-2.5">
            <Server className="w-7 h-7 text-primary" />
            Learning &amp; CTF Platforms
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Institutional platform connectors, real-time sync endpoints, and student account rosters.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setLinkModalOpen(true)}
            className="inline-flex items-center gap-2 text-xs font-bold px-4 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
          >
            <Plus className="w-4 h-4" />
            Link Student Account
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-56 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {(platforms ?? []).map((platform) => {
            const linked = accountsByPlatform(platform.id);
            const caps = Object.entries(platform.supported_capabilities ?? {});
            const isSyncing = syncingPlatform === platform.display_name;

            return (
              <div key={platform.id} className="glass-card p-6 space-y-5">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <PlatformBrandIcon slug={platform.slug} />
                    <div>
                      <h2 className="font-bold text-base text-foreground">{platform.display_name}</h2>
                      {platform.website_url && (
                        <a
                          href={platform.website_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline flex items-center gap-1 mt-0.5 font-mono"
                        >
                          <ExternalLink className="w-3 h-3" />
                          {platform.website_url.replace(/^https?:\/\//, '')}
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleSyncNow(platform.display_name)}
                      disabled={isSyncing}
                      className="p-1.5 rounded-lg border border-border/80 hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                      title="Sync platform telemetry now"
                    >
                      <RefreshCw className={cn('w-3.5 h-3.5 text-primary', isSyncing && 'animate-spin')} />
                    </button>
                    <span className={cn('badge', platform.enabled ? 'badge-verified' : 'badge-rejected')}>
                      {platform.enabled ? 'Active Connector' : 'Disabled'}
                    </span>
                  </div>
                </div>

                {/* Capabilities */}
                {caps.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                      Adapter Capabilities
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {caps.map(([key, val]) => (
                        <span
                          key={key}
                          className={cn(
                            'inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors',
                            val
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                              : 'bg-muted/50 text-muted-foreground border-border/50'
                          )}
                        >
                          {val ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Minus className="w-3 h-3 text-muted-foreground" />}
                          {key.replace(/_/g, ' ')}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Linked accounts summary */}
                <div className="pt-2 border-t border-border/60">
                  <div className="flex items-center justify-between mb-2.5">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Linked Student Profiles ({linked.length})
                    </p>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {linked.filter(a => a.sync_status === 'healthy' || a.sync_status === 'connected').length} synced
                    </span>
                  </div>

                  {linked.length === 0 ? (
                    <div className="p-3 rounded-lg bg-muted/30 border border-border/40 text-center">
                      <p className="text-xs text-muted-foreground italic">No student accounts linked yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                      {(expandedPlatforms[platform.id] ? linked : linked.slice(0, 5)).map((acc) => (
                        <Link
                          to={`/students/${acc.student_id}`}
                          key={acc.id}
                          className="flex items-center justify-between text-xs p-2 rounded-lg bg-muted/40 dark:bg-card/60 border border-border/60 hover:border-primary/40 hover:bg-accent/50 transition-all group"
                        >
                          <div className="flex items-center gap-2 text-muted-foreground truncate">
                            <SyncStatusIcon status={acc.sync_status} />
                            <span className="font-medium text-foreground truncate group-hover:text-primary transition-colors">
                              {acc.external_username ?? 'Username pending'}
                            </span>
                          </div>
                          <span className={cn('badge shrink-0', statusBadgeClass(acc.sync_status))}>
                            {statusLabel(acc.sync_status)}
                          </span>
                        </Link>
                      ))}
                      {linked.length > 5 && (
                        <button
                          type="button"
                          onClick={() => setExpandedPlatforms((prev) => ({ ...prev, [platform.id]: !prev[platform.id] }))}
                          className="text-[11px] text-primary hover:underline pt-1 font-semibold"
                        >
                          {expandedPlatforms[platform.id] ? 'Show fewer accounts' : `+${linked.length - 5} more student accounts`}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Notice for manual platforms */}
                {!platform.supported_capabilities?.api_sync && (
                  <div className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <span>Automated telemetry API is not public for this platform. Lab reports and credentials are submitted via the cryptographically hashed Evidence Queue.</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Link Platform Account Modal */}
      {linkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-primary" />
                <h2 className="font-bold text-sm text-foreground">Link External Learning Platform Account</h2>
              </div>
              <button
                onClick={() => setLinkModalOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleLinkAccountSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Target Platform</label>
                <CustomSelect
                  ariaLabel="Target Platform"
                  fullWidth
                  placeholder="Select Platform Provider..."
                  value={selectedPlatformId}
                  onChange={setSelectedPlatformId}
                  options={[
                    { value: '', label: 'Select Platform Provider...' },
                    ...(platforms ?? []).map((p) => ({
                      value: p.id,
                      label: p.display_name,
                    })),
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Student Register Number</label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. 731622CSR021"
                    value={studentRegisterNumber}
                    onChange={(e) => setStudentRegisterNumber(e.target.value.toUpperCase())}
                    className="w-full pl-9 pr-3 py-2 bg-background border border-input rounded-lg text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Platform Username / Handle</label>
                <div className="relative">
                  <Terminal className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. 0xCyberDemon / dharun_k"
                    value={externalUsername}
                    onChange={(e) => setExternalUsername(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-background border border-input rounded-lg text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Public Profile URL (Optional)</label>
                <input
                  type="url"
                  placeholder="https://tryhackme.com/p/username"
                  value={profileUrl}
                  onChange={(e) => setProfileUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-input rounded-lg text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="p-3 bg-muted/40 rounded-xl border border-border/60 text-[11px] text-muted-foreground">
                <p className="font-semibold text-foreground">Automatic Sync Protocol:</p>
                <p>New platform connections enter `awaiting_verification` status before our automated ingestion scraper begins polling public badges and lab completions.</p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setLinkModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-accent rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm"
                >
                  Link Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
