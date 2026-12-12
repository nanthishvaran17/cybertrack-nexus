// Responsive world-class app shell with collapsible sidebar, topbar, command palette, and role-aware nav
import { useState, useEffect, useRef, type ReactNode } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard, Users, Globe, Award, FileCheck, BookOpen,
  BarChart2, Activity, ClipboardList, Settings, Shield,
  LogOut, Menu, X, Bell, ChevronDown, Zap, Search,
  Command, HelpCircle, Keyboard, Book, Sun, Moon,
  CheckCheck, ArrowRight, ShieldCheck, CheckCircle2, Sparkles, PanelLeftClose, PanelLeftOpen
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import api from '@/lib/api';
import type { DepartmentSettings } from '@/types';
import { cn, getInitials } from '@/lib/utils';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { useTheme, dispatchThemeToggle } from '@/hooks/useTheme';
import { getPrimaryRole, getRoleMeta } from '@/lib/roleConfig';

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  roles?: string[];
  group: 'command' | 'verification' | 'governance';
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Overview', href: '/', icon: LayoutDashboard, group: 'command' },
  { label: 'Students', href: '/students', icon: Users, roles: ['hod', 'admin', 'staff'], group: 'command' },
  { label: 'Analytics & Reports', href: '/analytics', icon: BarChart2, roles: ['hod', 'admin', 'staff'], group: 'command' },

  { label: 'Learning Platforms', href: '/platforms', icon: Globe, group: 'verification' },
  { label: 'Certifications', href: '/certifications', icon: Award, group: 'verification' },
  { label: 'Evidence Verification', href: '/evidence', icon: FileCheck, roles: ['hod', 'admin', 'staff'], group: 'verification' },
  { label: 'Mentor Workspace', href: '/mentor', icon: BookOpen, roles: ['hod', 'admin', 'staff'], group: 'verification' },

  { label: 'Integration Health', href: '/integrations', icon: Activity, roles: ['hod', 'admin'], group: 'governance' },
  { label: 'Audit Logs', href: '/audit', icon: ClipboardList, roles: ['hod'], group: 'governance' },
  { label: 'Settings', href: '/settings', icon: Settings, group: 'governance' },
  { label: 'Account & Profile', href: '/profile', icon: Shield, group: 'governance' },
];

const NAV_GROUPS: { id: NavItem['group']; title: string }[] = [
  { id: 'command', title: 'Command Center' },
  { id: 'verification', title: 'Platforms & Evidence' },
  { id: 'governance', title: 'System & Governance' },
];

interface TelemetryAlert {
  id: string;
  title: string;
  text: string;
  time: string;
  unread: boolean;
  category: 'cert' | 'sync' | 'lab';
  href: string;
}

const INITIAL_NOTIFICATIONS: TelemetryAlert[] = [
  {
    id: '1',
    title: 'New Certificate Submitted',
    text: 'Dharun Kumar submitted TryHackMe Pre-Security proof.',
    time: '10m ago',
    unread: true,
    category: 'cert',
    href: '/evidence',
  },
  {
    id: '2',
    title: 'Telemetry Sync Completed',
    text: '184 records updated from LeetCode & GitHub.',
    time: '1h ago',
    unread: true,
    category: 'sync',
    href: '/integrations',
  },
  {
    id: '3',
    title: 'Intervention Flag Resolved',
    text: 'Bhavani K logged 2 completed labs.',
    time: '3h ago',
    unread: false,
    category: 'lab',
    href: '/students',
  },
];

function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className="h-9 w-9 inline-flex items-center justify-center rounded-xl bg-card/90 border border-border/90 hover:border-primary/45 hover:bg-accent/60 text-muted-foreground hover:text-foreground transition-all duration-200 shadow-sm"
      title={isDark ? 'Switch to Light Mode (Alt + T)' : 'Switch to Dark Mode (Alt + T)'}
    >
      {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-primary" />}
    </button>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [notifications, setNotifications] = useState<TelemetryAlert[]>(INITIAL_NOTIFICATIONS);

  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const { data: deptSettings } = useQuery<DepartmentSettings>({
    queryKey: ['department-settings'],
    queryFn: async () => (await api.get<DepartmentSettings>('/settings/department')).data,
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const unreadCount = notifications.filter((n) => n.unread).length;

  // Global keyboard shortcuts (Ctrl+K, Alt+T, ?, Esc)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement)?.tagName;
      const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(targetTag);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setProfileOpen(false);
        setNotificationsOpen(false);
        setHelpOpen(false);
        setCommandOpen((prev) => !prev);
      } else if (e.altKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        dispatchThemeToggle();
      } else if (e.key === '?' && !isTyping) {
        e.preventDefault();
        setProfileOpen(false);
        setNotificationsOpen(false);
        setHelpOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setProfileOpen(false);
        setNotificationsOpen(false);
        setHelpOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close popovers cleanly on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.some((r) => hasRole(r as never))
  );
  const primaryRole = getPrimaryRole(user);
  const roleMeta = getRoleMeta(primaryRole);

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate('/login');
  };

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const handleNotificationClick = (alert: TelemetryAlert) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === alert.id ? { ...n, unread: false } : n))
    );
    setNotificationsOpen(false);
    navigate(alert.href);
  };

  const renderNotificationIcon = (category: TelemetryAlert['category']) => {
    if (category === 'cert') {
      return (
        <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
          <Award className="w-4 h-4" />
        </div>
      );
    }
    if (category === 'sync') {
      return (
        <div className="w-8 h-8 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center text-primary shrink-0">
          <Zap className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
        <CheckCircle2 className="w-4 h-4" />
      </div>
    );
  };

  const SidebarContent = () => (
    <nav className="flex flex-col h-full bg-card">
      {/* Brand Header */}
      <div className={cn('h-14 flex items-center border-b border-border shrink-0 bg-card', sidebarOpen ? 'gap-3 px-4' : 'justify-center px-2')}>
        <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-primary/25 via-primary/10 to-transparent border border-primary/35 shadow-sm shrink-0">
          <Shield className="w-5 h-5 text-primary" />
        </div>
        {sidebarOpen && (
          <div className="overflow-hidden">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold tracking-tight text-foreground">CyberTrack</span>
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-md bg-primary/15 border border-primary/25 text-primary font-bold tracking-wider">
                NEXUS
              </span>
            </div>
            <p className="text-[10px] font-medium text-muted-foreground truncate tracking-wide">
              Nandha Engineering College
            </p>
          </div>
        )}
      </div>

      {/* Categorized Nav Links */}
      <div className="flex-1 py-2.5 px-2.5 space-y-2.5 overflow-y-auto sidebar-nav-scroll">
        {NAV_GROUPS.map((group) => {
          const items = visibleNav.filter((item) => item.group === group.id);
          if (items.length === 0) return null;
          return (
            <div key={group.id} className="space-y-0.5">
              {sidebarOpen ? (
                <p className="px-3 pb-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground/70">
                  {group.title}
                </p>
              ) : (
                <div className="mx-2 my-1 border-t border-border/60 first:hidden" />
              )}
              {items.map((item) => (
                <NavLink
                  key={item.href}
                  to={item.href}
                  end={item.href === '/'}
                  title={!sidebarOpen ? item.label : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'sidebar-link group',
                      !sidebarOpen && 'justify-center px-0',
                      isActive && 'active'
                    )
                  }
                >
                  <item.icon className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                  {sidebarOpen && <span className="truncate">{item.label}</span>}
                </NavLink>
              ))}
            </div>
          );
        })}
      </div>

      {/* User Footer */}
      {user && (
        <div className="border-t border-border/80 p-2.5">
          <Link
            to="/profile"
            onClick={() => setMobileOpen(false)}
            className={cn(
              'flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-accent/70 transition-colors border border-transparent hover:border-border/70',
              !sidebarOpen && 'justify-center'
            )}
            title={!sidebarOpen ? `${user.display_name} (${user.roles[0]})` : undefined}
          >
            <div className="relative w-8 h-8 rounded-lg bg-gradient-to-br from-primary/25 to-primary/5 border border-primary/30 flex items-center justify-center text-xs font-bold text-primary shrink-0">
              {getInitials(user.display_name)}
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-card" />
            </div>
            {sidebarOpen && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-foreground truncate">{user.display_name}</p>
                <p className="text-[10px] truncate uppercase font-mono tracking-wider font-semibold text-primary">
                  {roleMeta.shortLabel}
                </p>
              </div>
            )}
          </Link>
        </div>
      )}
    </nav>
  );

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden cyber-grid">
      {/* Global Command Palette */}
      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />

      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col border-r border-border/80 transition-all duration-200 shrink-0 z-30',
          sidebarOpen ? 'w-60' : 'w-[68px]'
        )}
      >
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />
          <aside className="relative flex flex-col w-64 bg-card border-r border-border animate-slide-in">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main viewport */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Precision Topbar */}
        <header className="h-14 flex items-center gap-2.5 px-4 sm:px-5 border-b border-border bg-card shrink-0 z-30">
          {/* Mobile menu toggle */}
          <button
            type="button"
            className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-xl hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Desktop sidebar collapse */}
          <button
            type="button"
            className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-accent/80 text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
          </button>

          <Breadcrumbs />

          {/* Omnisearch Command Bar Trigger */}
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="hidden md:flex items-center gap-2.5 px-3 h-9 rounded-xl bg-background/80 hover:bg-accent/70 dark:bg-slate-900/70 dark:hover:bg-slate-800/80 border border-border/90 hover:border-primary/45 text-xs text-muted-foreground hover:text-foreground transition-all ml-2 shadow-sm min-w-[210px]"
          >
            <Search className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="font-medium flex-1 text-left">Search or jump...</span>
            <kbd className="kbd-key text-[10px]">Ctrl K</kbd>
          </button>

          <div className="flex-1" />

          {/* Unified Department & Live Status Pill */}
          <div
            title={
              deptSettings
                ? `${deptSettings.dept_code} • AY ${deptSettings.academic_year} • Sync every ${deptSettings.sync_frequency_hours}h`
                : 'SOC Defense Mesh Online • Continuous Sync Active'
            }
            className="hidden xl:flex items-center gap-2 px-3 h-8 rounded-full bg-emerald-500/[0.07] dark:bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-mono shadow-sm max-w-[260px]"
          >
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-foreground dark:text-slate-200 font-semibold truncate">
              {deptSettings?.dept_name || 'CSE (Cyber Security)'}
            </span>
            <span className="text-muted-foreground/70 shrink-0">•</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold shrink-0">Online</span>
          </div>

          {/* Utility Cluster */}
          <div className="flex items-center gap-1.5">
            {/* Help & Hotkeys */}
            <button
              type="button"
              onClick={() => {
                setNotificationsOpen(false);
                setProfileOpen(false);
                setHelpOpen(true);
              }}
              aria-label="Keyboard Shortcuts & Reference"
              className={cn(
                'h-9 w-9 inline-flex items-center justify-center rounded-xl bg-card/90 border border-border/90 hover:border-primary/45 hover:bg-accent/60 text-muted-foreground hover:text-foreground transition-all duration-200 shadow-sm',
                helpOpen && 'border-primary/50 text-primary bg-primary/10'
              )}
              title="System Reference & Hotkeys (?)"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* Notifications */}
            <div className="relative" ref={notificationsRef}>
              <button
                type="button"
                onClick={() => {
                  setNotificationsOpen((v) => !v);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                className={cn(
                  'h-9 w-9 inline-flex items-center justify-center rounded-xl bg-card/90 border border-border/90 hover:border-primary/45 hover:bg-accent/60 text-muted-foreground hover:text-foreground relative transition-all duration-200 shadow-sm',
                  notificationsOpen && 'border-primary/50 text-primary bg-primary/10'
                )}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-primary ring-2 ring-card" />
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div
                  role="region"
                  aria-label="Notifications Panel"
                  className="absolute right-0 top-full mt-2.5 w-[22rem] sm:w-[23rem] popover-surface rounded-2xl z-50 overflow-hidden animate-scale-in origin-top-right"
                >
                  {/* Popover Header */}
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border/80 bg-muted/30 dark:bg-white/[0.02]">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-primary/15 border border-primary/25 flex items-center justify-center text-primary">
                        <Zap className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-foreground leading-none">Real-Time Telemetry Alerts</p>
                        <p className="text-[10px] text-muted-foreground font-mono mt-1">Live department stream</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 ? (
                        <span className="text-[10px] bg-primary/15 border border-primary/25 text-primary px-2 py-0.5 rounded-full font-mono font-bold">
                          {unreadCount} New
                        </span>
                      ) : (
                        <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full font-mono font-bold">
                          All Read
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Alert Items */}
                  <div className="p-2.5 space-y-1.5 max-h-80 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => handleNotificationClick(n)}
                        className={cn(
                          'w-full text-left p-2.5 rounded-xl transition-all duration-150 border flex items-start gap-3 group',
                          n.unread
                            ? 'bg-primary/[0.06] dark:bg-primary/10 border-primary/25 hover:border-primary/45'
                            : 'bg-transparent border-transparent hover:bg-accent/60 hover:border-border/60'
                        )}
                      >
                        {renderNotificationIcon(n.category)}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {n.unread && <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />}
                              <p className="text-xs font-semibold text-foreground truncate">{n.title}</p>
                            </div>
                            <span className="text-[10px] text-muted-foreground font-mono shrink-0">{n.time}</span>
                          </div>
                          <p className="text-muted-foreground text-[11px] mt-1 leading-relaxed line-clamp-2">
                            {n.text}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Popover Footer */}
                  <div className="px-3.5 py-2.5 border-t border-border/80 bg-muted/25 dark:bg-white/[0.02] flex items-center justify-between">
                    <button
                      type="button"
                      onClick={markAllRead}
                      disabled={unreadCount === 0}
                      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground hover:text-primary disabled:opacity-40 disabled:pointer-events-none transition-colors"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Mark all read
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNotificationsOpen(false);
                        navigate(hasRole('hod') ? '/audit' : '/evidence');
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                    >
                      View Ledger
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Profile Dropdown */}
          {user && (
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotificationsOpen(false);
                }}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className={cn(
                  'flex items-center gap-2.5 pl-1.5 pr-2.5 h-9 rounded-xl border transition-all text-sm shadow-sm',
                  profileOpen
                    ? 'bg-accent/80 border-primary/45'
                    : 'bg-card/90 border-border/90 hover:border-primary/40 hover:bg-accent/60'
                )}
              >
                <div className="relative w-7 h-7 rounded-lg bg-gradient-to-br from-primary/25 to-primary/10 border border-primary/35 flex items-center justify-center text-[11px] font-bold text-primary">
                  {getInitials(user.display_name)}
                  <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-card" />
                </div>
                <span className="hidden md:block text-xs font-semibold text-foreground truncate max-w-[130px]">
                  {user.display_name}
                </span>
                <ChevronDown
                  className={cn(
                    'w-3.5 h-3.5 text-muted-foreground transition-transform duration-200',
                    profileOpen && 'rotate-180 text-primary'
                  )}
                />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-2.5 w-72 popover-surface rounded-2xl z-50 overflow-hidden animate-scale-in origin-top-right divide-y divide-border/70"
                >
                  {/* Identity Header */}
                  <div className="p-4 bg-gradient-to-br from-primary/[0.08] via-transparent to-transparent">
                    <div className="flex items-start gap-3">
                      <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-primary/25 to-primary/5 border border-primary/35 flex items-center justify-center text-sm font-extrabold text-primary shrink-0 shadow-sm">
                        {getInitials(user.display_name)}
                        <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-card" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-foreground truncate">{user.display_name}</p>
                        <p className="text-[11px] text-muted-foreground font-mono truncate mt-0.5">{user.email}</p>
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 mt-2 rounded-md bg-primary/15 border border-primary/25 text-primary font-bold uppercase tracking-wider">
                          <ShieldCheck className="w-3 h-3" />
                          {roleMeta.label}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Primary Navigation Actions */}
                  <div className="p-1.5 space-y-0.5">
                    <Link
                      to="/profile"
                      role="menuitem"
                      onClick={() => setProfileOpen(false)}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-foreground hover:bg-accent/80 transition-colors text-left"
                    >
                      <span className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                        <Shield className="w-3.5 h-3.5" />
                      </span>
                      <span className="truncate">Account &amp; Role Profile</span>
                    </Link>

                    <Link
                      to="/settings"
                      role="menuitem"
                      onClick={() => setProfileOpen(false)}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium text-foreground hover:bg-accent/80 transition-colors text-left"
                    >
                      <span className="w-7 h-7 rounded-lg bg-muted border border-border/80 flex items-center justify-center text-muted-foreground shrink-0">
                        <Settings className="w-3.5 h-3.5" />
                      </span>
                      <span className="truncate">
                        {hasRole('hod' as never, 'admin' as never)
                          ? 'Department & Role Settings'
                          : 'Workspace Settings'}
                      </span>
                    </Link>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        setCommandOpen(true);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-foreground hover:bg-accent/80 transition-colors text-left"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-muted border border-border/80 flex items-center justify-center text-muted-foreground shrink-0">
                          <Command className="w-3.5 h-3.5" />
                        </span>
                        <span className="truncate whitespace-nowrap">Command Omnisearch</span>
                      </span>
                      <kbd className="kbd-key shrink-0">Ctrl K</kbd>
                    </button>
                  </div>

                  {/* Sign Out */}
                  <div className="p-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors text-left"
                    >
                      <span className="w-7 h-7 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shrink-0">
                        <LogOut className="w-3.5 h-3.5" />
                      </span>
                      <span>Sign out of session</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </header>

        {/* Page Content with Silk Smooth Scroll */}
        <main className="flex-1 smooth-scroll p-5 sm:p-6 lg:p-8" id="main-content">
          {children}
        </main>

        {/* Global Hotkeys & Operational Manual Modal */}
        {helpOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 dark:bg-black/75 backdrop-blur-md animate-fade-in"
            role="dialog"
            aria-modal="true"
            aria-label="System Hotkeys and Manual"
          >
            <div className="fixed inset-0 -z-10" onClick={() => setHelpOpen(false)} aria-hidden />

            <div className="w-full max-w-xl popover-surface rounded-2xl overflow-hidden animate-scale-in ring-1 ring-primary/15">
              {/* Modal Header */}
              <div className="relative flex items-center justify-between px-6 py-4 border-b border-border/80 bg-gradient-to-r from-primary/[0.08] via-muted/30 to-transparent">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shadow-sm">
                    <Keyboard className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-sm text-foreground">CyberTrack Nexus — System Hotkeys &amp; Manual</h2>
                    <p className="text-[11px] text-muted-foreground font-mono">Command shortcuts &amp; accreditation architecture</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  aria-label="Close system manual"
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent/80 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-5 text-xs">
                {/* Hotkey Grid */}
                <div>
                  <h3 className="font-bold mb-3 flex items-center gap-1.5 uppercase tracking-wider text-[11px] text-primary font-mono">
                    <Command className="w-3.5 h-3.5" />
                    Global Navigation Hotkeys
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                    <div className="p-3 rounded-xl bg-muted/35 dark:bg-white/[0.03] border border-border/75 flex items-center justify-between gap-2">
                      <span className="text-foreground font-medium">Omnisearch Command</span>
                      <kbd className="kbd-key">Ctrl + K</kbd>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/35 dark:bg-white/[0.03] border border-border/75 flex items-center justify-between gap-2">
                      <span className="text-foreground font-medium">Toggle Dark / Light</span>
                      <kbd className="kbd-key">Alt + T</kbd>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/35 dark:bg-white/[0.03] border border-border/75 flex items-center justify-between gap-2">
                      <span className="text-foreground font-medium">Keyboard Reference</span>
                      <kbd className="kbd-key">?</kbd>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/35 dark:bg-white/[0.03] border border-border/75 flex items-center justify-between gap-2">
                      <span className="text-foreground font-medium">Dismiss Any Modal</span>
                      <kbd className="kbd-key">Esc</kbd>
                    </div>
                  </div>
                </div>

                {/* Architecture Card */}
                <div className="p-4 rounded-xl bg-muted/30 dark:bg-white/[0.025] border border-border/80 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <h3 className="font-bold flex items-center gap-1.5 uppercase tracking-wider text-[11px] text-primary font-mono">
                      <Book className="w-3.5 h-3.5" />
                      Institutional Accreditation Architecture
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 font-semibold">
                      <Sparkles className="w-2.5 h-2.5" />
                      SHA-256 Verified
                    </span>
                  </div>
                  <p className="text-muted-foreground leading-relaxed">
                    CyberTrack Nexus connects directly to department database ledgers with SHA-256 state hashing.
                    Student progress on external platforms is continually verified and compiled for{' '}
                    <strong className="text-foreground">NAAC Criterion 2.3 &amp; 5.1</strong> and{' '}
                    <strong className="text-foreground">NBA Outcome-Based Education (OBE)</strong> audits.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {['TryHackMe', 'HackTheBox', 'LeetCode', 'Cisco NetAcad'].map((platform) => (
                      <span
                        key={platform}
                        className="text-[10px] font-mono font-semibold px-2.5 py-1 rounded-lg bg-background/90 dark:bg-slate-900/80 border border-border/80 text-foreground"
                      >
                        {platform}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-3.5 border-t border-border/80 bg-muted/25 dark:bg-white/[0.02] flex items-center justify-between">
                <span className="text-[11px] font-mono text-muted-foreground">
                  Press <kbd className="kbd-key mx-0.5">Esc</kbd> to dismiss
                </span>
                <button
                  type="button"
                  onClick={() => setHelpOpen(false)}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-sm shadow-primary/20"
                >
                  Got It
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
