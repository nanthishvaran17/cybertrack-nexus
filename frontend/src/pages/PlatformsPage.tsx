// Platforms page — shows connected platforms, linked student accounts, sync actions, and account linking modal
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  ExternalLink,
  Shield,
  Server,
  Terminal,
  Radio,
  Cpu,
  Check,
  Minus,
  Plus,
  RefreshCw,
  X,
  AlertCircle,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/features/auth/AuthContext';
import type { PaginatedResponse, Platform, PlatformAccount, Student } from '@/types';
import { cn, statusBadgeClass, statusLabel } from '@/lib/utils';
import { useSEO } from '@/hooks/useSEO';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { PageLoadingState } from '@/components/ui/LoadingState';

const PLATFORM_PLACEHOLDERS: Record<string, { username: string; url: string }> = {
  tryhackme: {
    username: 'e.g. dharun_sec',
    url: 'https://tryhackme.com/p/username',
  },
  hackthebox: {
    username: 'e.g. cyber_cadet',
    url: 'https://app.hackthebox.com/profile/123456',
  },
  cisco_netacad: {
    username: 'e.g. 731622csr021@nandhaengg.edu.in',
    url: 'https://www.netacad.com/profile',
  },
  portswigger: {
    username: 'e.g. dharun.sec',
    url: 'https://portswigger.net/web-security',
  },
  leetcode: {
    username: 'e.g. dharun_dev',
    url: 'https://leetcode.com/u/username',
  },
};

const DEFAULT_PLACEHOLDERS = {
  username: 'e.g. dharun_sec',
  url: 'https://platform.example.com/profile/username',
};
const CAPABILITY_LABELS: Record<string, string> = {
  api_sync: 'API Sync',
  profile_fetch: 'Profile Fetch',
  room_completion: 'Room Completion',
  points: 'Points Tracking',
  manual_certificate_upload: 'Certificate Upload',
  course_tracking: 'Course Tracking',
  academy_modules: 'Academy Modules',
  lab_tracking: 'Lab Tracking',
};

function formatCapabilityLabel(key: string): string {
  if (CAPABILITY_LABELS[key]) return CAPABILITY_LABELS[key];
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function extractApiError(err: unknown, fallback: string): string {
  const detail = (err as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  return fallback;
}

function PlatformBrandIcon({ slug }: { slug: string }) {
  switch (slug) {
    case 'tryhackme':
      return (
        <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/25 flex items-center justify-center text-rose-600 dark:text-rose-400 shrink-0">
          <Shield className="w-5 h-5" />
        </div>
      );
    case 'hackthebox':
      return (
        <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
          <Cpu className="w-5 h-5" />
        </div>
      );
    case 'cisco_netacad':
      return (
        <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center text-sky-600 dark:text-sky-400 shrink-0">
          <Radio className="w-5 h-5" />
        </div>
      );
    case 'portswigger':
      return (
        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
          <Terminal className="w-5 h-5" />
        </div>
      );
    default:
      return (
        <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
          <Server className="w-5 h-5" />
        </div>
      );
  }
}

function SyncStatusIcon({ status }: { status: string }) {
  if (status === 'healthy' || status === 'connected') {
    return <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />;
  }
  if (status === 'stale' || status === 'awaiting_verification') {
    return <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />;
  }
  if (status === 'failed' || status === 'access_unavailable') {
    return <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />;
  }
  if (status === 'syncing') {
    return <AlertTriangle className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />;
  }
  return <div className="w-4 h-4 rounded-full bg-muted shrink-0" />;
}

export default function PlatformsPage() {
  useSEO({
    title: 'Integrated Learning Platforms & CTF Trackers',
    description:
      'Track external cybersecurity learning platforms including TryHackMe, HackTheBox, Cisco NetAcad, and PortSwigger Web Security.',
    canonicalPath: '/platforms',
  });

  const { user, hasRole } = useAuth();
  const queryClient = useQueryClient();
  const canSync = hasRole('hod', 'admin', 'staff');
  const isStudentOnly = hasRole('student') && !canSync;

  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [syncingPlatformId, setSyncingPlatformId] = useState<string | null>(null);
  const [expandedPlatforms, setExpandedPlatforms] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Link Form State
  const [selectedPlatformId, setSelectedPlatformId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [externalUsername, setExternalUsername] = useState('');
  const [profileUrl, setProfileUrl] = useState('');

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  };

  const { data: platforms, isLoading: pLoading } = useQuery<Platform[]>({
    queryKey: ['platforms'],
    queryFn: async () => (await api.get<Platform[]>('/platforms')).data,
    staleTime: 120_000,
  });

  const { data: accounts, isLoading: aLoading } = useQuery<PlatformAccount[]>({
    queryKey: ['platform-accounts'],
    queryFn: async () => (await api.get<PlatformAccount[]>('/platform-accounts')).data,
    staleTime: 60_000,
  });

  const { data: studentsPage } = useQuery<PaginatedResponse<Student>>({
    queryKey: ['students', 'for-platform-link'],
    queryFn: async () => (await api.get<PaginatedResponse<Student>>('/students?page=1&page_size=100')).data,
    enabled: linkModalOpen,
    staleTime: 60_000,
  });

  const syncMutation = useMutation({
    mutationFn: async (platformId: string) =>
      (
        await api.post<{
          platform_id: string;
          platform_name: string;
          accounts_synced: number;
          synced_at: string;
        }>(`/platforms/${platformId}/sync`)
      ).data,
    onMutate: (platformId) => {
      setSyncingPlatformId(platformId);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['platform-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['analytics', 'overview'] });
      showToast(
        `Synced ${res.accounts_synced} ${res.accounts_synced === 1 ? 'account' : 'accounts'} for ${res.platform_name}.`
      );
    },
    onError: (err) => {
      showToast(extractApiError(err, 'Failed to sync platform accounts.'), 'error');
    },
    onSettled: () => {
      setSyncingPlatformId(null);
    },
  });

  const linkMutation = useMutation({
    mutationFn: async (payload: {
      student_id: string;
      platform_id: string;
      external_username: string;
      profile_url: string | null;
    }) => (await api.post<PlatformAccount>('/platform-accounts', payload)).data,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['platform-accounts'] });
      queryClient.invalidateQueries({ queryKey: ['analytics', 'overview'] });
      showToast(
        `Linked @${created.external_username || 'account'} on ${created.platform_name}${
          created.student_name ? ` for ${created.student_name}` : ''
        }.`
      );
      setLinkModalOpen(false);
      setSelectedPlatformId('');
      setSelectedStudentId('');
      setExternalUsername('');
      setProfileUrl('');
    },
    onError: (err) => {
      showToast(extractApiError(err, 'Failed to link platform account.'), 'error');
    },
  });

  const isLoading = pLoading || aLoading;
  const allStudents = studentsPage?.items ?? [];
  const students = isStudentOnly && user?.email
    ? allStudents.filter((st) => st.institutional_email.toLowerCase() === user.email.toLowerCase())
    : allStudents;

  const selectedPlatform = (platforms ?? []).find((p) => p.id === selectedPlatformId);
  const activePlaceholders =
    (selectedPlatform && PLATFORM_PLACEHOLDERS[selectedPlatform.slug]) ||
    (selectedPlatform?.website_url
      ? {
          username: DEFAULT_PLACEHOLDERS.username,
          url: `${selectedPlatform.website_url.replace(/\/+$/, '')}/username`,
        }
      : DEFAULT_PLACEHOLDERS);

  useEffect(() => {
    if (!linkModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLinkModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [linkModalOpen]);

  useEffect(() => {
    if (linkModalOpen && isStudentOnly && students.length === 1 && !selectedStudentId) {
      setSelectedStudentId(students[0].id);
    }
  }, [linkModalOpen, isStudentOnly, students, selectedStudentId]);

  const accountsByPlatform = (platformId: string) =>
    (accounts ?? []).filter((a) => a.platform_id === platformId);

  const handleLinkAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlatformId || !selectedStudentId || !externalUsername.trim()) {
      showToast('Please select a platform, student, and enter a username.', 'error');
      return;
    }

    linkMutation.mutate({
      student_id: selectedStudentId,
      platform_id: selectedPlatformId,
      external_username: externalUsername.trim(),
      profile_url: profileUrl.trim() || null,
    });
  };

  return (
    <>
      <div className="space-y-5 w-full animate-fade-in pb-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="page-title flex items-center gap-2.5">
            <Server className="w-6 h-6 text-primary" />
            Learning &amp; CTF Platforms
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage connected learning platforms, sync status, and linked student profiles.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setLinkModalOpen(true)}
            className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Link Student Account
          </button>
        </div>
      </div>

      {isLoading ? (
        <PageLoadingState
          title="Loading Learning Platforms…"
          subtitle="Checking TryHackMe, Hack The Box, PortSwigger, and NetAcad status"
          cards={4}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {(platforms ?? []).map((platform) => {
            const linked = accountsByPlatform(platform.id);
            const booleanCaps = Object.entries(platform.supported_capabilities ?? {}).filter(
              (entry): entry is [string, boolean] => typeof entry[1] === 'boolean'
            );
            const platformNote =
              typeof platform.supported_capabilities?.notes === 'string'
                ? platform.supported_capabilities.notes
                : null;
            const isSyncing = syncingPlatformId === platform.id;
            const syncedCount = linked.filter(
              (a) => a.sync_status === 'healthy' || a.sync_status === 'connected'
            ).length;

            return (
              <div key={platform.id} className="glass-card p-6 flex flex-col justify-between gap-5">
                <div className="space-y-5">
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
                      {canSync && (
                        <button
                          type="button"
                          onClick={() => syncMutation.mutate(platform.id)}
                          disabled={isSyncing}
                          className="p-1.5 rounded-lg border border-border hover:bg-accent text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
                          title={`Sync ${platform.display_name} accounts`}
                          aria-label={`Sync ${platform.display_name}`}
                        >
                          <RefreshCw className={cn('w-3.5 h-3.5 text-primary', isSyncing && 'animate-spin')} />
                        </button>
                      )}
                      <span className={cn('badge', platform.enabled ? 'badge-verified' : 'badge-rejected')}>
                        {platform.enabled ? 'Active Connector' : 'Disabled'}
                      </span>
                    </div>
                  </div>

                  {/* Boolean Capabilities only (never render string notes as a badge) */}
                  {booleanCaps.length > 0 && (
                    <div>
                      <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                        Adapter Capabilities
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {booleanCaps.map(([key, val]) => (
                          <span
                            key={key}
                            className={cn(
                              'inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors',
                              val
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                                : 'bg-muted/50 text-muted-foreground border-border/60'
                            )}
                          >
                            {val ? (
                              <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Minus className="w-3 h-3 text-muted-foreground" />
                            )}
                            {formatCapabilityLabel(key)}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Linked accounts summary */}
                  <div className="pt-3 border-t border-border/60">
                    <div className="flex items-center justify-between mb-2.5">
                      <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                        Linked Student Profiles ({linked.length})
                      </p>
                      <span className="text-[11px] text-muted-foreground font-mono">
                        {syncedCount} synced
                      </span>
                    </div>

                    {linked.length === 0 ? (
                      <div className="p-3.5 rounded-lg bg-muted/35 border border-border/60 text-center">
                        <p className="text-xs text-muted-foreground">No student accounts linked yet.</p>
                      </div>
                    ) : (
                      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                        {(expandedPlatforms[platform.id] ? linked : linked.slice(0, 5)).map((acc) => (
                          <Link
                            to={`/students/${acc.student_id}`}
                            key={acc.id}
                            className="flex items-center justify-between gap-2 text-xs p-2.5 rounded-lg bg-muted/35 dark:bg-card/60 border border-border/70 hover:border-primary/40 hover:bg-accent/50 transition-all group"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <SyncStatusIcon status={acc.sync_status} />
                              <div className="min-w-0">
                                <p className="font-medium text-foreground truncate group-hover:text-primary transition-colors">
                                  {acc.student_name || acc.external_username || 'Student Account'}
                                </p>
                                {(acc.external_username || acc.register_number) && (
                                  <p className="text-[11px] text-muted-foreground font-mono truncate">
                                    {acc.register_number ? `${acc.register_number} · ` : ''}
                                    {acc.external_username || 'Username pending'}
                                  </p>
                                )}
                              </div>
                            </div>
                            <span className={cn('badge shrink-0', statusBadgeClass(acc.sync_status))}>
                              {statusLabel(acc.sync_status)}
                            </span>
                          </Link>
                        ))}
                        {linked.length > 5 && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPlatforms((prev) => ({
                                ...prev,
                                [platform.id]: !prev[platform.id],
                              }))
                            }
                            className="text-[11px] text-primary hover:underline pt-1 font-semibold"
                          >
                            {expandedPlatforms[platform.id]
                              ? 'Show fewer accounts'
                              : `+${linked.length - 5} more student accounts`}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Notice for manual platforms */}
                {!platform.supported_capabilities?.api_sync && (
                  <div className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <span>
                      {platformNote ||
                        'No public API is available for this platform. Students submit certificates and lab proofs through the Evidence Queue.'}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      </div>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={cn(
            'fixed bottom-6 right-6 z-50 bg-card border text-foreground px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs animate-slide-in',
            toast.type === 'error' ? 'border-rose-500/40' : 'border-emerald-500/40'
          )}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Link Platform Account Modal */}
      {linkModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="link-platform-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLinkModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
        >
          <div className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl animate-scale-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/30 rounded-t-2xl">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-primary" />
                <h2 id="link-platform-modal-title" className="font-bold text-sm text-foreground">
                  Link External Learning Platform Account
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setLinkModalOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent"
                aria-label="Close modal"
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
                <label className="text-xs font-semibold text-foreground">Enrolled Student</label>
                <CustomSelect
                  ariaLabel="Enrolled Student"
                  fullWidth
                  searchable
                  placeholder="Select Student..."
                  value={selectedStudentId}
                  onChange={setSelectedStudentId}
                  options={[
                    { value: '', label: 'Select Student...' },
                    ...students.map((st) => ({
                      value: st.id,
                      label: `${st.register_number} — ${st.full_name}`,
                      description: `Year ${st.academic_year} · Section ${st.section}`,
                    })),
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="platform-username" className="text-xs font-semibold text-foreground">
                  Platform Username / Handle
                </label>
                <div className="relative">
                  <Terminal className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <input
                    id="platform-username"
                    type="text"
                    required
                    placeholder={activePlaceholders.username}
                    value={externalUsername}
                    onChange={(e) => setExternalUsername(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-background border border-input rounded-lg text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="platform-profile-url" className="text-xs font-semibold text-foreground">
                  Public Profile URL (Optional)
                </label>
                <input
                  id="platform-profile-url"
                  type="url"
                  placeholder={activePlaceholders.url}
                  value={profileUrl}
                  onChange={(e) => setProfileUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-input rounded-lg text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="p-3 bg-muted/40 rounded-xl border border-border/60 text-[11px] text-muted-foreground">
                <p className="font-semibold text-foreground">Verification &amp; Sync</p>
                <p>
                  Newly linked accounts start in awaiting verification status until confirmed by faculty or synced.
                </p>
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
                  disabled={linkMutation.isPending}
                  className="px-4 py-2 text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-sm disabled:opacity-50"
                >
                  {linkMutation.isPending ? 'Linking...' : 'Link Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
