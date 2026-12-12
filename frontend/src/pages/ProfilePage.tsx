import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Shield,
  CheckCircle2,
  Lock,
  Activity,
  Users,
  FileCheck,
  Smartphone,
  LogOut,
  Settings,
  Clock,
  Sliders,
  ArrowRight,
  Zap,
  Globe,
  BadgeCheck,
} from 'lucide-react';
import api from '@/lib/api';
import type { OverviewMetrics } from '@/types';
import { useAuth } from '@/features/auth/AuthContext';
import { getInitials, cn } from '@/lib/utils';
import { useSEO } from '@/hooks/useSEO';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import {
  getPrimaryRole,
  getRoleMeta,
  loadUserSettings,
  loadDeptSettings,
} from '@/lib/roleConfig';

interface SessionItem {
  id: string;
  device: string;
  ip: string;
  location: string;
  isCurrent: boolean;
  lastActive: string;
}

const INITIAL_SESSIONS: SessionItem[] = [
  {
    id: 'sess-1',
    device: 'Windows 11 · Chrome Browser',
    ip: '172.16.20.14',
    location: 'Erode, Tamil Nadu',
    isCurrent: true,
    lastActive: 'Active now',
  },
  {
    id: 'sess-2',
    device: 'iOS 17 · Mobile Safari',
    ip: '49.207.182.91',
    location: 'Coimbatore, Tamil Nadu',
    isCurrent: false,
    lastActive: '3 hours ago',
  },
];

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const primaryRole = getPrimaryRole(user);
  const roleMeta = getRoleMeta(primaryRole);
  const userSettings = useMemo(() => loadUserSettings(user), [user]);
  const deptSettings = useMemo(() => loadDeptSettings(), []);

  useSEO({
    title: 'Account & Role Profile',
    description: 'View your role permissions, institutional clearance, active sessions, and workspace overview.',
    canonicalPath: '/profile',
  });

  const [activeTab, setActiveTab] = useState<'permissions' | 'sessions' | 'activity'>('permissions');
  const [sessions, setSessions] = useState<SessionItem[]>(INITIAL_SESSIONS);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<
    | { type: 'logout' }
    | { type: 'revoke-one'; id: string; device: string }
    | { type: 'revoke-all' }
    | null
  >(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const isStaffOrAbove = primaryRole === 'hod' || primaryRole === 'admin' || primaryRole === 'staff';

  const { data: overview, isLoading: overviewLoading } = useQuery<OverviewMetrics>({
    queryKey: ['analytics', 'overview'],
    queryFn: async () => {
      const res = await api.get<OverviewMetrics>('/analytics/overview');
      return res.data;
    },
    enabled: isStaffOrAbove,
    staleTime: 60_000,
    retry: 1,
  });

  const { data: liveDept } = useQuery<{
    dept_code: string;
    dept_name: string;
    sync_frequency_hours: number;
    academic_year: string;
  }>({
    queryKey: ['settings', 'department'],
    queryFn: async () => {
      const res = await api.get('/settings/department');
      return res.data;
    },
    staleTime: 60_000,
    retry: 1,
  });

  const activeDeptCode = liveDept?.dept_code || deptSettings.deptCode;
  const activeDeptName = liveDept?.dept_name || deptSettings.deptName;
  const activeSyncHours = liveDept?.sync_frequency_hours ?? Number(deptSettings.syncFrequency || 6);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleConfirmAction = async () => {
    if (!confirmState) return;
    if (confirmState.type === 'logout') {
      setConfirmLoading(true);
      try {
        setConfirmState(null);
        await logout();
      } finally {
        setConfirmLoading(false);
      }
      return;
    }
    if (confirmState.type === 'revoke-one') {
      setSessions((prev) => prev.filter((s) => s.id !== confirmState.id));
      showToast(`Signed out session on ${confirmState.device}.`);
      setConfirmState(null);
      return;
    }
    if (confirmState.type === 'revoke-all') {
      setSessions((prev) => prev.filter((s) => s.isCurrent));
      showToast('All secondary sessions have been signed out.');
      setConfirmState(null);
    }
  };

  const statCards = useMemo(() => {
    const fmtCount = (val: number | undefined) =>
      overviewLoading ? '...' : val !== undefined ? String(val) : '—';

    if (primaryRole === 'hod' || primaryRole === 'admin') {
      return [
        {
          label: 'Active Students',
          value: fmtCount(overview?.total_active_students),
          note: `${activeDeptCode} enrolled roster`,
          icon: Users,
          tone: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10',
        },
        {
          label: 'Verified Certs',
          value: fmtCount(overview?.verified_certificates),
          note: 'Audited credentials',
          icon: FileCheck,
          tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10',
        },
        {
          label: 'Pending Evidence',
          value: fmtCount(overview?.pending_evidence),
          note: 'Awaiting verification',
          icon: Activity,
          tone: 'text-amber-600 dark:text-amber-400 bg-amber-500/10',
        },
        {
          label: 'Sync Cadence',
          value: `Every ${activeSyncHours}h`,
          note: 'Telemetry scheduler',
          icon: Zap,
          tone: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10',
        },
      ];
    }

    if (primaryRole === 'staff') {
      return [
        {
          label: 'Clearance Role',
          value: 'Level 2',
          note: 'Faculty Mentor access',
          icon: Shield,
          tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10',
        },
        {
          label: 'Inactivity SLA',
          value: `${userSettings.menteeInactivityDays} Days`,
          note: 'Mentee alert threshold',
          icon: Clock,
          tone: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10',
        },
        {
          label: 'Pending Queue',
          value: fmtCount(overview?.pending_evidence),
          note: 'Submissions to verify',
          icon: FileCheck,
          tone: 'text-amber-600 dark:text-amber-400 bg-amber-500/10',
        },
        {
          label: 'Review Flow',
          value: userSettings.autoAdvanceReview ? 'Auto-Next' : 'Standard',
          note: 'Evidence desk mode',
          icon: Sliders,
          tone: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10',
        },
      ];
    }

    return [
      {
        label: 'Account Role',
        value: 'Student',
        note: activeDeptCode,
        icon: Shield,
        tone: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10',
      },
      {
        label: 'Linked Platforms',
        value: 'Active',
        note: 'TryHackMe & NetAcad',
        icon: Globe,
        tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10',
      },
      {
        label: 'Notifications',
        value: userSettings.notifications.newEvidence ? 'Enabled' : 'Paused',
        note: 'Verification updates',
        icon: Activity,
        tone: 'text-amber-600 dark:text-amber-400 bg-amber-500/10',
      },
      {
        label: 'Account Status',
        value: 'Verified',
        note: 'Institutional access',
        icon: BadgeCheck,
        tone: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10',
      },
    ];
  }, [primaryRole, overview, overviewLoading, activeDeptCode, activeSyncHours, userSettings]);

  const roleActivities = useMemo(() => {
    if (primaryRole === 'hod') {
      return [
        {
          id: 'a1',
          action: 'Approved Student Certificate',
          target: 'Dharun Kumar S (731622CSR021) — TryHackMe Pre-Security',
          time: '24 mins ago',
        },
        {
          id: 'a2',
          action: 'Exported Accreditation Summary',
          target: `NAAC Criteria 2.6.2 Report · ${liveDept?.academic_year || deptSettings.academicYear}`,
          time: 'Yesterday',
        },
        {
          id: 'a3',
          action: 'Assigned Faculty Mentor Cohort',
          target: 'Year III Section A & B roster synchronized',
          time: '2 days ago',
        },
      ];
    }
    if (primaryRole === 'admin') {
      return [
        {
          id: 'a1',
          action: 'Completed Platform Telemetry Sync',
          target: 'Updated TryHackMe and GitHub student snapshots',
          time: '45 mins ago',
        },
        {
          id: 'a2',
          action: 'Verified Connector Health',
          target: 'All 4 department learning adapters responding',
          time: 'Yesterday',
        },
      ];
    }
    return [
      {
        id: 'a1',
        action: 'Verified Student Evidence Submission',
        target: 'Kavitha R (731622CSR045) — Cisco Introduction to Cybersecurity',
        time: '35 mins ago',
      },
      {
        id: 'a2',
        action: 'Logged Mentor Intervention Note',
        target: 'Bhavani K — Follow-up scheduled for weekly lab streak',
        time: 'Yesterday',
      },
      {
        id: 'a3',
        action: 'Reviewed Cohort Activity Digest',
        target: 'Assigned Cybersecurity cohort summary checked',
        time: '3 days ago',
      },
    ];
  }, [primaryRole, liveDept?.academic_year, deptSettings.academicYear]);

  const rolePillStyle =
    primaryRole === 'hod'
      ? 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25'
      : primaryRole === 'admin'
      ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25'
      : primaryRole === 'staff'
      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
      : 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25';

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-fade-in pb-12">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 popover-surface text-foreground px-4 py-3 rounded-xl flex items-center gap-2.5 text-xs animate-slide-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span className="font-medium">{toastMessage}</span>
        </div>
      )}

      {/* Clean Header Card */}
      <section className="glass-card p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative w-14 h-14 rounded-2xl bg-primary/10 border border-primary/25 flex items-center justify-center text-lg font-extrabold text-primary shrink-0">
              {user ? getInitials(user.display_name) : 'CT'}
              <span
                title="Active Account"
                className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-card"
              />
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight truncate">
                  {user?.display_name || 'Staff Member'}
                </h1>
                <span className={cn('text-[11px] font-semibold px-2.5 py-0.5 rounded-full border', rolePillStyle)}>
                  {roleMeta.label}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-muted-foreground truncate">
                {userSettings.designation} · {activeDeptName}
              </p>

              <p className="text-xs text-muted-foreground font-mono truncate">
                {user?.email} · {userSettings.employeeId} · {roleMeta.clearanceLevel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="px-4 py-2 rounded-xl bg-primary/10 hover:bg-primary/15 border border-primary/25 text-primary text-xs font-semibold transition-colors inline-flex items-center gap-2"
            >
              <Settings className="w-3.5 h-3.5" />
              Role Settings
            </button>
            <button
              type="button"
              onClick={() => setConfirmState({ type: 'logout' })}
              className="px-3.5 py-2 rounded-xl bg-card border border-border hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-500/30 text-xs font-semibold text-muted-foreground transition-colors inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </section>

      {/* 4 Clean Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="glass-card p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">{card.label}</span>
                <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center shrink-0', card.tone)}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-foreground">{card.value}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{card.note}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Clean Segmented Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-muted/70 border border-border/80">
        {[
          { id: 'permissions' as const, label: 'Role & Access Scope', icon: Lock },
          { id: 'sessions' as const, label: `Active Sessions (${sessions.length})`, icon: Smartphone },
          { id: 'activity' as const, label: 'Recent Activity', icon: Activity },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'px-3.5 py-2 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-2',
                active
                  ? 'bg-card text-foreground shadow-sm border border-border/80'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className={cn('w-3.5 h-3.5', active && 'text-primary')} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Balanced 2-Column Role & Account Overview */}
      {activeTab === 'permissions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch animate-fade-in">
          <div className="lg:col-span-7 glass-card p-6 flex flex-col">
            <div className="pb-4 border-b border-border/70">
              <h2 className="text-base font-bold text-foreground">Role Permissions &amp; Access Scope</h2>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{roleMeta.summary}</p>
            </div>

            <div className="divide-y divide-border/60 flex-1">
              {roleMeta.permissions.map((perm) => (
                <div key={perm.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    {perm.granted ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <Lock className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground">{perm.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{perm.description}</p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border',
                      perm.granted
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                        : 'bg-muted text-muted-foreground border-border'
                    )}
                  >
                    {perm.granted ? 'Granted' : 'Restricted'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 glass-card p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="pb-4 border-b border-border/70">
                <h2 className="text-base font-bold text-foreground">Account Summary</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Department details and active security posture.
                </p>
              </div>

              <dl className="divide-y divide-border/60 text-xs">
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Primary Role</dt>
                  <dd className="font-semibold text-foreground">{roleMeta.label}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Department</dt>
                  <dd className="font-medium text-foreground">{activeDeptCode}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Specialization</dt>
                  <dd className="font-medium text-foreground text-right">{userSettings.specialization}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Office Hours</dt>
                  <dd className="font-medium text-foreground text-right">{userSettings.officeHours}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Two-Factor Policy</dt>
                  <dd className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {deptSettings.requireTwoFactor ? 'Enforced' : 'Optional'}
                  </dd>
                </div>
              </dl>
            </div>

            <button
              type="button"
              onClick={() => navigate('/settings')}
              className="w-full px-4 py-2.5 rounded-xl bg-secondary/70 hover:bg-accent border border-border text-xs font-semibold text-foreground inline-flex items-center justify-between transition-colors"
            >
              <span>Customize role preferences &amp; notifications</span>
              <ArrowRight className="w-3.5 h-3.5 text-primary" />
            </button>
          </div>
        </div>
      )}

      {/* Tab 2: Active Sessions */}
      {activeTab === 'sessions' && (
        <div className="glass-card overflow-hidden animate-fade-in">
          <div className="p-5 border-b border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-foreground">Active Device Sessions</h2>
              <p className="text-xs text-muted-foreground">
                Manage devices currently signed in with your institutional credentials.
              </p>
            </div>
            {sessions.some((s) => !s.isCurrent) && (
              <button
                type="button"
                onClick={() => setConfirmState({ type: 'revoke-all' })}
                className="px-3.5 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-400 hover:bg-rose-500/20 text-xs font-semibold transition-colors self-start sm:self-auto"
              >
                Sign Out Other Devices
              </button>
            )}
          </div>

          <div className="divide-y divide-border/80">
            {sessions.map((sess) => (
              <div key={sess.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-muted/70 border border-border flex items-center justify-center text-primary shrink-0">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">{sess.device}</p>
                      {sess.isCurrent && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/25">
                          This Device
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground font-mono mt-0.5">
                      {sess.ip} · {sess.location} · {sess.lastActive}
                    </p>
                  </div>
                </div>

                {!sess.isCurrent && (
                  <button
                    type="button"
                    onClick={() => setConfirmState({ type: 'revoke-one', id: sess.id, device: sess.device })}
                    className="px-3 py-1.5 rounded-lg bg-card border border-border hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-500/30 text-xs font-medium text-muted-foreground transition-colors self-start sm:self-center"
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Recent Activity */}
      {activeTab === 'activity' && (
        <div className="glass-card overflow-hidden animate-fade-in">
          <div className="p-5 border-b border-border/80">
            <h2 className="text-base font-bold text-foreground">Recent Account Activity</h2>
            <p className="text-xs text-muted-foreground">
              Actions recorded under your {roleMeta.label} account.
            </p>
          </div>
          <div className="divide-y divide-border/80">
            {roleActivities.map((act) => (
              <div key={act.id} className="p-5 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0 mt-0.5">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">{act.action}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{act.target}</p>
                  </div>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground shrink-0">{act.time}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Confirmation Popup */}
      <ConfirmDialog
        open={confirmState !== null}
        title={
          confirmState?.type === 'logout'
            ? 'Sign out of CyberTrack Nexus?'
            : confirmState?.type === 'revoke-all'
            ? 'Sign out all other devices?'
            : 'Revoke device session?'
        }
        description={
          confirmState?.type === 'logout'
            ? 'You will be signed out of your current session and redirected to the sign-in screen.'
            : confirmState?.type === 'revoke-all'
            ? 'All secondary device sessions will be terminated immediately. Your current session will remain active.'
            : `This will immediately sign out ${confirmState?.type === 'revoke-one' ? confirmState.device : 'this device'}.`
        }
        confirmLabel={
          confirmState?.type === 'logout'
            ? 'Sign Out'
            : confirmState?.type === 'revoke-all'
            ? 'Sign Out All'
            : 'Revoke Session'
        }
        variant="danger"
        icon={confirmState?.type === 'logout' ? 'logout' : 'alert'}
        isLoading={confirmLoading}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
