// Responsive world-class app shell with collapsible sidebar, topbar, command palette, and role-aware nav
import { useState, useEffect, useRef, type ReactNode } from 'react';
import { NavLink, useNavigate, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, Globe, Award, FileCheck, BookOpen,
  BarChart2, Activity, ClipboardList, Settings, Shield,
  LogOut, Menu, X, Bell, ChevronUp, Zap, Search,
  Command, HelpCircle, Keyboard, Book, Sun, Moon,
  CheckCheck, ArrowRight, ArrowUp, ShieldCheck, CheckCircle2, Sparkles, PanelLeftClose, PanelLeftOpen
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { cn, getInitials } from '@/lib/utils';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { CommandPalette } from '@/components/layout/CommandPalette';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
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
  { id: 'command', title: 'Workspace' },
  { id: 'verification', title: 'Learning & Evidence' },
  { id: 'governance', title: 'Administration' },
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

function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { isDark, setTheme, toggleTheme } = useTheme();

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-border/80 bg-background/80 hover:bg-accent/70 hover:border-primary/35 text-muted-foreground hover:text-foreground transition-colors duration-150"
        title={isDark ? 'Switch to Light Mode (Alt + T)' : 'Switch to Dark Mode (Alt + T)'}
      >
        {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" /> : <Moon className="w-3.5 h-3.5 text-primary shrink-0" />}
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Theme mode switcher"
      title="Switch Light / Dark Mode (Alt + T)"
      className="flex-1 inline-flex items-center h-9 p-0.5 rounded-xl border border-border/80 bg-background/80 gap-0.5"
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-label="Switch to Light Mode"
        aria-pressed={!isDark}
        className={cn(
          'flex-1 h-full px-2 rounded-[10px] inline-flex items-center justify-center gap-1 text-[11px] font-semibold transition-all duration-150',
          !isDark
            ? 'bg-card text-foreground shadow-sm border border-border/80'
            : 'text-muted-foreground hover:text-foreground border border-transparent'
        )}
      >
        <Sun className={cn('w-3 h-3 shrink-0', !isDark ? 'text-amber-500' : 'text-muted-foreground')} />
        <span>Light</span>
      </button>
      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-label="Switch to Dark Mode"
        aria-pressed={isDark}
        className={cn(
          'flex-1 h-full px-2 rounded-[10px] inline-flex items-center justify-center gap-1 text-[11px] font-semibold transition-all duration-150',
          isDark
            ? 'bg-primary/20 text-primary shadow-sm border border-primary/35'
            : 'text-muted-foreground hover:text-foreground border border-transparent'
        )}
      >
        <Moon className={cn('w-3 h-3 shrink-0', isDark ? 'text-primary' : 'text-muted-foreground')} />
        <span>Dark</span>
      </button>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [notifications, setNotifications] = useState<TelemetryAlert[]>(INITIAL_NOTIFICATIONS);
  const [isScrolled, setIsScrolled] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const notificationsRef = useRef<HTMLDivElement>(null);

  // Scroll to top when navigating between routes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  // Track window scroll for sticky header elevation & Back-to-Top button
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 8);
      setShowBackToTop(y > 320);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
      const target = e.target as HTMLElement;
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
      if (!target.closest('[data-profile-root]')) {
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
    setIsLoggingOut(true);
    try {
      setProfileOpen(false);
      setLogoutConfirmOpen(false);
      await logout();
      navigate('/login');
    } finally {
      setIsLoggingOut(false);
    }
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
      <div className={cn('h-14 flex items-center border-b border-border shrink-0 bg-card', sidebarOpen ? 'gap-2.5 px-4' : 'justify-center px-2')}>
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 shrink-0">
          <Shield className="w-4 h-4 text-primary" />
        </div>
        {sidebarOpen && (
          <div className="overflow-hidden">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold tracking-tight text-foreground">CyberTrack</span>
              <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-muted text-muted-foreground border border-border">
                CSE
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground truncate">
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

      {/* Left Sidebar Footer: Theme, Help & User Profile */}
      <div className="border-t border-border/80 p-2.5 space-y-2 bg-card">
        {/* Theme & Help Controls */}
        <div className={cn('flex items-center gap-1.5', !sidebarOpen && 'flex-col')}>
          <ThemeToggle compact={!sidebarOpen} />
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen(false);
              setProfileOpen(false);
              setHelpOpen(true);
            }}
            aria-label="Keyboard Shortcuts & Reference"
            title="System Reference & Hotkeys (?)"
            className={cn(
              'inline-flex items-center justify-center gap-2 rounded-xl border border-border/80 bg-background/80 hover:bg-accent/70 hover:border-primary/35 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors duration-150',
              sidebarOpen ? 'h-9 px-2.5 flex-1' : 'h-9 w-9',
              helpOpen && 'border-primary/45 text-primary bg-primary/10'
            )}
          >
            <HelpCircle className="w-3.5 h-3.5 shrink-0" />
            {sidebarOpen && <span className="truncate">Help</span>}
          </button>
        </div>

        {/* User Profile Trigger & Popover Menu */}
        {user && (
          <div className="relative" data-profile-root>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotificationsOpen(false);
              }}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              title={!sidebarOpen ? `${user.display_name} (${roleMeta.shortLabel})` : undefined}
              className={cn(
                'w-full flex items-center gap-2.5 p-2 rounded-xl border transition-all text-left',
                !sidebarOpen && 'justify-center p-1.5',
                profileOpen
                  ? 'bg-accent/80 border-primary/40 shadow-sm'
                  : 'bg-background/70 border-border/80 hover:border-primary/35 hover:bg-accent/60'
              )}
            >
              <div className="relative w-8 h-8 rounded-lg bg-gradient-to-br from-primary/25 to-primary/10 border border-primary/30 flex items-center justify-center text-[11px] font-bold text-primary shrink-0">
                {getInitials(user.display_name)}
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-card" />
              </div>
              {sidebarOpen && (
                <>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">{user.display_name}</p>
                    <p className="text-[10px] truncate uppercase font-mono tracking-wider font-semibold text-primary">
                      {roleMeta.shortLabel}
                    </p>
                  </div>
                  <ChevronUp
                    className={cn(
                      'w-3.5 h-3.5 text-muted-foreground transition-transform duration-200 shrink-0',
                      profileOpen && 'rotate-180 text-primary'
                    )}
                  />
                </>
              )}
            </button>

            {profileOpen && (
              <div
                role="menu"
                className={cn(
                  'absolute w-64 popover-surface rounded-2xl z-50 overflow-hidden animate-scale-in divide-y divide-border/70',
                  sidebarOpen
                    ? 'bottom-full mb-2 left-0 origin-bottom-left'
                    : 'bottom-0 left-full ml-2.5 origin-bottom-left'
                )}
              >
                {/* Identity Header */}
                <div className="p-3.5 bg-gradient-to-br from-primary/[0.08] via-transparent to-transparent">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary/25 to-primary/5 border border-primary/35 flex items-center justify-center text-xs font-extrabold text-primary shrink-0 shadow-sm">
                      {getInitials(user.display_name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-foreground truncate">{user.display_name}</p>
                      <p className="text-[11px] text-muted-foreground font-mono truncate mt-0.5">{user.email}</p>
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 mt-1.5 rounded-md bg-primary/15 border border-primary/25 text-primary font-bold uppercase tracking-wider">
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
                    onClick={() => {
                      setProfileOpen(false);
                      setMobileOpen(false);
                    }}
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
                    onClick={() => {
                      setProfileOpen(false);
                      setMobileOpen(false);
                    }}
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
                      setMobileOpen(false);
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
                    onClick={() => {
                      setProfileOpen(false);
                      setMobileOpen(false);
                      setLogoutConfirmOpen(true);
                    }}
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
      </div>
    </nav>
  );

  return (
    <div className="flex min-h-[100dvh] w-full max-w-full bg-background text-foreground cyber-grid">
      {/* Global Command Palette */}
      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />

      {/* Sign Out Confirmation Dialog */}
      <ConfirmDialog
        open={logoutConfirmOpen}
        title="Sign out of CyberTrack Nexus?"
        description="You will be signed out of your current session and redirected to the sign-in screen."
        confirmLabel="Sign Out"
        variant="danger"
        icon="logout"
        isLoading={isLoggingOut}
        onConfirm={handleLogout}
        onCancel={() => setLogoutConfirmOpen(false)}
      />

      {/* Desktop sticky sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col sticky top-0 h-[100dvh] border-r border-border/80 transition-all duration-200 shrink-0 z-30',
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
          <aside className="relative flex flex-col w-64 h-[100dvh] bg-card border-r border-border animate-slide-in">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main viewport */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Precision Topbar */}
        <header
          className={cn(
            'sticky top-0 h-14 flex items-center gap-2.5 px-4 sm:px-6 border-b border-border/80 bg-card/85 backdrop-blur-xl shrink-0 z-30 transition-shadow duration-200',
            isScrolled && 'shadow-sm shadow-slate-900/5 dark:shadow-black/30'
          )}
        >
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
            className="hidden md:flex items-center gap-2.5 px-3 h-9 rounded-xl bg-background hover:bg-accent/70 border border-border hover:border-border text-xs text-muted-foreground hover:text-foreground transition-colors ml-1.5 min-w-[230px]"
          >
            <Search className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <span className="font-normal flex-1 text-left whitespace-nowrap">Search students or pages...</span>
            <kbd className="kbd-key text-[10px] shrink-0">Ctrl K</kbd>
          </button>

          <div className="flex-1" />

          {/* Top-right: Notifications Only */}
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
                'h-9 w-9 inline-flex items-center justify-center rounded-xl bg-background/90 dark:bg-slate-900/75 border border-border/90 hover:border-primary/45 hover:bg-accent/60 text-muted-foreground hover:text-foreground relative transition-all duration-150 shadow-sm',
                notificationsOpen && 'border-primary/50 text-primary bg-primary/10'
              )}
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary ring-2 ring-card" />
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
                    <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                      <Bell className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-foreground leading-none">Notifications</p>
                      <p className="text-[11px] text-muted-foreground mt-1">Recent department activity</p>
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
        </header>

        {/* Page Content with Native Full-Page Scroll */}
        <main className="flex-1 w-full p-4 sm:p-6 lg:p-7" id="main-content">
          <div className="max-w-[1600px] mx-auto">
            {children}
          </div>
        </main>

        {/* Subtle Global Workspace Footer */}
        <footer className="border-t border-border/60 bg-card/40 px-4 sm:px-6 lg:px-7 py-3 text-[11px] text-muted-foreground">
          <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>Nandha Engineering College (Autonomous) • CyberTrack Nexus</span>
            <span className="hidden sm:inline font-mono">
              Press <kbd className="kbd-key mx-0.5">Ctrl K</kbd> to jump or <kbd className="kbd-key mx-0.5">?</kbd> for shortcuts
            </span>
          </div>
        </footer>

        {/* Floating Scroll-to-Top Control */}
        {showBackToTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Scroll to top"
            title="Back to top"
            className="fixed bottom-6 right-6 z-40 w-10 h-10 rounded-full bg-card/95 border border-border shadow-lg shadow-slate-900/10 dark:shadow-black/50 text-foreground hover:text-primary hover:border-primary/50 hover:-translate-y-0.5 flex items-center justify-center transition-all duration-200 animate-fade-in backdrop-blur-md"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}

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
