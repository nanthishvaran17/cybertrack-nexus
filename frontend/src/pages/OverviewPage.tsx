// HOD / Admin / Staff dashboard overview — Clean Executive Cyber Intelligence Command Center
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users, Award, FileCheck, Globe, TrendingUp,
  AlertCircle, RefreshCw, ArrowRight,
  FileText, Zap, Cpu, Flame
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer
} from 'recharts';
import api from '@/lib/api';
import type { OverviewMetrics } from '@/types';
import { useAuth } from '@/features/auth/AuthContext';
import { cn } from '@/lib/utils';
import { useSEO } from '@/hooks/useSEO';
import { ExecutiveReportModal } from '@/components/analytics/ExecutiveReportModal';

// Weekly telemetry data for activity graph
const WEEKLY_TELEMETRY = [
  { day: 'Mon', problems: 42, points: 640 },
  { day: 'Tue', problems: 58, points: 920 },
  { day: 'Wed', problems: 72, points: 1180 },
  { day: 'Thu', problems: 64, points: 980 },
  { day: 'Fri', problems: 89, points: 1420 },
  { day: 'Sat', problems: 110, points: 1850 },
  { day: 'Sun', problems: 94, points: 1540 },
];

// Live telemetry stream events
const LIVE_FEED = [
  {
    id: '1',
    student: 'Dharun Kumar S',
    action: 'Flagged Root on "Blue"',
    platform: 'TryHackMe',
    time: '2m ago',
    pts: '+120 pts',
    color: 'text-rose-700 dark:text-rose-400 bg-rose-500/10 border-rose-500/25',
  },
  {
    id: '2',
    student: 'Kavitha R',
    action: 'Solved "SQLi Challenge #4"',
    platform: 'HackTheBox',
    time: '14m ago',
    pts: '+80 pts',
    color: 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
  },
  {
    id: '3',
    student: 'Arunmozhi Varman',
    action: 'Solved "3Sum Closest (Medium)"',
    platform: 'LeetCode',
    time: '28m ago',
    pts: '+20 pts',
    color: 'text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/25',
  },
  {
    id: '4',
    student: 'Santhosh Kumar P',
    action: 'Submitted AWS Security Certificate',
    platform: 'Evidence',
    time: '41m ago',
    pts: 'Audit Queue',
    color: 'text-sky-700 dark:text-sky-400 bg-sky-500/10 border-sky-500/25',
  },
];

// Skill domains matrix
const SKILL_DOMAINS = [
  { name: 'Web Application Security (OWASP Top 10)', score: 92, color: 'from-indigo-600 to-blue-500', text: 'text-indigo-700 dark:text-indigo-300' },
  { name: 'Network Penetration & Active Directory', score: 78, color: 'from-emerald-500 to-teal-500', text: 'text-emerald-700 dark:text-emerald-400' },
  { name: 'Applied Cryptography & Hash Analysis', score: 84, color: 'from-amber-500 to-orange-500', text: 'text-amber-700 dark:text-amber-400' },
  { name: 'Binary Exploitation & Reverse Engineering', score: 66, color: 'from-purple-500 to-indigo-500', text: 'text-purple-700 dark:text-purple-400' },
  { name: 'Cloud Infrastructure & API Hardening', score: 89, color: 'from-blue-500 to-indigo-500', text: 'text-blue-700 dark:text-blue-300' },
];

// Top student performers
const TOP_STUDENTS = [
  { rank: '1', name: 'Dharun Kumar S', reg: '731622CSR021', score: '4,820 pts', badge: 'Top 1% TryHackMe', tag: 'Gold', ring: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300' },
  { rank: '2', name: 'Dinesh Karthik M', reg: '731622CSR028', score: '4,110 pts', badge: '280 LeetCode Solved', tag: 'Silver', ring: 'border-slate-400/40 bg-slate-500/10 text-slate-700 dark:text-slate-300' },
  { rank: '3', name: 'Harini V', reg: '731622CSR039', score: '3,450 pts', badge: '5 Verified Certs', tag: 'Bronze', ring: 'border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-300' },
  { rank: '4', name: 'Arunmozhi Varman M', reg: '731621CSR008', score: '3,120 pts', badge: 'CEH Certified', tag: 'Top Tier', ring: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300' },
];

const KPI_THEMES = {
  cyan: {
    card: 'glow-cyan-card',
    title: 'text-indigo-700 dark:text-indigo-300',
    iconBox: 'bg-indigo-500/15 dark:bg-indigo-500/20 border-indigo-500/30 text-indigo-700 dark:text-indigo-300',
    trend: 'text-indigo-700 dark:text-indigo-300',
    bar: 'from-indigo-600 to-blue-500',
  },
  emerald: {
    card: 'glow-emerald-card',
    title: 'text-emerald-700 dark:text-emerald-300',
    iconBox: 'bg-emerald-500/15 dark:bg-emerald-500/20 border-emerald-500/30 text-emerald-700 dark:text-emerald-300',
    trend: 'text-emerald-700 dark:text-emerald-300',
    bar: 'from-emerald-500 to-teal-500',
  },
  amber: {
    card: 'glow-amber-card',
    title: 'text-amber-700 dark:text-amber-300',
    iconBox: 'bg-amber-500/15 dark:bg-amber-500/20 border-amber-500/30 text-amber-700 dark:text-amber-300',
    trend: 'text-amber-700 dark:text-amber-300',
    bar: 'from-amber-500 to-orange-500',
  },
  purple: {
    card: 'glow-purple-card',
    title: 'text-purple-700 dark:text-purple-300',
    iconBox: 'bg-purple-500/15 dark:bg-purple-500/20 border-purple-500/30 text-purple-700 dark:text-purple-300',
    trend: 'text-purple-700 dark:text-purple-300',
    bar: 'from-purple-500 to-indigo-500',
  },
} as const;

export default function OverviewPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reportOpen, setReportOpen] = useState(false);
  const [syncToast, setSyncToast] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  useSEO({
    title: 'Department Overview & Security Intelligence',
    description: 'Real-time department command center, active student telemetry, platform links, and evidence verification metrics for CSE (Cyber Security).',
    canonicalPath: '/',
  });

  const { data, isLoading, isError, refetch } = useQuery<OverviewMetrics>({
    queryKey: ['analytics', 'overview'],
    queryFn: async () => {
      const res = await api.get<OverviewMetrics>('/analytics/overview');
      return res.data;
    },
    staleTime: 60_000,
  });

  const handleTriggerSync = async () => {
    setIsSyncing(true);
    try {
      await refetch();
      setSyncToast('Department telemetry refreshed across active platform connectors.');
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncToast(null), 3500);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="skeleton h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-36 rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 skeleton h-80 rounded-2xl" />
          <div className="skeleton h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex flex-col items-center justify-center h-72 gap-4 text-muted-foreground glass-card max-w-md mx-auto p-6 text-center">
        <AlertCircle className="w-10 h-10 text-rose-500" />
        <p className="text-sm font-semibold text-foreground">Failed to connect to department telemetry stream.</p>
        <button
          onClick={() => refetch()}
          className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Reconnect Telemetry
        </button>
      </div>
    );
  }

  const syncRate = data.sync_success_rate != null
    ? `${data.sync_success_rate.toFixed(1)}%`
    : '100.0%';

  const coveragePct = data.total_active_students > 0
    ? Math.round((data.students_with_linked_platforms / data.total_active_students) * 100)
    : 100;

  const kpiCards = [
    {
      key: 'students',
      href: '/students',
      theme: KPI_THEMES.cyan,
      label: 'Active Students',
      Icon: Users,
      value: data.total_active_students ?? 0,
      trend: 'CSE-CS Cohort',
      TrendIcon: TrendingUp,
      subtitle: 'Enrolled undergraduate roster',
      progress: 100,
    },
    {
      key: 'linked',
      href: '/platforms',
      theme: KPI_THEMES.emerald,
      label: 'Platform Linked',
      Icon: Globe,
      value: data.students_with_linked_platforms ?? 0,
      trend: `${coveragePct}% coverage`,
      TrendIcon: TrendingUp,
      subtitle: 'TryHackMe, HTB, LeetCode, Cisco',
      progress: Math.min(100, coveragePct),
    },
    {
      key: 'certs',
      href: '/certifications',
      theme: KPI_THEMES.amber,
      label: 'Verified Certs',
      Icon: Award,
      value: data.verified_certificates ?? 0,
      trend: 'Audited',
      TrendIcon: Flame,
      subtitle: 'Faculty-verified credentials',
      progress: 85,
    },
    {
      key: 'evidence',
      href: '/evidence',
      theme: KPI_THEMES.purple,
      label: 'Pending Evidence',
      Icon: FileCheck,
      value: data.pending_evidence ?? 0,
      trend: 'Review Queue',
      TrendIcon: null,
      subtitle: 'Awaiting faculty verification',
      progress: data.pending_evidence > 0 ? 60 : 100,
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in pb-12">
      {/* Toast Notification */}
      {syncToast && (
        <div className="fixed bottom-6 right-6 z-50 popover-surface text-foreground px-4 py-3 rounded-xl flex items-center gap-2.5 text-xs animate-slide-in">
          <div className="w-6 h-6 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shrink-0">
            <Zap className="w-3.5 h-3.5" />
          </div>
          <span className="font-medium">{syncToast}</span>
        </div>
      )}

      {/* Executive Accreditation Modal */}
      <ExecutiveReportModal open={reportOpen} onClose={() => setReportOpen(false)} metrics={data} />

      {/* Clean Executive Hero Banner */}
      <div className="relative overflow-hidden glass-card p-6 sm:p-7">
        <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-primary/60 to-transparent pointer-events-none" />
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-16 w-64 h-64 bg-emerald-500/[0.06] rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 border border-primary/25 text-primary text-[11px] font-mono font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                Academic Year 2026–27
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400 text-[11px] font-mono font-semibold">
                Sync SLA: {syncRate}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight heading-gradient">
              Welcome back, {user?.display_name?.split(' ')[0] || 'Department'}
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed">
              Skill monitoring, CTF problem-solving telemetry, and evidence verification for the Department of CSE (Cyber Security).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleTriggerSync}
              disabled={isSyncing}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-background/90 hover:bg-accent dark:bg-slate-800/90 dark:hover:bg-slate-700/80 border border-border dark:border-white/10 text-foreground dark:text-white text-xs font-semibold transition-all shadow-sm disabled:opacity-60"
            >
              <RefreshCw className={cn('w-3.5 h-3.5 text-primary', isSyncing && 'animate-spin')} />
              {isSyncing ? 'Refreshing...' : 'Refresh Sync'}
            </button>
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-background/90 hover:bg-accent dark:bg-slate-800/90 dark:hover:bg-slate-700/80 border border-border dark:border-white/10 text-foreground dark:text-white text-xs font-semibold transition-all shadow-sm"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Accreditation Dossier
            </button>
            <Link
              to="/students"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold transition-all shadow-md shadow-primary/20"
            >
              <Users className="w-3.5 h-3.5" />
              Student Directory
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* 4 Symmetrical KPI Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {kpiCards.map(({ key, href, theme, label, Icon, value, trend, TrendIcon, subtitle, progress }) => (
          <button
            key={key}
            type="button"
            onClick={() => navigate(href)}
            className={cn('stat-card flex flex-col justify-between gap-4 group text-left w-full', theme.card)}
          >
            <div className={cn('absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r opacity-70 group-hover:opacity-100 transition-opacity', theme.bar)} />
            <div className="flex items-start justify-between gap-3 w-full">
              <div className="space-y-1">
                <span className={cn('text-[11px] font-bold uppercase tracking-wider font-mono block', theme.title)}>
                  {label}
                </span>
                <div className="flex items-baseline gap-2 pt-1">
                  <p className="text-3xl font-extrabold text-foreground dark:text-white tabular-nums tracking-tight font-mono">
                    {value}
                  </p>
                  <span className={cn('text-[11px] font-semibold flex items-center gap-0.5 font-mono', theme.trend)}>
                    {TrendIcon && <TrendIcon className="w-3 h-3" />}
                    {trend}
                  </span>
                </div>
              </div>
              <div className={cn('w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105', theme.iconBox)}>
                <Icon className="w-4 h-4" />
              </div>
            </div>

            <div className="space-y-2 w-full">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground dark:text-slate-300 truncate">{subtitle}</p>
                <span className="text-[10px] font-mono font-semibold text-muted-foreground shrink-0">{progress}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800/80 overflow-hidden">
                <div
                  className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-700', theme.bar)}
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Row 2: Weekly Telemetry Area Chart + Live Ingestion Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Telemetry Area Chart */}
        <div className="lg:col-span-2 glass-card p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-3.5 border-b border-border dark:border-white/[0.06]">
            <div>
              <h2 className="section-title flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Weekly Problem Solving &amp; CTF Telemetry
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Aggregated student solves and points across LeetCode, TryHackMe, and HTB.
              </p>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-muted-foreground">
                <span className="w-2 h-2 rounded-full bg-[#3154f5]" />
                Points
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-muted-foreground">
                <span className="w-2 h-2 rounded-full bg-[#10b981]" />
                Solves
              </span>
              <span className="text-xs font-mono font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-lg border border-primary/25 shrink-0">
                +38% vs prev week
              </span>
            </div>
          </div>

          <div className="pt-1">
            <ResponsiveContainer width="100%" height={270}>
              <AreaChart data={WEEKLY_TELEMETRY} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="cyanArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f6ef7" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#4f6ef7" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="emeraldArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/60 dark:stroke-white/10" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    background: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: 12,
                    fontSize: 12,
                    color: 'hsl(var(--foreground))',
                    boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.2)',
                  }}
                />
                <Area type="monotone" dataKey="points" name="Points" stroke="#3154f5" strokeWidth={2.25} fillOpacity={1} fill="url(#cyanArea)" />
                <Area type="monotone" dataKey="problems" name="Problems Solved" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#emeraldArea)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Live Ingestion Stream */}
        <div className="glass-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between pb-3.5 border-b border-border dark:border-white/[0.06]">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <h2 className="section-title">Live Ingestion Stream</h2>
            </div>
            <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full font-bold">
              LIVE
            </span>
          </div>

          <div className="space-y-2.5 flex-1">
            {LIVE_FEED.map((feed) => (
              <div
                key={feed.id}
                className="p-3 rounded-xl bg-muted/45 dark:bg-slate-900/60 border border-border/80 dark:border-white/[0.06] hover:border-primary/35 transition-colors space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-foreground truncate">{feed.student}</span>
                  <span className={cn('text-[10px] font-mono px-2 py-0.5 rounded-full border font-semibold shrink-0', feed.color)}>
                    {feed.pts}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground dark:text-slate-300 truncate">{feed.action}</p>
                <div className="flex items-center justify-between text-[10px] text-muted-foreground/80 font-mono">
                  <span>{feed.platform}</span>
                  <span>{feed.time}</span>
                </div>
              </div>
            ))}
          </div>

          <Link
            to="/evidence"
            className="w-full py-2.5 px-3 rounded-xl bg-secondary hover:bg-accent dark:bg-slate-800/80 dark:hover:bg-slate-700 border border-border text-foreground text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            Open Verification Queue <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Row 3: Competency Skill Domains + Student Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department Skill Domains Matrix */}
        <div className="glass-card p-6 space-y-5">
          <div className="pb-3.5 border-b border-border dark:border-white/[0.06]">
            <h2 className="section-title flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              Department Skill Domain Competency
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Benchmarked against NAAC Criterion 2 &amp; NBA Programme Outcomes.
            </p>
          </div>

          <div className="space-y-4">
            {SKILL_DOMAINS.map((domain) => (
              <div key={domain.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="text-foreground font-medium">{domain.name}</span>
                  <span className={cn('font-mono font-bold shrink-0', domain.text)}>{domain.score}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-900 border border-border/60 dark:border-white/[0.05] overflow-hidden">
                  <div
                    className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-700', domain.color)}
                    style={{ width: `${domain.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Student Hall of Fame & Leaderboard */}
        <div className="glass-card p-6 space-y-5">
          <div className="flex items-center justify-between pb-3.5 border-b border-border dark:border-white/[0.06]">
            <div>
              <h2 className="section-title flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                Student Cyber Leaderboard
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Top performing students ranked by cross-platform score.
              </p>
            </div>
            <Link to="/students" className="text-xs text-primary font-semibold hover:underline flex items-center gap-1 font-mono shrink-0">
              All Students <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {TOP_STUDENTS.map((st) => (
              <button
                type="button"
                key={st.rank}
                onClick={() => navigate('/students')}
                className="w-full text-left p-3 rounded-xl bg-muted/45 dark:bg-slate-900/60 border border-border/80 dark:border-white/[0.06] hover:border-primary/40 transition-colors flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={cn('w-8 h-8 rounded-lg border flex items-center justify-center font-mono font-extrabold text-xs shrink-0', st.ring)}>
                    #{st.rank}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">{st.name}</p>
                    <p className="text-[11px] text-muted-foreground font-mono truncate">
                      {st.reg} • <span className="text-cyan-700 dark:text-cyan-300 font-medium">{st.badge}</span>
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-mono text-xs font-extrabold text-foreground">{st.score}</p>
                  <span className="inline-block text-[10px] font-mono px-2 py-0.5 rounded bg-secondary dark:bg-white/5 border border-border/60 dark:border-transparent text-secondary-foreground dark:text-slate-300 font-semibold uppercase">
                    {st.tag}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
