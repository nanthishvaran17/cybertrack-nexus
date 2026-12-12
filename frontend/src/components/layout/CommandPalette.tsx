// Global Command Palette & Omnisearch (Cmd+K / Ctrl+K)
import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search, LayoutDashboard, Users, Globe, Award, FileCheck,
  BookOpen, BarChart2, Activity, ClipboardList, Settings,
  User, Sun, CornerDownLeft, X, Sparkles, Command
} from 'lucide-react';
import { dispatchThemeToggle } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

interface PaletteEntry {
  id: string;
  label: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
  group: 'nav' | 'action';
  run: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const allEntries = useMemo<PaletteEntry[]>(
    () => [
      { id: 'nav-overview', label: 'Overview Dashboard', subtitle: 'Department KPIs & live telemetry', icon: LayoutDashboard, group: 'nav', run: () => { navigate('/'); onClose(); } },
      { id: 'nav-students', label: 'Student Directory', subtitle: '/students · Roster & profiles', icon: Users, group: 'nav', run: () => { navigate('/students'); onClose(); } },
      { id: 'nav-platforms', label: 'Learning Platforms & CTF Adapters', subtitle: '/platforms · TryHackMe, HTB, LeetCode', icon: Globe, group: 'nav', run: () => { navigate('/platforms'); onClose(); } },
      { id: 'nav-certs', label: 'Certifications & Accreditations', subtitle: '/certifications · Industry credentials', icon: Award, group: 'nav', run: () => { navigate('/certifications'); onClose(); } },
      { id: 'nav-evidence', label: 'Evidence Verification Desk', subtitle: '/evidence · Pending audit queue', icon: FileCheck, group: 'nav', run: () => { navigate('/evidence'); onClose(); } },
      { id: 'nav-mentor', label: 'Mentor Workspace', subtitle: '/mentor · Cohort interventions', icon: BookOpen, group: 'nav', run: () => { navigate('/mentor'); onClose(); } },
      { id: 'nav-analytics', label: 'Analytics & NAAC Reports', subtitle: '/analytics · NBA & OBE outcomes', icon: BarChart2, group: 'nav', run: () => { navigate('/analytics'); onClose(); } },
      { id: 'nav-integrations', label: 'Integration Health & Telemetry', subtitle: '/integrations · Connector status', icon: Activity, group: 'nav', run: () => { navigate('/integrations'); onClose(); } },
      { id: 'nav-audit', label: 'Audit Trail & Event Ledger', subtitle: '/audit · SHA-256 tamper log', icon: ClipboardList, group: 'nav', run: () => { navigate('/audit'); onClose(); } },
      { id: 'nav-settings', label: 'Settings & Role Preferences', subtitle: '/settings · Workspace, alerts & role access', icon: Settings, group: 'nav', run: () => { navigate('/settings'); onClose(); } },
      { id: 'nav-profile', label: 'Account & Role Profile', subtitle: '/profile · Role permissions & sessions', icon: User, group: 'nav', run: () => { navigate('/profile'); onClose(); } },

      { id: 'act-sync', label: 'Force Sync All Platform Telemetry', subtitle: 'Jump to connector telemetry controls', icon: Activity, group: 'action', run: () => { navigate('/integrations'); onClose(); } },
      { id: 'act-enroll', label: 'Enroll New Student into Ledger', subtitle: 'Open Student Directory onboarding', icon: Users, group: 'action', run: () => { navigate('/students'); onClose(); } },
      { id: 'act-evidence', label: 'Review Pending Evidence Queue', subtitle: 'Verify submitted student proofs', icon: FileCheck, group: 'action', run: () => { navigate('/evidence'); onClose(); } },
      { id: 'act-link', label: 'Link External Learning Platform Account', subtitle: 'Configure TryHackMe, HTB, or LeetCode', icon: Globe, group: 'action', run: () => { navigate('/platforms'); onClose(); } },
      { id: 'act-cert', label: 'Register Industry Certification', subtitle: 'Add verified credential record', icon: Award, group: 'action', run: () => { navigate('/certifications'); onClose(); } },
      { id: 'act-report', label: 'Generate Accreditation Dossier (PDF)', subtitle: 'Compile NAAC & NBA report export', icon: BarChart2, group: 'action', run: () => { navigate('/analytics'); onClose(); } },
      { id: 'act-theme', label: 'Toggle Dark / Light Visual Mode', subtitle: 'Switch studio theme instantly', icon: Sun, group: 'action', run: () => { dispatchThemeToggle(); onClose(); } },
    ],
    [navigate, onClose]
  );

  const normalized = query.trim().toLowerCase();
  const filteredNav = useMemo(
    () =>
      allEntries.filter(
        (e) =>
          e.group === 'nav' &&
          (!normalized ||
            e.label.toLowerCase().includes(normalized) ||
            e.subtitle.toLowerCase().includes(normalized))
      ),
    [allEntries, normalized]
  );

  const filteredActions = useMemo(
    () =>
      allEntries.filter(
        (e) =>
          e.group === 'action' &&
          (!normalized ||
            e.label.toLowerCase().includes(normalized) ||
            e.subtitle.toLowerCase().includes(normalized))
      ),
    [allEntries, normalized]
  );

  const flatResults = useMemo(
    () => [...filteredNav, ...filteredActions],
    [filteredNav, filteredActions]
  );

  // Reset search and selection whenever palette opens
  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  // Clamp active index when query narrows results
  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  // Keyboard navigation (Arrows, Enter, Escape)
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (flatResults.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % flatResults.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + flatResults.length) % flatResults.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const target = flatResults[activeIndex];
        if (target) target.run();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, flatResults, activeIndex, onClose]);

  // Keep active item visible when navigating with arrow keys
  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector(`[data-palette-index="${activeIndex}"]`);
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-slate-950/60 dark:bg-black/75 backdrop-blur-md animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Command Omnisearch"
    >
      <div className="fixed inset-0 -z-10" onClick={onClose} aria-hidden />

      <div className="w-full max-w-xl popover-surface rounded-2xl overflow-hidden animate-scale-in ring-1 ring-primary/15">
        {/* Search Input Header — clean borderless input with zero focus-ring clipping */}
        <div className="flex items-center px-4 py-1 border-b border-border/80 gap-3 bg-muted/25 dark:bg-white/[0.02]">
          <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
            <Search className="w-4 h-4 text-primary" />
          </div>
          <input
            type="text"
            autoFocus
            placeholder="Type a command, page, or action (e.g. Students, Sync, Profile)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full py-3.5 text-sm font-medium bg-transparent border-0 outline-none focus:outline-none focus-visible:outline-none focus-visible:shadow-none focus:ring-0 text-foreground placeholder:text-muted-foreground/80"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-muted hover:bg-accent text-muted-foreground hover:text-foreground transition-colors shrink-0"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent/80 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Categorized Results List */}
        <div ref={listRef} className="max-h-[22rem] overflow-y-auto p-2.5 space-y-4">
          {filteredNav.length > 0 && (
            <div>
              <div className="flex items-center justify-between px-3 py-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground font-mono">
                  Pages &amp; Views
                </p>
                <span className="text-[10px] font-mono text-muted-foreground/70">{filteredNav.length}</span>
              </div>
              <div className="space-y-1 mt-1">
                {filteredNav.map((item, idx) => {
                  const isActive = activeIndex === idx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-palette-index={idx}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={item.run}
                      className={cn(
                        'w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-150 border',
                        isActive
                          ? 'bg-primary/10 dark:bg-primary/15 border-primary/30 text-foreground shadow-sm'
                          : 'bg-transparent border-transparent hover:bg-accent/60 text-foreground'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={cn(
                            'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors',
                            isActive
                              ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                              : 'bg-primary/10 text-primary border-primary/20'
                          )}
                        >
                          <item.icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{item.label}</p>
                          <p className="text-[11px] text-muted-foreground truncate">{item.subtitle}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isActive && (
                          <span className="kbd-key inline-flex items-center gap-1 text-[10px] text-primary border-primary/30">
                            <CornerDownLeft className="w-2.5 h-2.5" />
                            Open
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {filteredActions.length > 0 && (
            <div>
              <div className="flex items-center justify-between px-3 py-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground font-mono">
                  Quick Operations
                </p>
                <span className="text-[10px] font-mono text-muted-foreground/70">{filteredActions.length}</span>
              </div>
              <div className="space-y-1 mt-1">
                {filteredActions.map((act, idx) => {
                  const globalIdx = filteredNav.length + idx;
                  const isActive = activeIndex === globalIdx;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      data-palette-index={globalIdx}
                      onMouseEnter={() => setActiveIndex(globalIdx)}
                      onClick={act.run}
                      className={cn(
                        'w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-150 border',
                        isActive
                          ? 'bg-emerald-500/10 dark:bg-emerald-500/15 border-emerald-500/30 text-foreground shadow-sm'
                          : 'bg-transparent border-transparent hover:bg-accent/60 text-foreground'
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={cn(
                            'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors',
                            isActive
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                              : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                          )}
                        >
                          <act.icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{act.label}</p>
                          <p className="text-[11px] text-muted-foreground truncate">{act.subtitle}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isActive ? (
                          <span className="kbd-key inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
                            <CornerDownLeft className="w-2.5 h-2.5" />
                            Run
                          </span>
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-muted-foreground/50" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {flatResults.length === 0 && (
            <div className="py-10 px-4 text-center space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-muted/60 border border-border mx-auto flex items-center justify-center text-muted-foreground">
                <Command className="w-5 h-5" />
              </div>
              <p className="text-xs font-semibold text-foreground">
                No matching modules or commands for &ldquo;{query}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary hover:bg-accent text-xs font-medium text-foreground transition-colors"
              >
                Reset filter
              </button>
            </div>
          )}
        </div>

        {/* Footer keyboard legend */}
        <div className="px-4 py-2.5 bg-muted/35 dark:bg-white/[0.02] border-t border-border/80 flex items-center justify-between text-[11px] text-muted-foreground font-mono">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="kbd-key">↑</kbd>
              <kbd className="kbd-key">↓</kbd>
              <span>Navigate</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="kbd-key">↵</kbd>
              <span>Execute</span>
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="kbd-key">Esc</kbd>
            <span>Close</span>
          </span>
        </div>
      </div>
    </div>
  );
}
