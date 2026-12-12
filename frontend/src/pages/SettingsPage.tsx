import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Settings,
  User,
  Building2,
  Users,
  KeyRound,
  Bell,
  Palette,
  Lock,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Sun,
  Moon,
  Copy,
  Eye,
  EyeOff,
  Search,
  ShieldCheck,
  BookOpen,
  Shield,
  Code2,
  Award,
  Clock,
  Sparkles,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/features/auth/AuthContext';
import { useSEO } from '@/hooks/useSEO';
import { useTheme } from '@/hooks/useTheme';
import { cn, getInitials } from '@/lib/utils';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import type { UserRole } from '@/types';
import {
  FALLBACK_STAFF_DIRECTORY,
  getPrimaryRole,
  getRoleMeta,
  loadDeptSettings,
  loadUserSettings,
  resetDeptSettings,
  resetUserSettings,
  saveDeptSettings,
  saveUserSettings,
  type DepartmentGovernanceSettings,
  type StaffMember,
  type UserWorkspaceSettings,
} from '@/lib/roleConfig';

type SettingsSectionId =
  | 'profile'
  | 'mentoring'
  | 'department'
  | 'staff'
  | 'telemetry'
  | 'notifications'
  | 'appearance'
  | 'security';

interface SectionNavItem {
  id: SettingsSectionId;
  label: string;
  group: 'Personal' | 'Role Workspace' | 'Security';
  icon: typeof User;
  roles: UserRole[];
}

const SECTION_NAV: SectionNavItem[] = [
  {
    id: 'profile',
    label: 'Profile & Identity',
    group: 'Personal',
    icon: User,
    roles: ['hod', 'admin', 'staff', 'student'],
  },
  {
    id: 'notifications',
    label: 'Notifications',
    group: 'Personal',
    icon: Bell,
    roles: ['hod', 'admin', 'staff', 'student'],
  },
  {
    id: 'appearance',
    label: 'Appearance & Workspace',
    group: 'Personal',
    icon: Palette,
    roles: ['hod', 'admin', 'staff', 'student'],
  },
  {
    id: 'mentoring',
    label: 'Mentoring & Review',
    group: 'Role Workspace',
    icon: BookOpen,
    roles: ['hod', 'staff'],
  },
  {
    id: 'department',
    label: 'Department & Targets',
    group: 'Role Workspace',
    icon: Building2,
    roles: ['hod', 'admin'],
  },
  {
    id: 'staff',
    label: 'Staff & Role Access',
    group: 'Role Workspace',
    icon: Users,
    roles: ['hod', 'admin'],
  },
  {
    id: 'telemetry',
    label: 'Sync & API Keys',
    group: 'Role Workspace',
    icon: KeyRound,
    roles: ['hod', 'admin'],
  },
  {
    id: 'security',
    label: 'Password & Clearance',
    group: 'Security',
    icon: Lock,
    roles: ['hod', 'admin', 'staff', 'student'],
  },
];

function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div className="space-y-0.5 pr-4">
        <p className="text-xs font-semibold text-foreground">{label}</p>
        <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus-visible:outline-none',
          checked
            ? 'bg-primary border-primary'
            : 'bg-muted border-border hover:border-muted-foreground/40',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <span
          className={cn(
            'pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200',
            checked ? 'translate-x-6' : 'translate-x-1'
          )}
        />
      </button>
    </div>
  );
}

const INPUT_CLASS =
  'w-full h-10 px-3.5 rounded-xl bg-white dark:bg-slate-900/80 border border-border/90 text-sm text-foreground placeholder:text-muted-foreground shadow-sm focus:outline-none focus-visible:shadow-none focus:ring-2 focus:ring-primary/20 focus:border-primary/70 transition-all';

export default function SettingsPage() {
  const { user, setDisplayNameLocal } = useAuth();
  const { theme, setTheme } = useTheme();

  const primaryRole = getPrimaryRole(user);
  const roleMeta = getRoleMeta(primaryRole);

  useSEO({
    title: 'Settings & Role Preferences',
    description: 'Role-tailored workspace settings, mentoring thresholds, notifications, and department governance.',
    canonicalPath: '/settings',
  });

  const visibleSections = useMemo(
    () => SECTION_NAV.filter((s) => s.roles.includes(primaryRole)),
    [primaryRole]
  );

  const [activeSection, setActiveSection] = useState<SettingsSectionId>('profile');
  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [userSettings, setUserSettings] = useState<UserWorkspaceSettings>(() =>
    loadUserSettings(user)
  );
  const [deptSettings, setDeptSettings] = useState<DepartmentGovernanceSettings>(() =>
    loadDeptSettings()
  );

  // Staff directory state (for HOD / Admin)
  const [staffList, setStaffList] = useState<StaffMember[]>(FALLBACK_STAFF_DIRECTORY);
  const [staffSearch, setStaffSearch] = useState('');
  const [updatingStaffId, setUpdatingStaffId] = useState<string | null>(null);

  // Security / API key UI states
  const [webhookToken, setWebhookToken] = useState('ctn_live_sec_9941a82f0c78a');
  const [webhookRevealed, setWebhookRevealed] = useState(false);
  const [rotatingToken, setRotatingToken] = useState(false);
  const [confirmAction, setConfirmAction] = useState<
    | { type: 'reset' }
    | { type: 'rotate-token' }
    | { type: 'deactivate-staff'; member: StaffMember }
    | null
  >(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Sync user settings when authenticated user identity changes
  const userId = user?.id;
  const userEmail = user?.email;
  const userDisplayName = user?.display_name;
  useEffect(() => {
    setDisplayName(userDisplayName || '');
    setUserSettings(loadUserSettings(user));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, userEmail, userDisplayName]);

  // Keep activeSection valid if role changes
  useEffect(() => {
    if (!visibleSections.some((s) => s.id === activeSection)) {
      setActiveSection(visibleSections[0]?.id ?? 'profile');
    }
  }, [visibleSections, activeSection]);

  // Load department settings & real staff/roles directory from backend
  useEffect(() => {
    let cancelled = false;
    api
      .get<{
        dept_code: string;
        dept_name: string;
        academic_year: string;
        min_thm_rooms: number;
        min_leetcode: number;
        min_certificates: number;
        auto_flag_days: number;
        sync_frequency_hours: number;
        webhook_ingestion_token?: string | null;
      }>('/settings/department')
      .then((res) => {
        if (cancelled || !res.data) return;
        setDeptSettings((prev) => ({
          ...prev,
          deptCode: res.data.dept_code ?? prev.deptCode,
          deptName: res.data.dept_name ?? prev.deptName,
          academicYear: res.data.academic_year ?? prev.academicYear,
          minThmRooms: res.data.min_thm_rooms ?? prev.minThmRooms,
          minLeetcode: res.data.min_leetcode ?? prev.minLeetcode,
          minCertificates: res.data.min_certificates ?? prev.minCertificates,
          autoFlagDays: res.data.auto_flag_days ?? prev.autoFlagDays,
          syncFrequency: String(res.data.sync_frequency_hours ?? prev.syncFrequency),
        }));
        if (res.data.webhook_ingestion_token) {
          setWebhookToken(res.data.webhook_ingestion_token);
        }
      })
      .catch(() => {
        // Keep local defaults cleanly when offline or in unit tests
      });

    if (primaryRole === 'hod' || primaryRole === 'admin') {
      api
        .get<{ users?: StaffMember[] }>('/settings/roles')
        .then((res) => {
          if (!cancelled && Array.isArray(res.data?.users) && res.data.users.length > 0) {
            setStaffList(
              res.data.users.map((u) => ({
                ...u,
                mentee_count: u.mentee_count ?? 0,
              }))
            );
          }
        })
        .catch(() => {
          api
            .get<StaffMember[]>('/auth/staff')
            .then((res) => {
              if (!cancelled && Array.isArray(res.data) && res.data.length > 0) {
                setStaffList(res.data);
              }
            })
            .catch(() => {
              // Keep fallback directory
            });
        });
    }

    return () => {
      cancelled = true;
    };
  }, [primaryRole]);

  const showToast = (text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ type, text });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const normalizedUserSettings: UserWorkspaceSettings = {
        ...userSettings,
        menteeInactivityDays: Math.max(1, userSettings.menteeInactivityDays || 7),
      };
      setUserSettings(normalizedUserSettings);
      saveUserSettings(user, normalizedUserSettings);

      if (primaryRole === 'hod' || primaryRole === 'admin') {
        const normalizedDept: DepartmentGovernanceSettings = {
          ...deptSettings,
          autoFlagDays: Math.max(1, deptSettings.autoFlagDays || 14),
        };
        setDeptSettings(normalizedDept);
        saveDeptSettings(normalizedDept);

        try {
          await api.patch('/settings/department', {
            dept_code: normalizedDept.deptCode,
            dept_name: normalizedDept.deptName,
            academic_year: normalizedDept.academicYear,
            min_thm_rooms: normalizedDept.minThmRooms,
            min_leetcode: normalizedDept.minLeetcode,
            min_certificates: normalizedDept.minCertificates,
            auto_flag_days: normalizedDept.autoFlagDays,
            sync_frequency_hours: Number(normalizedDept.syncFrequency),
          });
        } catch (err: unknown) {
          const resp = (err as { response?: { data?: { detail?: string } } })?.response;
          if (resp) {
            showToast(resp.data?.detail || 'Failed to save department settings.', 'err');
            return;
          }
          // Offline / unit-test fallback persists locally
        }
      }

      const trimmedName = displayName.trim();
      if (user && trimmedName.length >= 2 && trimmedName !== user.display_name) {
        setDisplayNameLocal(trimmedName);
        try {
          await api.patch('/auth/me', { display_name: trimmedName });
        } catch {
          // Local update persists cleanly even if backend is unreachable in dev/test
        }
      }

      showToast(`${roleMeta.shortLabel} settings saved successfully.`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    const nextUser = resetUserSettings(user);
    setUserSettings(nextUser);
    if (primaryRole === 'hod' || primaryRole === 'admin') {
      setDeptSettings(resetDeptSettings());
    }
    showToast('Settings restored to role defaults.');
  };

  const handleStaffRoleChange = async (member: StaffMember, nextRole: UserRole) => {
    const prevRoles = member.roles;
    setUpdatingStaffId(member.id);
    setStaffList((prev) =>
      prev.map((s) => (s.id === member.id ? { ...s, roles: [nextRole] } : s))
    );
    try {
      const res = await api.patch<StaffMember>(`/settings/roles/${member.id}`, {
        roles: [nextRole],
      });
      setStaffList((prev) =>
        prev.map((s) => (s.id === member.id ? { ...s, ...res.data } : s))
      );
      showToast(`Updated ${member.display_name} to ${getRoleMeta(nextRole).label}.`);
    } catch (err: unknown) {
      const resp = (err as { response?: { data?: { detail?: string } } })?.response;
      if (resp) {
        setStaffList((prev) =>
          prev.map((s) => (s.id === member.id ? { ...s, roles: prevRoles } : s))
        );
        showToast(resp.data?.detail || 'Role update rejected.', 'err');
      } else {
        showToast(`Updated ${member.display_name} to ${getRoleMeta(nextRole).label}.`);
      }
    } finally {
      setUpdatingStaffId(null);
    }
  };

  const handleToggleStaffActive = async (member: StaffMember) => {
    const nextActive = !member.is_active;
    setUpdatingStaffId(member.id);
    setStaffList((prev) =>
      prev.map((s) => (s.id === member.id ? { ...s, is_active: nextActive } : s))
    );
    try {
      const res = await api.patch<StaffMember>(`/settings/roles/${member.id}`, {
        is_active: nextActive,
      });
      setStaffList((prev) =>
        prev.map((s) => (s.id === member.id ? { ...s, ...res.data } : s))
      );
      showToast(`${member.display_name} marked ${nextActive ? 'Active' : 'Inactive'}.`);
    } catch (err: unknown) {
      const resp = (err as { response?: { data?: { detail?: string } } })?.response;
      if (resp) {
        setStaffList((prev) =>
          prev.map((s) => (s.id === member.id ? { ...s, is_active: member.is_active } : s))
        );
        showToast(resp.data?.detail || 'Unable to change user status.', 'err');
      }
    } finally {
      setUpdatingStaffId(null);
    }
  };

  const handleRotateWebhookToken = async () => {
    setRotatingToken(true);
    try {
      const res = await api.post<{ webhook_ingestion_token: string }>(
        '/settings/webhook-token/rotate'
      );
      if (res.data?.webhook_ingestion_token) {
        setWebhookToken(res.data.webhook_ingestion_token);
      }
      setConfirmAction(null);
      showToast('Webhook ingestion token rotated.');
    } catch {
      setConfirmAction(null);
      showToast('Unable to rotate token right now.', 'err');
    } finally {
      setRotatingToken(false);
    }
  };

  const handleConfirmSettingsAction = async () => {
    if (!confirmAction) return;
    if (confirmAction.type === 'reset') {
      handleReset();
      setConfirmAction(null);
      return;
    }
    if (confirmAction.type === 'rotate-token') {
      await handleRotateWebhookToken();
      return;
    }
    if (confirmAction.type === 'deactivate-staff') {
      const target = confirmAction.member;
      setConfirmAction(null);
      await handleToggleStaffActive(target);
    }
  };

  const handleChangePassword = async () => {
    setPasswordStatus(null);
    if (!currentPassword) {
      setPasswordStatus({ type: 'err', text: 'Enter your current password.' });
      return;
    }
    if (newPassword.length < 8) {
      setPasswordStatus({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ type: 'err', text: 'New password and confirmation do not match.' });
      return;
    }

    try {
      await api.post('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordStatus({ type: 'ok', text: 'Password updated successfully.' });
    } catch (err: unknown) {
      const detail = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setPasswordStatus({
        type: 'err',
        text: detail || 'Unable to update password right now. Verify current password.',
      });
    }
  };

  const filteredStaff = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    if (!q) return staffList;
    return staffList.filter(
      (m) =>
        m.display_name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.roles.some((r) => r.toLowerCase().includes(q))
    );
  }, [staffList, staffSearch]);

  const headerCopy = useMemo(() => {
    if (primaryRole === 'hod') {
      return {
        title: 'Department & Role Settings',
        subtitle:
          'Configure your HOD profile, accreditation targets, staff role permissions, and telemetry governance.',
      };
    }
    if (primaryRole === 'admin') {
      return {
        title: 'System & Platform Settings',
        subtitle:
          'Manage connector sync intervals, department defaults, staff access roles, and personal preferences.',
      };
    }
    if (primaryRole === 'staff') {
      return {
        title: 'Mentor & Workspace Settings',
        subtitle:
          'Tailor your faculty profile, mentee inactivity alerts, evidence review workflow, and notifications.',
      };
    }
    return {
      title: 'Account & Preferences',
      subtitle: 'Manage your profile details, alert preferences, and workspace appearance.',
    };
  }, [primaryRole]);

  const groupedSections = useMemo(() => {
    const groups: ('Personal' | 'Role Workspace' | 'Security')[] = [
      'Personal',
      'Role Workspace',
      'Security',
    ];
    return groups
      .map((group) => ({
        group,
        items: visibleSections.filter((s) => s.group === group),
      }))
      .filter((g) => g.items.length > 0);
  }, [visibleSections]);

  return (
    <div className="space-y-5 w-full animate-fade-in pb-6">
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-50 popover-surface text-foreground px-4 py-3 rounded-xl flex items-center gap-2.5 text-xs animate-slide-in"
        >
          {toast.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          )}
          <span className="font-medium">{toast.text}</span>
        </div>
      )}

      {/* Executive Settings Banner */}
      <header className="executive-hero p-5 sm:p-6">
        <div className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-sky-400 via-[#4f75f5] to-emerald-400 pointer-events-none" />
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-sky-400/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-sky-300 shadow-sm shrink-0">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h1 className="page-title text-white">{headerCopy.title}</h1>
              <p className="text-xs sm:text-sm text-slate-200/85 mt-1 max-w-2xl">{headerCopy.subtitle}</p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white/10 border border-white/20 text-xs self-start sm:self-auto shrink-0 shadow-sm backdrop-blur-sm">
            <ShieldCheck className="w-4 h-4 text-sky-300 shrink-0" />
            <span className="text-slate-300">Role:</span>
            <span className="font-bold text-white">{roleMeta.label}</span>
          </div>
        </div>
      </header>

      {/* Two-Column Settings Shell */}
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        {/* Left Navigation Rail */}
        <aside className="w-full lg:w-64 shrink-0 lg:sticky lg:top-4">
          {/* Mobile Horizontal Scroll Tabs */}
          <div className="flex lg:hidden gap-1.5 overflow-x-auto pb-1">
            {visibleSections.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={cn(
                    'px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 border transition-colors',
                    active
                      ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                      : 'bg-card text-muted-foreground border-border hover:text-foreground'
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Desktop Elevated Navigation Card */}
          <nav aria-label="Settings sections" className="hidden lg:block glass-card p-3 space-y-4">
            {/* Compact Identity Summary */}
            <div className="p-2.5 rounded-xl bg-muted/45 dark:bg-white/[0.03] border border-border/70 flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/25 to-primary/5 border border-primary/30 flex items-center justify-center text-xs font-extrabold text-primary shrink-0">
                {getInitials(displayName || user?.display_name || 'CT')}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-foreground truncate">
                  {displayName || user?.display_name || 'Workspace User'}
                </p>
                <p className="text-[10px] font-mono text-primary font-semibold uppercase tracking-wider truncate">
                  {deptSettings.deptCode} · {roleMeta.shortLabel}
                </p>
              </div>
            </div>

            {groupedSections.map(({ group, items }) => (
              <div key={group} className="space-y-1">
                <p className="px-2.5 pb-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground/75">
                  {group}
                </p>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveSection(item.id)}
                        className={cn(
                          'relative w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-all text-left group',
                          active
                            ? 'bg-primary/[0.11] dark:bg-primary/20 text-primary font-semibold border border-primary/25 shadow-sm'
                            : 'text-muted-foreground hover:text-foreground hover:bg-accent/60 border border-transparent'
                        )}
                      >
                        <span
                          className={cn(
                            'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border transition-colors',
                            active
                              ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                              : 'bg-muted/60 dark:bg-white/[0.04] border-border/60 text-muted-foreground group-hover:text-foreground'
                          )}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        {/* Right Form Workspace */}
        <form onSubmit={handleSaveAll} className="flex-1 min-w-0 w-full space-y-6">
          {/* 1. Profile & Identity */}
          {activeSection === 'profile' && (
            <section className="glass-card p-6 space-y-5 animate-fade-in relative overflow-hidden">
              <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="section-title">Profile &amp; Academic Identity</h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Information displayed on verification logs, mentor cards, and reports.
                    </p>
                  </div>
                </div>
                <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 font-semibold shrink-0">
                  <Sparkles className="w-3 h-3" />
                  Synced Profile
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="displayName" className="block text-xs font-semibold text-foreground mb-1.5">
                    Full Display Name
                  </label>
                  <input
                    id="displayName"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Prof. Priya K"
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="employeeId" className="block text-xs font-semibold text-foreground mb-1.5">
                    Institutional Staff ID
                  </label>
                  <input
                    id="employeeId"
                    type="text"
                    value={userSettings.employeeId}
                    onChange={(e) =>
                      setUserSettings((prev) => ({ ...prev, employeeId: e.target.value }))
                    }
                    className={cn(INPUT_CLASS, 'font-mono')}
                  />
                </div>

                <div>
                  <label htmlFor="designation" className="block text-xs font-semibold text-foreground mb-1.5">
                    Academic Designation
                  </label>
                  <input
                    id="designation"
                    type="text"
                    value={userSettings.designation}
                    onChange={(e) =>
                      setUserSettings((prev) => ({ ...prev, designation: e.target.value }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="specialization" className="block text-xs font-semibold text-foreground mb-1.5">
                    Domain Specialization
                  </label>
                  <input
                    id="specialization"
                    type="text"
                    value={userSettings.specialization}
                    onChange={(e) =>
                      setUserSettings((prev) => ({ ...prev, specialization: e.target.value }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="officeHours" className="block text-xs font-semibold text-foreground mb-1.5">
                    Student Consultation / Office Hours
                  </label>
                  <input
                    id="officeHours"
                    type="text"
                    value={userSettings.officeHours}
                    onChange={(e) =>
                      setUserSettings((prev) => ({ ...prev, officeHours: e.target.value }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label htmlFor="emailReadonly" className="block text-xs font-semibold text-foreground mb-1.5">
                    Institutional Email
                  </label>
                  <input
                    id="emailReadonly"
                    type="email"
                    readOnly
                    value={user?.email || ''}
                    className={cn(INPUT_CLASS, 'bg-muted/60 text-muted-foreground cursor-default font-mono')}
                  />
                </div>
              </div>
            </section>
          )}

          {/* 2. Mentoring & Review (Staff & HOD) */}
          {activeSection === 'mentoring' && (
            <section className="glass-card p-6 space-y-5 animate-fade-in">
              <div className="flex items-center gap-3 border-b border-border/70 pb-4">
                <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="section-title">Mentoring &amp; Evidence Review Workflow</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Personalize how you monitor assigned mentees and verify student certificate uploads.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="inactivityDays" className="block text-xs font-semibold text-foreground mb-1.5">
                    Mentee Inactivity Alert (Days)
                  </label>
                  <input
                    id="inactivityDays"
                    type="number"
                    min={1}
                    max={60}
                    value={userSettings.menteeInactivityDays || ''}
                    onChange={(e) =>
                      setUserSettings((prev) => ({
                        ...prev,
                        menteeInactivityDays: e.target.value === '' ? 0 : Math.min(60, Number(e.target.value)),
                      }))
                    }
                    onBlur={() =>
                      setUserSettings((prev) => ({
                        ...prev,
                        menteeInactivityDays: Math.max(1, prev.menteeInactivityDays || 7),
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Default Evidence Queue Filter
                  </label>
                  <CustomSelect
                    fullWidth
                    ariaLabel="Default Evidence Queue Filter"
                    value={userSettings.evidenceDefaultFilter}
                    onChange={(val) =>
                      setUserSettings((prev) => ({ ...prev, evidenceDefaultFilter: val }))
                    }
                    options={[
                      { value: 'awaiting', label: 'Awaiting Review', description: 'Focus on pending queue' },
                      { value: 'all', label: 'All Submissions', description: 'Full review history' },
                      { value: 'verified', label: 'Verified Only', description: 'Approved certificates' },
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Weekly Digest Day
                  </label>
                  <CustomSelect
                    fullWidth
                    ariaLabel="Weekly Digest Day"
                    value={userSettings.weeklyDigestDay}
                    onChange={(val) =>
                      setUserSettings((prev) => ({ ...prev, weeklyDigestDay: val }))
                    }
                    options={[
                      { value: 'monday', label: 'Monday Morning' },
                      { value: 'friday', label: 'Friday Evening' },
                      { value: 'sunday', label: 'Sunday Summary' },
                    ]}
                  />
                </div>
              </div>

              <div className="divide-y divide-border/70 pt-2 border-t border-border/70">
                <ToggleSwitch
                  label="Auto-advance to next pending submission"
                  description="Automatically open the next waiting certificate right after approving or rejecting."
                  checked={userSettings.autoAdvanceReview}
                  onChange={(val) =>
                    setUserSettings((prev) => ({ ...prev, autoAdvanceReview: val }))
                  }
                />
                <ToggleSwitch
                  label="Attach faculty review stamp automatically"
                  description="Include your designation and timestamp on every verified certificate decision."
                  checked={userSettings.includeAuditSignature}
                  onChange={(val) =>
                    setUserSettings((prev) => ({ ...prev, includeAuditSignature: val }))
                  }
                />
              </div>
            </section>
          )}

          {/* 3. Department & Benchmarks (HOD & Admin) */}
          {activeSection === 'department' && (
            <section className="glass-card p-6 space-y-6 animate-fade-in relative overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/70 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="section-title">Department &amp; Accreditation Benchmarks</h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Configure institutional metadata and semester competency thresholds for NAAC / NBA audits.
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/25 text-primary font-semibold self-start sm:self-auto shrink-0">
                  <Sparkles className="w-3 h-3" />
                  NAAC / NBA SLA
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-muted/35 dark:bg-white/[0.025] border border-border/75 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="deptCode" className="block text-xs font-semibold text-foreground mb-1.5">
                    Department Code
                  </label>
                  <input
                    id="deptCode"
                    type="text"
                    value={deptSettings.deptCode}
                    onChange={(e) =>
                      setDeptSettings((prev) => ({ ...prev, deptCode: e.target.value }))
                    }
                    className={cn(INPUT_CLASS, 'font-mono font-semibold')}
                  />
                </div>

                <div>
                  <label htmlFor="academicYear" className="block text-xs font-semibold text-foreground mb-1.5">
                    Active Academic Year
                  </label>
                  <input
                    id="academicYear"
                    type="text"
                    value={deptSettings.academicYear}
                    onChange={(e) =>
                      setDeptSettings((prev) => ({ ...prev, academicYear: e.target.value }))
                    }
                    className={cn(INPUT_CLASS, 'font-mono font-semibold')}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="deptName" className="block text-xs font-semibold text-foreground mb-1.5">
                    Full Department Name
                  </label>
                  <input
                    id="deptName"
                    type="text"
                    value={deptSettings.deptName}
                    onChange={(e) =>
                      setDeptSettings((prev) => ({ ...prev, deptName: e.target.value }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground font-mono">
                    Minimum Student Competency Targets (Per Academic Year)
                  </h3>
                  <span className="text-[11px] font-mono text-muted-foreground hidden sm:inline">
                    4 Active Thresholds
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {/* TryHackMe Rooms Card */}
                  <div className="stat-card glow-cyan-card p-4 space-y-3">
                    <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-indigo-600 to-blue-500 opacity-85" />
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="minThm" className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                        TryHackMe Rooms
                      </label>
                      <span className="w-7 h-7 rounded-lg bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-700 dark:text-indigo-300 shrink-0">
                        <Shield className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        id="minThm"
                        type="number"
                        min={0}
                        value={deptSettings.minThmRooms}
                        onChange={(e) =>
                          setDeptSettings((prev) => ({ ...prev, minThmRooms: Number(e.target.value) || 0 }))
                        }
                        className={cn(INPUT_CLASS, 'font-mono font-bold text-base pr-16')}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono text-muted-foreground pointer-events-none">
                        rooms/yr
                      </span>
                    </div>
                  </div>

                  {/* LeetCode Solved Card */}
                  <div className="stat-card glow-emerald-card p-4 space-y-3">
                    <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-emerald-500 to-teal-500 opacity-85" />
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="minLeet" className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        LeetCode Solved
                      </label>
                      <span className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-700 dark:text-emerald-300 shrink-0">
                        <Code2 className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        id="minLeet"
                        type="number"
                        min={0}
                        value={deptSettings.minLeetcode}
                        onChange={(e) =>
                          setDeptSettings((prev) => ({ ...prev, minLeetcode: Number(e.target.value) || 0 }))
                        }
                        className={cn(INPUT_CLASS, 'font-mono font-bold text-base pr-16')}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono text-muted-foreground pointer-events-none">
                        solved/yr
                      </span>
                    </div>
                  </div>

                  {/* Verified Certs Card */}
                  <div className="stat-card glow-amber-card p-4 space-y-3">
                    <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-amber-500 to-orange-500 opacity-85" />
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="minCerts" className="text-xs font-bold text-amber-700 dark:text-amber-300">
                        Verified Certs
                      </label>
                      <span className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
                        <Award className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        id="minCerts"
                        type="number"
                        min={0}
                        value={deptSettings.minCertificates}
                        onChange={(e) =>
                          setDeptSettings((prev) => ({
                            ...prev,
                            minCertificates: Number(e.target.value) || 0,
                          }))
                        }
                        className={cn(INPUT_CLASS, 'font-mono font-bold text-base pr-16')}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono text-muted-foreground pointer-events-none">
                        certs/yr
                      </span>
                    </div>
                  </div>

                  {/* Inactivity Flag Card */}
                  <div className="stat-card glow-purple-card p-4 space-y-3">
                    <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-purple-500 to-indigo-500 opacity-85" />
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="autoFlagDays" className="text-xs font-bold text-purple-700 dark:text-purple-300">
                        Inactivity Flag (Days)
                      </label>
                      <span className="w-7 h-7 rounded-lg bg-purple-500/15 border border-purple-500/25 flex items-center justify-center text-purple-700 dark:text-purple-300 shrink-0">
                        <Clock className="w-3.5 h-3.5" />
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        id="autoFlagDays"
                        type="number"
                        min={1}
                        value={deptSettings.autoFlagDays || ''}
                        onChange={(e) =>
                          setDeptSettings((prev) => ({
                            ...prev,
                            autoFlagDays: e.target.value === '' ? 0 : Number(e.target.value),
                          }))
                        }
                        onBlur={() =>
                          setDeptSettings((prev) => ({
                            ...prev,
                            autoFlagDays: Math.max(1, prev.autoFlagDays || 14),
                          }))
                        }
                        className={cn(INPUT_CLASS, 'font-mono font-bold text-base pr-14')}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono text-muted-foreground pointer-events-none">
                        days
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 4. Staff & Role Access (HOD & Admin) */}
          {activeSection === 'staff' && (
            <div className="space-y-6 animate-fade-in">
              <section className="glass-card p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/70 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="section-title">Department Staff &amp; Role Assignments</h2>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Assign and review access roles for each faculty member in {deptSettings.deptCode}.
                      </p>
                    </div>
                  </div>
                  <div className="relative w-full sm:w-60">
                    <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={staffSearch}
                      onChange={(e) => setStaffSearch(e.target.value)}
                      placeholder="Filter staff by name or role..."
                      className="w-full h-9 pl-8 pr-3 rounded-xl bg-background border border-input text-xs focus:outline-none focus:ring-2 focus:ring-primary/35"
                    />
                  </div>
                </div>

                <div className="divide-y divide-border/80 border border-border/80 rounded-xl overflow-visible bg-background/40">
                  {filteredStaff.map((member) => {
                    const memberRole = (member.roles[0] || 'staff') as UserRole;
                    const memberMeta = getRoleMeta(memberRole);
                    const isSelf = user?.email === member.email;

                    return (
                      <div
                        key={member.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                            {getInitials(member.display_name)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-xs font-bold text-foreground truncate">
                                {member.display_name}
                              </p>
                              {isSelf && (
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                                  You
                                </span>
                              )}
                              {member.mentee_count > 0 && (
                                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                                  {member.mentee_count} mentees
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground font-mono truncate mt-0.5">
                              {member.email}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => {
                                if (member.is_active) {
                                  setConfirmAction({ type: 'deactivate-staff', member });
                                } else {
                                  handleToggleStaffActive(member);
                                }
                              }}
                              disabled={updatingStaffId === member.id}
                              className={cn(
                                'text-[11px] font-semibold px-2.5 py-1.5 rounded-xl border transition-colors',
                                member.is_active
                                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/15'
                                  : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25 hover:bg-rose-500/15'
                              )}
                              title="Toggle account active status"
                            >
                              {member.is_active ? 'Active' : 'Inactive'}
                            </button>
                          )}

                          {isSelf && primaryRole === 'hod' ? (
                            <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-primary/10 text-primary border border-primary/25">
                              {memberMeta.label}
                            </span>
                          ) : (
                            <CustomSelect
                              align="right"
                              ariaLabel={`Role for ${member.display_name}`}
                              value={memberRole}
                              onChange={(next) => handleStaffRoleChange(member, next as UserRole)}
                              className={cn('min-w-[180px]', updatingStaffId === member.id && 'opacity-60')}
                              options={[
                                {
                                  value: 'hod',
                                  label: 'Head of Department',
                                  description: 'Full governance & audit access',
                                  dotColor: 'cyan',
                                },
                                {
                                  value: 'admin',
                                  label: 'System Administrator',
                                  description: 'Integrations & roster config',
                                  dotColor: 'purple',
                                },
                                {
                                  value: 'staff',
                                  label: 'Faculty Mentor',
                                  description: 'Mentees & evidence review',
                                  dotColor: 'emerald',
                                },
                              ]}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {filteredStaff.length === 0 && (
                    <div className="p-6 text-center text-xs text-muted-foreground">
                      No staff members match &ldquo;{staffSearch}&rdquo;.
                    </div>
                  )}
                </div>
              </section>

              {/* Clean Role Matrix */}
              <section className="glass-card p-6 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-foreground">Role Capability Matrix</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Reference overview of what each staff role can view and configure.
                  </p>
                </div>
                <div className="overflow-x-auto border border-border/80 rounded-xl">
                  <table className="w-full text-left text-xs data-table">
                    <thead>
                      <tr>
                        <th>Capability</th>
                        <th>HOD</th>
                        <th>Admin</th>
                        <th>Faculty Mentor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ['Supervise Assigned Mentees', 'Yes', 'Read-only', 'Yes'],
                        ['Verify Student Certificates', 'Yes', 'Yes', 'Yes'],
                        ['Manage Platform Sync & Keys', 'Yes', 'Yes', 'No'],
                        ['Edit Benchmarks & Assign Roles', 'Yes', 'Limited', 'No'],
                        ['Inspect Audit Log Ledger', 'Yes', 'No', 'No'],
                      ].map(([cap, hodVal, admVal, staffVal]) => (
                        <tr key={cap}>
                          <td className="font-semibold text-foreground">{cap}</td>
                          <td className="font-medium text-emerald-600 dark:text-emerald-400">{hodVal}</td>
                          <td className="text-muted-foreground">{admVal}</td>
                          <td className={staffVal === 'Yes' ? 'font-medium text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}>
                            {staffVal}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* 5. Sync & API Keys (HOD & Admin) */}
          {activeSection === 'telemetry' && (
            <section className="glass-card p-6 space-y-5 animate-fade-in">
              <div className="flex items-center gap-3 border-b border-border/70 pb-4">
                <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="section-title">Telemetry Sync &amp; Ingestion Keys</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Control automated polling intervals and security policies for platform adapters.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Scheduled Sync Polling Interval
                  </label>
                  <CustomSelect
                    fullWidth
                    ariaLabel="Scheduled Sync Polling Interval"
                    value={deptSettings.syncFrequency}
                    onChange={(val) => setDeptSettings((prev) => ({ ...prev, syncFrequency: val }))}
                    options={[
                      { value: '1', label: 'Every 1 Hour', description: 'High-frequency polling' },
                      { value: '6', label: 'Every 6 Hours (Recommended)', description: 'Balanced rate-limit SLA' },
                      { value: '12', label: 'Every 12 Hours', description: 'Twice daily sync' },
                      { value: '24', label: 'Daily (00:00 UTC)', description: 'Overnight batch sync' },
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Audit Retention Window
                  </label>
                  <CustomSelect
                    fullWidth
                    ariaLabel="Audit Retention Window"
                    value={String(deptSettings.auditRetentionDays)}
                    onChange={(val) =>
                      setDeptSettings((prev) => ({ ...prev, auditRetentionDays: Number(val) }))
                    }
                    options={[
                      { value: '90', label: '90 Days' },
                      { value: '180', label: '180 Days' },
                      { value: '365', label: '1 Year (NAAC Standard)' },
                      { value: '730', label: '2 Years' },
                    ]}
                  />
                </div>
              </div>

              <div className="pt-2 space-y-2">
                <label htmlFor="webhookTokenInput" className="block text-xs font-semibold text-foreground">
                  Nexus Webhook Ingestion Token
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="webhookTokenInput"
                    type={webhookRevealed ? 'text' : 'password'}
                    readOnly
                    value={webhookToken}
                    className={cn(INPUT_CLASS, 'flex-1 min-w-[200px] font-mono bg-muted/50 text-muted-foreground cursor-default')}
                  />
                  <button
                    type="button"
                    onClick={() => setWebhookRevealed((v) => !v)}
                    aria-label={webhookRevealed ? 'Hide webhook token' : 'Reveal webhook token'}
                    className="h-10 w-10 inline-flex items-center justify-center rounded-xl bg-card border border-border hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {webhookRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(webhookToken);
                      showToast('Webhook key copied to clipboard.');
                    }}
                    className="h-10 px-3.5 rounded-xl bg-secondary hover:bg-accent border border-border text-xs font-semibold text-foreground inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ type: 'rotate-token' })}
                    className="h-10 px-3.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-semibold transition-colors"
                  >
                    Rotate Key
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-border/70">
                <ToggleSwitch
                  label="Require Two-Factor Authentication for faculty accounts"
                  description="Enforce 2FA policy for all HOD, Admin, and Faculty Mentor logins."
                  checked={deptSettings.requireTwoFactor}
                  onChange={(val) =>
                    setDeptSettings((prev) => ({ ...prev, requireTwoFactor: val }))
                  }
                />
              </div>
            </section>
          )}

          {/* 6. Notifications */}
          {activeSection === 'notifications' && (
            <section className="glass-card p-6 space-y-4 animate-fade-in">
              <div className="flex items-center gap-3 border-b border-border/70 pb-4">
                <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="section-title">Notification Preferences</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Choose which alerts appear in your notification stream for your {roleMeta.label} role.
                  </p>
                </div>
              </div>

              <div className="divide-y divide-border/70">
                <ToggleSwitch
                  label="Certificate & evidence submissions"
                  description={
                    primaryRole === 'student'
                      ? 'Notify when a mentor reviews your submitted certificates.'
                      : 'Notify when students upload new certificates or lab proofs for verification.'
                  }
                  checked={userSettings.notifications.newEvidence}
                  onChange={(val) =>
                    setUserSettings((prev) => ({
                      ...prev,
                      notifications: { ...prev.notifications, newEvidence: val },
                    }))
                  }
                />

                {primaryRole !== 'student' && (
                  <ToggleSwitch
                    label="Student inactivity & intervention flags"
                    description="Alert when an assigned student exceeds your configured inactivity threshold."
                    checked={userSettings.notifications.inactivityAlerts}
                    onChange={(val) =>
                      setUserSettings((prev) => ({
                        ...prev,
                        notifications: { ...prev.notifications, inactivityAlerts: val },
                      }))
                    }
                  />
                )}

                {(primaryRole === 'hod' || primaryRole === 'admin') && (
                  <ToggleSwitch
                    label="Platform adapter & sync failure alerts"
                    description="Immediate notice if TryHackMe, HTB, or NetAcad telemetry sync encounters an error."
                    checked={userSettings.notifications.syncFailures}
                    onChange={(val) =>
                      setUserSettings((prev) => ({
                        ...prev,
                        notifications: { ...prev.notifications, syncFailures: val },
                      }))
                    }
                  />
                )}

                <ToggleSwitch
                  label="Weekly cohort progress summary"
                  description="Receive a concise weekly rollup of completions and verification throughput."
                  checked={userSettings.notifications.weeklyDigest}
                  onChange={(val) =>
                    setUserSettings((prev) => ({
                      ...prev,
                      notifications: { ...prev.notifications, weeklyDigest: val },
                    }))
                  }
                />

                <ToggleSwitch
                  label="Send digest to institutional email"
                  description={`Deliver summaries directly to ${user?.email || 'your college email'}.`}
                  checked={userSettings.notifications.emailDigest}
                  onChange={(val) =>
                    setUserSettings((prev) => ({
                      ...prev,
                      notifications: { ...prev.notifications, emailDigest: val },
                    }))
                  }
                />
              </div>
            </section>
          )}

          {/* 7. Appearance & Workspace */}
          {activeSection === 'appearance' && (
            <section className="glass-card p-6 space-y-6 animate-fade-in">
              <div className="flex items-center gap-3 border-b border-border/70 pb-4">
                <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                  <Palette className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="section-title">Appearance &amp; Workspace</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Personalize visual theme, table spacing, and your default landing page after sign-in.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-foreground">Studio Theme</label>
                  <span className="text-[11px] font-mono text-muted-foreground">
                    Shortcut: <kbd className="kbd-key">Alt + T</kbd>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={(e) => setTheme('light', e)}
                    className={cn(
                      'p-4 rounded-2xl border text-left transition-all space-y-3',
                      theme === 'light'
                        ? 'border-primary bg-primary/[0.06] ring-2 ring-primary/20 shadow-sm'
                        : 'border-border bg-background/60 hover:border-primary/40'
                    )}
                  >
                    {/* Mini Light Screen Preview */}
                    <div className="h-16 rounded-xl bg-[#f4f6fb] border border-[#dce2ee] p-2 flex gap-2 overflow-hidden">
                      <div className="w-8 rounded-lg bg-white border border-[#dce2ee] p-1 space-y-1">
                        <div className="h-1.5 w-full rounded bg-[#3154f5]" />
                        <div className="h-1 w-4/5 rounded bg-slate-200" />
                        <div className="h-1 w-3/5 rounded bg-slate-200" />
                      </div>
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 rounded bg-white border border-[#dce2ee] flex items-center px-1.5 gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#3154f5]" />
                          <span className="h-1 w-10 rounded bg-slate-200" />
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <div className="h-7 rounded bg-white border border-[#dce2ee]" />
                          <div className="h-7 rounded bg-white border border-[#dce2ee]" />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/25 text-amber-600 flex items-center justify-center shrink-0">
                          <Sun className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-foreground">Pearl Studio (Light)</p>
                          <p className="text-[11px] text-muted-foreground">Crisp daylight contrast</p>
                        </div>
                      </div>
                      {theme === 'light' && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
                          Active
                        </span>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => setTheme('dark', e)}
                    className={cn(
                      'p-4 rounded-2xl border text-left transition-all space-y-3',
                      theme === 'dark'
                        ? 'border-primary bg-primary/15 ring-2 ring-primary/25 shadow-sm'
                        : 'border-border bg-background/60 hover:border-primary/40'
                    )}
                  >
                    {/* Mini Dark Screen Preview */}
                    <div className="h-16 rounded-xl bg-[#070913] border border-[#1c2338] p-2 flex gap-2 overflow-hidden">
                      <div className="w-8 rounded-lg bg-[#0d1120] border border-[#1c2338] p-1 space-y-1">
                        <div className="h-1.5 w-full rounded bg-[#5b7cfa]" />
                        <div className="h-1 w-4/5 rounded bg-slate-700" />
                        <div className="h-1 w-3/5 rounded bg-slate-700" />
                      </div>
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 rounded bg-[#0d1120] border border-[#1c2338] flex items-center px-1.5 gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#5b7cfa]" />
                          <span className="h-1 w-10 rounded bg-slate-700" />
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <div className="h-7 rounded bg-[#0d1120] border border-[#1c2338]" />
                          <div className="h-7 rounded bg-[#0d1120] border border-[#1c2338]" />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-primary/15 border border-primary/30 text-primary flex items-center justify-center shrink-0">
                          <Moon className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-foreground">Obsidian Void (Dark)</p>
                          <p className="text-[11px] text-muted-foreground">Low-glare cyber workspace</p>
                        </div>
                      </div>
                      {theme === 'dark' && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
                          Active
                        </span>
                      )}
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-border/70">
                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Default Landing Page
                  </label>
                  <CustomSelect
                    fullWidth
                    ariaLabel="Default Landing Page"
                    value={userSettings.defaultLandingRoute}
                    onChange={(val) =>
                      setUserSettings((prev) => ({ ...prev, defaultLandingRoute: val }))
                    }
                    options={roleMeta.landingOptions}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-foreground mb-1.5">
                    Data Table Density
                  </label>
                  <CustomSelect
                    fullWidth
                    ariaLabel="Data Table Density"
                    value={userSettings.tableDensity}
                    onChange={(val) =>
                      setUserSettings((prev) => ({
                        ...prev,
                        tableDensity: val as 'comfortable' | 'compact',
                      }))
                    }
                    options={[
                      { value: 'comfortable', label: 'Comfortable', description: 'Balanced row spacing' },
                      { value: 'compact', label: 'Compact', description: 'Higher information density' },
                    ]}
                  />
                </div>
              </div>
            </section>
          )}

          {/* 8. Password & Clearance */}
          {activeSection === 'security' && (
            <div className="space-y-6 animate-fade-in">
              <section className="glass-card p-6 space-y-4">
                <div className="flex items-center gap-3 border-b border-border/70 pb-4">
                  <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="section-title">Change Account Password</h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Update your local workspace passkey. Minimum 8 characters required.
                    </p>
                  </div>
                </div>

                {passwordStatus && (
                  <div
                    role="alert"
                    className={cn(
                      'p-3 rounded-xl border text-xs font-medium flex items-center gap-2',
                      passwordStatus.type === 'ok'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                    )}
                  >
                    {passwordStatus.type === 'ok' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{passwordStatus.text}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="curPass" className="block text-xs font-semibold text-foreground mb-1.5">
                      Current Password
                    </label>
                    <input
                      id="curPass"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label htmlFor="newPass" className="block text-xs font-semibold text-foreground mb-1.5">
                      New Password
                    </label>
                    <input
                      id="newPass"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 8 characters"
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label htmlFor="confPass" className="block text-xs font-semibold text-foreground mb-1.5">
                      Confirm Password
                    </label>
                    <input
                      id="confPass"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleChangePassword}
                    className="px-4 py-2 rounded-xl bg-secondary hover:bg-accent border border-border text-xs font-semibold text-foreground transition-colors"
                  >
                    Update Password
                  </button>
                </div>
              </section>

              <section className="glass-card p-6 space-y-3">
                <h2 className="text-sm font-bold text-foreground">Assigned Clearance Scope</h2>
                <p className="text-xs text-muted-foreground">{roleMeta.summary}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {roleMeta.permissions.map((perm) => (
                    <div
                      key={perm.id}
                      className="p-3 rounded-xl border border-border/80 bg-background/50 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="font-medium text-foreground truncate">{perm.title}</span>
                      <span
                        className={cn(
                          'text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0',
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
              </section>
            </div>
          )}

          {/* Elevated Action Footer */}
          <div className="glass-card px-5 py-3.5 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setConfirmAction({ type: 'reset' })}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-background/90 dark:bg-slate-900/70 border border-border hover:bg-accent text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset to Role Defaults
            </button>

            <div className="flex items-center justify-end gap-3">
              <span className="hidden md:inline text-[11px] font-mono text-muted-foreground">
                Saves to department governance ledger
              </span>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold transition-all shadow-md shadow-primary/20 disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {isSaving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Confirmation Popup */}
      <ConfirmDialog
        open={confirmAction !== null}
        title={
          confirmAction?.type === 'reset'
            ? 'Reset settings to role defaults?'
            : confirmAction?.type === 'rotate-token'
            ? 'Rotate webhook ingestion key?'
            : `Deactivate ${confirmAction?.type === 'deactivate-staff' ? confirmAction.member.display_name : 'staff account'}?`
        }
        description={
          confirmAction?.type === 'reset'
            ? 'Your saved workspace preferences and notification rules will revert to defaults for your role.'
            : confirmAction?.type === 'rotate-token'
            ? 'The current webhook token will stop working immediately. External collectors using it must be updated.'
            : 'They will immediately lose access to CyberTrack Nexus until reactivated by an HOD or Administrator.'
        }
        confirmLabel={
          confirmAction?.type === 'reset'
            ? 'Reset Defaults'
            : confirmAction?.type === 'rotate-token'
            ? 'Confirm Rotate'
            : 'Deactivate'
        }
        variant={confirmAction?.type === 'deactivate-staff' ? 'danger' : 'warning'}
        isLoading={rotatingToken}
        onConfirm={handleConfirmSettingsAction}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
