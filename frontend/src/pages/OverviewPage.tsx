// HOD / Admin / Staff dashboard overview — Clean Executive Cyber Intelligence Command Center
import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users, Award, FileCheck, Globe, TrendingUp,
  AlertCircle, RefreshCw, ArrowRight,
  FileText, Zap, Cpu, Flame, Shield, KeyRound,
  Cloud, Crown, BarChart3, Target, ArrowUpRight, Sparkles
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis,
  PolarRadiusAxis, Radar, Legend
} from 'recharts';
import api from '@/lib/api';
import type { DepartmentSettings, OverviewMetrics } from '@/types';
import { useAuth } from '@/features/auth/AuthContext';
import { cn, getInitials } from '@/lib/utils';
import { useSEO } from '@/hooks/useSEO';
import { ExecutiveReportModal } from '@/components/analytics/ExecutiveReportModal';
import { PageLoadingState } from '@/components/ui/LoadingState';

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
const NBA_TARGET_PCT = 75;

const SKILL_DOMAINS = [
  {
    id: 'web',
    shortLabel: 'Web / OWASP',
    name: 'Web Application Security (OWASP Top 10)',
    poTag: 'PO1 • CO2',
    score: 92,
    target: NBA_TARGET_PCT,
    delta: '+5.4%',
    positive: true,
    Icon: Globe,
    color: 'from-indigo-600 to-blue-500',
    iconBox: 'bg-indigo-500/15 border-indigo-500/25 text-indigo-600 dark:text-indigo-300',
    text: 'text-indigo-700 dark:text-indigo-300',
  },
  {
    id: 'net',
    shortLabel: 'NetPen / AD',
    name: 'Network Penetration & Active Directory',
    poTag: 'PO3 • CO4',
    score: 78,
    target: NBA_TARGET_PCT,
    delta: '+3.1%',
    positive: true,
    Icon: Shield,
    color: 'from-emerald-500 to-teal-500',
    iconBox: 'bg-emerald-500/15 border-emerald-500/25 text-emerald-600 dark:text-emerald-400',
    text: 'text-emerald-700 dark:text-emerald-400',
  },
  {
    id: 'crypto',
    shortLabel: 'Crypto',
    name: 'Applied Cryptography & Hash Analysis',
    poTag: 'PO2 • CO3',
    score: 84,
    target: NBA_TARGET_PCT,
    delta: '+4.8%',
    positive: true,
    Icon: KeyRound,
    color: 'from-amber-500 to-orange-500',
    iconBox: 'bg-amber-500/15 border-amber-500/25 text-amber-600 dark:text-amber-400',
    text: 'text-amber-700 dark:text-amber-400',
  },
  {
    id: 'binary',
    shortLabel: 'Binary / RE',
    name: 'Binary Exploitation & Reverse Engineering',
    poTag: 'PO5 • CO5',
    score: 66,
    target: NBA_TARGET_PCT,
    delta: '-1.2%',
    positive: false,
    Icon: Cpu,
    color: 'from-purple-500 to-indigo-500',
    iconBox: 'bg-purple-500/15 border-purple-500/25 text-purple-600 dark:text-purple-400',
    text: 'text-purple-700 dark:text-purple-400',
  },
  {
    id: 'cloud',
    shortLabel: 'Cloud / API',
    name: 'Cloud Infrastructure & API Hardening',
    poTag: 'PO4 • CO6',
    score: 89,
    target: NBA_TARGET_PCT,
    delta: '+6.2%',
    positive: true,
    Icon: Cloud,
    color: 'from-blue-500 to-cyan-500',
    iconBox: 'bg-blue-500/15 border-blue-500/25 text-blue-600 dark:text-blue-300',
    text: 'text-blue-700 dark:text-blue-300',
  },
];

type LeaderboardScope = 'overall' | 'tryhackme' | 'leetcode' | 'certs';

// Top student performers
const TOP_STUDENTS = [
  {
    name: 'Dharun Kumar S',
    reg: '731622CSR021',
    points: 4820,
    score: '4,820 pts',
    thmRank: 99,
    lcSolved: 195,
    certsCount: 4,
    streak: '18d streak',
    badge: 'Top 1% TryHackMe',
    tag: 'Gold',
    avatarBg: 'from-amber-500/25 to-orange-500/10 border-amber-500/40 text-amber-700 dark:text-amber-300',
    ring: 'border-amber-500/45 bg-amber-500/15 text-amber-700 dark:text-amber-300',
    pill: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    bar: 'from-amber-500 to-orange-500',
  },
  {
    name: 'Dinesh Karthik M',
    reg: '731622CSR028',
    points: 4110,
    score: '4,110 pts',
    thmRank: 84,
    lcSolved: 280,
    certsCount: 3,
    streak: '14d streak',
    badge: '280 LeetCode Solved',
    tag: 'Silver',
    avatarBg: 'from-slate-400/25 to-slate-500/10 border-slate-400/40 text-slate-700 dark:text-slate-200',
    ring: 'border-slate-400/45 bg-slate-500/15 text-slate-700 dark:text-slate-200',
    pill: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-400/30',
    bar: 'from-slate-400 to-slate-500',
  },
  {
    name: 'Harini V',
    reg: '731622CSR039',
    points: 3450,
    score: '3,450 pts',
    thmRank: 86,
    lcSolved: 164,
    certsCount: 5,
    streak: '11d streak',
    badge: '5 Verified Certs',
    tag: 'Bronze',
    avatarBg: 'from-orange-500/20 to-amber-600/10 border-orange-500/40 text-orange-700 dark:text-orange-300',
    ring: 'border-orange-500/45 bg-orange-500/15 text-orange-700 dark:text-orange-300',
    pill: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
    bar: 'from-orange-500 to-amber-500',
  },
  {
    name: 'Arunmozhi Varman M',
    reg: '731621CSR008',
    points: 3120,
    score: '3,120 pts',
    thmRank: 91,
    lcSolved: 142,
    certsCount: 4,
    streak: '9d streak',
    badge: 'CEH Certified',
    tag: 'Top Tier',
    avatarBg: 'from-cyan-500/20 to-blue-500/10 border-cyan-500/40 text-cyan-700 dark:text-cyan-300',
    ring: 'border-cyan-500/45 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
    pill: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
    bar: 'from-cyan-500 to-blue-500',
  },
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
  const [competencyView, setCompetencyView] = useState<'bars' | 'radar'>('bars');
  const [selectedDomainId, setSelectedDomainId] = useState<string | null>(null);
  const [leaderboardScope, setLeaderboardScope] = useState<LeaderboardScope>('overall');

  const { data: deptSettings } = useQuery<DepartmentSettings>({
    queryKey: ['department-settings'],
    queryFn: async () => (await api.get<DepartmentSettings>('/settings/department')).data,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const compositeCompetency = useMemo(
    () => (SKILL_DOMAINS.reduce((acc, d) => acc + d.score, 0) / SKILL_DOMAINS.length).toFixed(1),
    []
  );

  const domainsPassingCount = useMemo(
    () => SKILL_DOMAINS.filter((d) => d.score >= d.target).length,
    []
  );

  const rankedStudents = useMemo(() => {
    const list = [...TOP_STUDENTS];
    if (leaderboardScope === 'tryhackme') {
      list.sort((a, b) => b.thmRank - a.thmRank);
    } else if (leaderboardScope === 'leetcode') {
      list.sort((a, b) => b.lcSolved - a.lcSolved);
    } else if (leaderboardScope === 'certs') {
      list.sort((a, b) => b.certsCount - a.certsCount || b.points - a.points);
    } else {
      list.sort((a, b) => b.points - a.points);
    }
    return list;
  }, [leaderboardScope]);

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
      <PageLoadingState
        title="Loading Executive Overview…"
        subtitle="Synchronizing department KPIs and platform telemetry"
        cards={4}
      />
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
      trend: 'Active Cohort',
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
    <div className="space-y-5 w-full animate-fade-in pb-6">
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

      {/* Executive Command Hero Banner */}
      <div className="executive-hero p-6 sm:p-7">
        <div className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-sky-400 via-[#4f75f5] to-emerald-400 pointer-events-none" />
        <div className="absolute -top-28 -right-20 w-96 h-96 bg-sky-400/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-16 w-72 h-72 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.08] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 dark:bg-sky-400/15 border border-primary/20 dark:border-sky-300/30 text-primary dark:text-sky-200 text-[11px] font-mono font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-primary dark:bg-sky-300" />
                Academic Year 2026–27
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-400/15 border border-emerald-500/25 dark:border-emerald-300/30 text-emerald-700 dark:text-emerald-200 text-[11px] font-mono font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-300" />
                Sync SLA: {syncRate}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground dark:text-white">
              Welcome back, {user?.display_name?.split(' ')[0] || 'Department'}
            </h1>
            <p className="text-sm text-muted-foreground dark:text-slate-200/85 max-w-2xl leading-relaxed">
              Skill monitoring, CTF problem-solving telemetry, and evidence verification for the Department of CSE (Cyber Security).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleTriggerSync}
              disabled={isSyncing}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/90 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-border dark:border-white/20 text-foreground dark:text-white text-xs font-semibold transition-all shadow-sm backdrop-blur-sm disabled:opacity-60"
            >
              <RefreshCw className={cn('w-3.5 h-3.5 text-primary dark:text-sky-300', isSyncing && 'animate-spin')} />
              {isSyncing ? 'Refreshing...' : 'Refresh Sync'}
            </button>
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/90 hover:bg-white dark:bg-white/10 dark:hover:bg-white/20 border border-border dark:border-white/20 text-foreground dark:text-white text-xs font-semibold transition-all shadow-sm backdrop-blur-sm"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" />
              Accreditation Dossier
            </button>
            <Link
              to="/students"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary/90 dark:bg-white dark:hover:bg-sky-50 text-white dark:text-[#0f1d45] text-xs font-extrabold transition-all shadow-lg shadow-primary/20 dark:shadow-black/25"
            >
              <Users className="w-3.5 h-3.5 text-white dark:text-[#2046ea]" />
              Student Directory
              <ArrowRight className="w-3.5 h-3.5 text-white dark:text-[#2046ea]" />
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
            <div className={cn('absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r opacity-90 group-hover:opacity-100 transition-opacity', theme.bar)} />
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
                <YAxis yAxisId="points" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                <YAxis yAxisId="problems" orientation="right" hide />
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
                <Area yAxisId="points" type="monotone" dataKey="points" name="Points" stroke="#3154f5" strokeWidth={2.25} fillOpacity={1} fill="url(#cyanArea)" />
                <Area yAxisId="problems" type="monotone" dataKey="problems" name="Problems Solved" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#emeraldArea)" />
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
        <div className="glass-card p-6 flex flex-col justify-between gap-5 relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-indigo-500/60 via-cyan-500/60 to-emerald-500/60 pointer-events-none" />

          <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-border dark:border-white/[0.06]">
            <div>
              <h2 className="section-title flex items-center gap-2">
                <Cpu className="w-4 h-4 text-primary" />
                Department Skill Domain Competency
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                Benchmarked against NAAC Criterion 2 &amp; NBA Programme Outcomes (75% target).
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/25 text-primary text-[11px] font-mono font-bold">
                <Target className="w-3 h-3" />
                {compositeCompetency}% Avg
              </span>
              <div className="inline-flex items-center p-0.5 rounded-xl bg-muted/60 border border-border/80 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setCompetencyView('bars')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg transition-all inline-flex items-center gap-1',
                    competencyView === 'bars'
                      ? 'bg-card text-foreground shadow-sm border border-border/80'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <BarChart3 className="w-3 h-3" />
                  Matrix
                </button>
                <button
                  type="button"
                  onClick={() => setCompetencyView('radar')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg transition-all inline-flex items-center gap-1',
                    competencyView === 'radar'
                      ? 'bg-card text-foreground shadow-sm border border-border/80'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Sparkles className="w-3 h-3" />
                  Radar
                </button>
              </div>
            </div>
          </div>

          {competencyView === 'bars' ? (
            <div className="space-y-3 flex-1">
              {SKILL_DOMAINS.map((domain) => {
                const DomainIcon = domain.Icon;
                const totalStudents = Math.max(data.total_active_students || 0, 1);
                const proficientCount = Math.round((domain.score / 100) * totalStudents);
                const gap = domain.score - domain.target;
                const isSelected = selectedDomainId === domain.id;

                return (
                  <button
                    key={domain.id}
                    type="button"
                    onClick={() => setSelectedDomainId(isSelected ? null : domain.id)}
                    className={cn(
                      'w-full text-left p-3 rounded-xl border transition-all duration-150 space-y-2',
                      isSelected
                        ? 'bg-primary/[0.05] dark:bg-primary/10 border-primary/40 shadow-sm'
                        : 'bg-muted/35 dark:bg-slate-900/50 border-border/75 dark:border-white/[0.06] hover:border-primary/35 hover:bg-muted/55'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={cn('w-7 h-7 rounded-lg border flex items-center justify-center shrink-0', domain.iconBox)}>
                          <DomainIcon className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold text-foreground truncate">{domain.name}</span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-background/80 border border-border/70 text-muted-foreground shrink-0">
                              {domain.poTag}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={cn(
                            'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md border',
                            domain.positive
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25'
                              : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25'
                          )}
                        >
                          {domain.delta}
                        </span>
                        <span className={cn('font-mono text-xs font-extrabold tabular-nums w-9 text-right', domain.text)}>
                          {domain.score}%
                        </span>
                      </div>
                    </div>

                    {/* Progress track with NBA 75% benchmark line */}
                    <div className="relative w-full h-2 rounded-full bg-slate-200 dark:bg-slate-900 border border-border/60 dark:border-white/[0.05] overflow-visible">
                      <div
                        className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-700', domain.color)}
                        style={{ width: `${domain.score}%` }}
                      />
                      <span
                        title={`NBA Benchmark Target: ${domain.target}%`}
                        className="absolute -top-0.5 -bottom-0.5 w-[2px] bg-foreground/45 dark:bg-white/60 rounded-full"
                        style={{ left: `${domain.target}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                      <span>
                        {proficientCount} / {totalStudents} students proficient
                      </span>
                      <span className={gap >= 0 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-amber-600 dark:text-amber-400 font-semibold'}>
                        {gap >= 0 ? `+${gap}% above ${domain.target}% target` : `${Math.abs(gap)}% below target • Focus area`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-center">
              <ResponsiveContainer width="100%" height={305}>
                <RadarChart cx="50%" cy="50%" outerRadius="74%" data={SKILL_DOMAINS}>
                  <PolarGrid className="stroke-border/70 dark:stroke-white/10" />
                  <PolarAngleAxis
                    dataKey="shortLabel"
                    tick={{ fontSize: 11, fill: 'currentColor' }}
                    className="text-muted-foreground font-mono"
                  />
                  <PolarRadiusAxis
                    angle={90}
                    domain={[0, 100]}
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    axisLine={false}
                  />
                  <Radar
                    name="Cohort Competency (%)"
                    dataKey="score"
                    stroke="#3154f5"
                    fill="#4f6ef7"
                    fillOpacity={0.28}
                    strokeWidth={2}
                  />
                  <Radar
                    name="NBA Target (75%)"
                    dataKey="target"
                    stroke="#10b981"
                    fill="#10b981"
                    fillOpacity={0.08}
                    strokeDasharray="4 4"
                    strokeWidth={1.75}
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: 12,
                      fontSize: 12,
                      color: 'hsl(var(--foreground))',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="pt-3 border-t border-border/70 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2 font-mono text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 font-semibold">
                {domainsPassingCount}/{SKILL_DOMAINS.length} Above Benchmark
              </span>
              <span className="hidden sm:inline text-muted-foreground/80">
                Vertical marker = {NBA_TARGET_PCT}% PO threshold
              </span>
            </div>
            <Link
              to="/analytics"
              className="text-primary font-semibold hover:underline inline-flex items-center gap-1 font-mono"
            >
              Outcome Analytics <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Student Hall of Fame & Leaderboard */}
        <div className="glass-card p-6 flex flex-col justify-between gap-5 relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-amber-500/70 via-orange-500/60 to-cyan-500/60 pointer-events-none" />

          <div className="space-y-3.5 pb-3.5 border-b border-border dark:border-white/[0.06]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="section-title flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                  Student Cyber Leaderboard
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Top performing {deptSettings?.dept_code || 'CSE-CS'} students ranked by cross-platform telemetry.
                </p>
              </div>
              <Link
                to="/students"
                className="text-xs text-primary font-semibold hover:underline flex items-center gap-1 font-mono shrink-0"
              >
                All Students <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Scope Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'overall', label: 'Overall Score' },
                  { id: 'tryhackme', label: 'TryHackMe' },
                  { id: 'leetcode', label: 'LeetCode' },
                  { id: 'certs', label: 'Verified Certs' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLeaderboardScope(tab.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all border',
                    leaderboardScope === tab.id
                      ? 'bg-primary/15 text-primary border-primary/35 shadow-sm'
                      : 'bg-muted/40 text-muted-foreground border-border/70 hover:text-foreground hover:bg-muted/70'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 flex-1">
            {rankedStudents.map((st, idx) => {
              const rank = idx + 1;
              const isLeader = rank === 1;
              const maxPoints = rankedStudents[0].points;
              const metricValue =
                leaderboardScope === 'tryhackme'
                  ? `Top ${100 - st.thmRank}% THM`
                  : leaderboardScope === 'leetcode'
                    ? `${st.lcSolved} solved`
                    : leaderboardScope === 'certs'
                      ? `${st.certsCount} certs`
                      : st.score;
              const fillPct =
                leaderboardScope === 'tryhackme'
                  ? st.thmRank
                  : leaderboardScope === 'leetcode'
                    ? Math.round((st.lcSolved / Math.max(rankedStudents[0].lcSolved, 1)) * 100)
                    : leaderboardScope === 'certs'
                      ? Math.round((st.certsCount / Math.max(rankedStudents[0].certsCount, 1)) * 100)
                      : Math.round((st.points / Math.max(maxPoints, 1)) * 100);

              return (
                <button
                  type="button"
                  key={st.reg}
                  onClick={() => navigate('/students')}
                  className={cn(
                    'w-full text-left rounded-xl border transition-all duration-150 group',
                    isLeader
                      ? 'p-4 bg-gradient-to-br from-amber-500/[0.10] via-amber-500/[0.04] to-transparent border-amber-500/35 hover:border-amber-500/60 shadow-sm'
                      : 'p-3 bg-muted/40 dark:bg-slate-900/55 border-border/80 dark:border-white/[0.06] hover:border-primary/40 hover:bg-muted/65'
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={cn(
                          'relative w-9 h-9 rounded-xl border bg-gradient-to-br flex items-center justify-center font-bold text-xs shrink-0',
                          st.avatarBg
                        )}
                      >
                        {getInitials(st.name)}
                        <span
                          className={cn(
                            'absolute -top-1.5 -left-1.5 w-4 h-4 rounded-md border flex items-center justify-center text-[9px] font-mono font-extrabold shadow-sm',
                            st.ring
                          )}
                        >
                          {isLeader ? <Crown className="w-2.5 h-2.5" /> : rank}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-xs font-bold text-foreground truncate">{st.name}</p>
                          <span className={cn('text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded border shrink-0', st.pill)}>
                            {isLeader ? `#1 ${st.tag}` : `#${rank} ${st.tag}`}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground font-mono mt-0.5 truncate">
                          <span>{st.reg}</span>
                          <span>•</span>
                          <span className="text-primary font-medium truncate">{st.badge}</span>
                          <span className="hidden sm:inline">•</span>
                          <span className="hidden sm:inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                            <Flame className="w-3 h-3" />
                            {st.streak}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <p className="font-mono text-xs sm:text-sm font-extrabold text-foreground tabular-nums">
                          {metricValue}
                        </p>
                        <p className="text-[10px] font-mono text-muted-foreground tabular-nums">
                          {st.certsCount} certs • {st.lcSolved} LC
                        </p>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-muted-foreground/60 group-hover:text-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </div>
                  </div>

                  {/* Proportional standing bar */}
                  <div className="mt-2.5 w-full h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800/80 overflow-hidden">
                    <div
                      className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-500', st.bar)}
                      style={{ width: `${Math.max(12, fillPct)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-border/70 dark:border-white/[0.06] flex items-center justify-between text-[11px] text-muted-foreground font-mono">
            <span>Weighted: CTF Rooms + LeetCode + Verified Certs</span>
            <Link to="/platforms" className="text-primary font-semibold hover:underline inline-flex items-center gap-1">
              Sync Connectors <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
