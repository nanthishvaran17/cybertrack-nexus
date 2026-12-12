// Platforms page — shows connected platforms, linked student accounts, sync actions, and account linking modal
import { useEffect, useMemo, useState } from 'react';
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
  Link2,
  Loader2,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/features/auth/AuthContext';
import type { PaginatedResponse, Platform, PlatformAccount, Student } from '@/types';
import { cn, statusBadgeClass, statusLabel } from '@/lib/utils';
import { useSEO } from '@/hooks/useSEO';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { PageLoadingState } from '@/components/ui/LoadingState';

const PLATFORM_PLACEHOLDERS: Record<string, { username: string; url: string; buildUrl?: (u: string) => string }> = {
  tryhackme: {
    username: 'e.g. dharun_sec',
    url: 'https://tryhackme.com/p/username',
    buildUrl: (u) => `https://tryhackme.com/p/${encodeURIComponent(u)}`,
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
    buildUrl: (u) => `https://leetcode.com/u/${encodeURIComponent(u)}`,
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

function platformAccentBar(slug: string): string {
  switch (slug) {
    case 'tryhackme':
      return 'from-rose-500 to-orange-500';
    case 'hackthebox':
      return 'from-emerald-500 to-teal-500';
    case 'cisco_netacad':
      return 'from-sky-500 to-blue-600';
    case 'portswigger':
      return 'from-amber-500 to-orange-500';
    default:
      return 'from-indigo-600 to-blue-500';
  }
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

  const needsStudentEnrichment = Boolean(
    accounts?.some((a) => !a.student_name || !a.register_number)
  );

  const { data: studentsPage } = useQuery<PaginatedResponse<Student>>({
    queryKey: ['students', 'for-platform-link'],
    queryFn: async () => (await api.get<PaginatedResponse<Student>>('/students?page=1&page_size=100')).data,
    enabled: linkModalOpen || needsStudentEnrichment,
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
        `Linked @${created.external_username || 'account'} on ${created.platform_name}${created.student_name ? ` for ${created.student_name}` : ''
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
  const studentById = useMemo(
    () => new Map(allStudents.map((st) => [st.id, st])),
    [allStudents]
  );
  const students = isStudentOnly && user?.email
    ? allStudents.filter((st) => st.institutional_email.toLowerCase() === user.email.toLowerCase())
    : allStudents;
  const activeConnectorsCount = (platforms ?? []).filter((p) => p.enabled).length;
  const totalLinkedAccounts = (accounts ?? []).length;

  const selectedPlatform = (platforms ?? []).find((p) => p.id === selectedPlatformId);
  const selectedStudent = students.find((s) => s.id === selectedStudentId);
  const existingLinkedAccount =
    selectedPlatformId && selectedStudentId
      ? (accounts ?? []).find(
        (acc) => acc.platform_id === selectedPlatformId && acc.student_id === selectedStudentId
      )
      : undefined;
  const activePlaceholders =
    (selectedPlatform && PLATFORM_PLACEHOLDERS[selectedPlatform.slug]) ||
    (selectedPlatform?.website_url
      ? {
        username: DEFAULT_PLACEHOLDERS.username,
        url: `${selectedPlatform.website_url.replace(/\/+$/, '')}/username`,
      }
      : DEFAULT_PLACEHOLDERS);
  const suggestedProfileUrl =
    selectedPlatform &&
      externalUsername.trim() &&
      PLATFORM_PLACEHOLDERS[selectedPlatform.slug]?.buildUrl
      ? PLATFORM_PLACEHOLDERS[selectedPlatform.slug].buildUrl!(externalUsername.trim())
      : null;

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

        {/* Executive Platforms Header */}
        <header className="executive-hero p-5 sm:p-6">
          <div className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-sky-400 via-[#4f75f5] to-emerald-400 pointer-events-none" />
          <div className="absolute -top-20 -right-20 w-72 h-72 bg-sky-400/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-sky-300 shadow-sm shrink-0">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-400/15 border border-sky-300/30 text-sky-200 text-[11px] font-mono font-semibold">
                    {activeConnectorsCount} Active Connectors
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-400/15 border border-emerald-300/30 text-emerald-200 text-[11px] font-mono font-semibold">
                    {totalLinkedAccounts} Linked Profiles
                  </span>
                </div>
                <h1 className="page-title text-white">
                  Learning &amp; CTF Platforms
                </h1>
                <p className="text-xs sm:text-sm text-slate-200/85 mt-1">
                  Manage connected learning platforms, sync status, and linked student profiles.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setLinkModalOpen(true)}
                className="inline-flex items-center gap-2 text-xs font-extrabold px-4 py-2.5 rounded-xl bg-white hover:bg-sky-50 text-[#0f1d45] transition-all shadow-lg shadow-black/20"
              >
                <Plus className="w-4 h-4 text-[#2046ea]" />
                Link Student Account
              </button>
            </div>
          </div>
        </header>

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

              const supportsApiSync = Boolean(platform.supported_capabilities?.api_sync);

              return (
                <div key={platform.id} className="relative overflow-hidden glass-card p-6 flex flex-col justify-between gap-5">
                  <div className={cn('absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r opacity-90 pointer-events-none', platformAccentBar(platform.slug))} />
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
                          {supportsApiSync ? `${syncedCount} synced` : `${linked.length} linked`}
                        </span>
                      </div>

                      {linked.length === 0 ? (
                        <div className="p-3.5 rounded-lg bg-muted/35 border border-border/60 text-center">
                          <p className="text-xs text-muted-foreground">No student accounts linked yet.</p>
                        </div>
                      ) : (
                        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                          {(expandedPlatforms[platform.id] ? linked : linked.slice(0, 5)).map((acc) => {
                            const matchedStudent = studentById.get(acc.student_id);
                            const resolvedName = acc.student_name || matchedStudent?.full_name || null;
                            const resolvedReg = acc.register_number || matchedStudent?.register_number || null;
                            const primaryLabel = resolvedName || acc.external_username || 'Student Account';
                            const showUsernameSubline =
                              Boolean(acc.external_username) && acc.external_username !== primaryLabel;
                            const secondaryLabel = [
                              resolvedReg,
                              showUsernameSubline ? acc.external_username : null,
                            ]
                              .filter(Boolean)
                              .join(' · ');

                            return (
                              <Link
                                to={`/students/${acc.student_id}`}
                                key={acc.id}
                                className="flex items-center justify-between gap-2 text-xs p-2.5 rounded-lg bg-muted/35 dark:bg-card/60 border border-border/70 hover:border-primary/40 hover:bg-accent/50 transition-all group"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <SyncStatusIcon status={acc.sync_status} />
                                  <div className="min-w-0">
                                    <p className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                                      {primaryLabel}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground font-mono truncate">
                                      {secondaryLabel || 'Linked institutional profile'}
                                    </p>
                                  </div>
                                </div>
                                <span className={cn('badge shrink-0', statusBadgeClass(acc.sync_status))}>
                                  {statusLabel(acc.sync_status)}
                                </span>
                              </Link>
                            );
                          })}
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
            if (e.target === e.currentTarget && !linkMutation.isPending) setLinkModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 dark:bg-black/80 backdrop-blur-md animate-fade-in"
        >
          <div className="relative w-full max-w-xl bg-card border border-border/90 rounded-2xl shadow-2xl animate-scale-in ring-1 ring-primary/10">
            {/* Executive Luminous Accent Hairline */}
            <div className="relative flex items-start justify-between gap-4 px-6 py-5 border-b border-border/80 bg-gradient-to-br from-primary/[0.08] via-muted/40 to-transparent rounded-t-2xl overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-[#3154f5] via-sky-400 to-emerald-400 pointer-events-none" />
              <div className="flex items-start gap-3.5 min-w-0">
                {selectedPlatform ? (
                  <PlatformBrandIcon slug={selectedPlatform.slug} />
                ) : (
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3154f5] to-[#0ea5e9] border border-white/20 flex items-center justify-center text-white shadow-md shadow-primary/25 shrink-0">
                    <Link2 className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <h2 id="link-platform-modal-title" className="font-bold text-base text-foreground tracking-tight">
                    Link External Learning Platform Account
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                    Connect a student&apos;s CTF or lab handle for department verification and progress sync.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={linkMutation.isPending}
                onClick={() => setLinkModalOpen(false)}
                className="p-1.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-accent/80 transition-colors shrink-0 disabled:opacity-40"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleLinkAccountSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="flex items-center justify-between text-xs font-semibold text-foreground">
                    <span>Target Platform</span>
                    <span className="text-[10px] font-mono font-medium text-muted-foreground">Required</span>
                  </label>
                  <CustomSelect
                    ariaLabel="Target Platform"
                    menuTitle="Platform Connectors"
                    fullWidth
                    className="h-10"
                    placeholder="Select Platform Provider..."
                    value={selectedPlatformId}
                    onChange={setSelectedPlatformId}
                    options={[
                      { value: '', label: 'Select Platform Provider...' },
                      ...(platforms ?? []).map((p) => {
                        const hasApi = Boolean(p.supported_capabilities?.api_sync);
                        return {
                          value: p.id,
                          label: p.display_name,
                          description: hasApi ? 'Automated API telemetry sync' : 'Manual certificate & proof queue',
                          dotColor: (hasApi ? 'emerald' : 'amber') as 'emerald' | 'amber',
                          badge: hasApi ? 'API' : 'Manual',
                        };
                      }),
                    ]}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center justify-between text-xs font-semibold text-foreground">
                    <span>Enrolled Student</span>
                    <span className="text-[10px] font-mono font-medium text-muted-foreground">Required</span>
                  </label>
                  <CustomSelect
                    ariaLabel="Enrolled Student"
                    menuTitle="Department Roster"
                    fullWidth
                    searchable
                    className="h-10"
                    icon={<UserCheck className="w-3.5 h-3.5 text-primary" />}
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
              </div>

                      {existingLinkedAccount && (
                        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-300">
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                          <div>
                            <p className="font-semibold">
                              {selectedStudent?.full_name || 'This student'} already has an active{' '}
                              {selectedPlatform?.display_name} link.
                            </p>
                            <p className="text-[11px] opacity-90 mt-0.5 font-mono">
                              Linked handle: @{existingLinkedAccount.external_username || 'pending'} · Status:{' '}
                              {statusLabel(existingLinkedAccount.sync_status)}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <label
                          htmlFor="platform-username"
                          className="flex items-center justify-between text-xs font-semibold text-foreground"
                        >
                          <span>Platform Username / Handle</span>
                          <span className="text-[10px] font-mono font-medium text-muted-foreground">Case-sensitive</span>
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-md bg-muted/80 border border-border/70 flex items-center justify-center text-muted-foreground pointer-events-none">
                            <Terminal className="w-3 h-3" />
                          </span>
                          <input
                            id="platform-username"
                            type="text"
                            required
                            placeholder={activePlaceholders.username}
                            value={externalUsername}
                            onChange={(e) => setExternalUsername(e.target.value)}
                            className="w-full h-10 pl-10 pr-3.5 bg-background/90 border border-input rounded-xl text-xs font-mono text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor="platform-profile-url" className="text-xs font-semibold text-foreground">
                            Public Profile URL{' '}
                            <span className="text-muted-foreground font-normal">(Optional)</span>
                          </label>
                          {suggestedProfileUrl && !profileUrl.trim() && (
                            <button
                              type="button"
                              onClick={() => setProfileUrl(suggestedProfileUrl)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                            >
                              <Sparkles className="w-3 h-3" />
                              Fill suggested URL
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-md bg-muted/80 border border-border/70 flex items-center justify-center text-muted-foreground pointer-events-none">
                            <ExternalLink className="w-3 h-3" />
                          </span>
                          <input
                            id="platform-profile-url"
                            type="url"
                            placeholder={activePlaceholders.url}
                            value={profileUrl}
                            onChange={(e) => setProfileUrl(e.target.value)}
                            className="w-full h-10 pl-10 pr-3.5 bg-background/90 border border-input rounded-xl text-xs text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                          />
                        </div>
                      </div>

                      <div
                        className={cn(
                          'flex items-start gap-3 p-3.5 rounded-xl border text-xs',
                          selectedPlatform?.supported_capabilities?.api_sync
                            ? 'bg-primary/[0.06] border-primary/25 text-foreground'
                            : 'bg-muted/45 border-border/80 text-muted-foreground'
                        )}
                      >
                        <div
                          className={cn(
                            'w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5',
                            selectedPlatform?.supported_capabilities?.api_sync
                              ? 'bg-primary/15 border-primary/30 text-primary'
                              : 'bg-card border-border text-amber-600 dark:text-amber-400'
                          )}
                        >
                          {selectedPlatform?.supported_capabilities?.api_sync ? (
                            <ShieldCheck className="w-4 h-4" />
                          ) : (
                            <Clock className="w-4 h-4" />
                          )}
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-foreground text-xs">Verification &amp; Sync Policy</p>
                            {selectedPlatform && (
                              <span
                                className={cn(
                                  'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md border',
                                  selectedPlatform.supported_capabilities?.api_sync
                                    ? 'bg-emerald-500/12 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
                                    : 'bg-amber-500/12 border-amber-500/25 text-amber-700 dark:text-amber-400'
                                )}
                              >
                                {selectedPlatform.supported_capabilities?.api_sync ? 'API Sync Ready' : 'Faculty Review'}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground leading-relaxed">
                            {selectedPlatform?.supported_capabilities?.api_sync
                              ? `Newly linked ${selectedPlatform.display_name} accounts start in awaiting verification and automatically move to healthy once synced.`
                              : 'Newly linked accounts start in awaiting verification status until confirmed by faculty or synced.'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-4 border-t border-border/80">
                        <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          Press <kbd className="kbd-key">Esc</kbd> to cancel
                        </span>
                        <div className="flex items-center gap-2.5 ml-auto">
                          <button
                            type="button"
                            disabled={linkMutation.isPending}
                            onClick={() => setLinkModalOpen(false)}
                            className="px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground bg-card border border-border hover:bg-accent rounded-xl transition-colors disabled:opacity-50"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={linkMutation.isPending}
                            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl shadow-sm shadow-primary/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {linkMutation.isPending ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                Linking...
                              </>
                            ) : (
                              <>
                                <Link2 className="w-3.5 h-3.5" />
                                Link Account
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                </div>
      )}
    </>
  );
}
