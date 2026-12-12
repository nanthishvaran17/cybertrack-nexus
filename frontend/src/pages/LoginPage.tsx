// Login page — CyberTrack Nexus Visual Institutional Access (Desktop & Mobile Responsive)
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ShieldCheck,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  Lock,
  Mail,
  ArrowRight,
  Activity,
  Award,
  CheckCircle2,
  Users,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { useSEO } from '@/hooks/useSEO';
import { cn } from '@/lib/utils';

const schema = z.object({
  email: z.string().email('Enter a valid institutional email address'),
  password: z.string().min(1, 'Password is required'),
});
type FormData = z.infer<typeof schema>;

const CONNECTED_PLATFORMS = [
  { name: 'TryHackMe', color: 'bg-rose-500' },
  { name: 'Hack The Box', color: 'bg-emerald-400' },
  { name: 'PortSwigger', color: 'bg-amber-400' },
  { name: 'Cisco NetAcad', color: 'bg-cyan-400' },
] as const;

const ROLE_HIGHLIGHTS = [
  {
    icon: BarChart3,
    title: 'For Head of Department',
    detail: 'Track department-wide skill growth, top performers, and placement readiness in one view.',
    accent: 'text-cyan-400 bg-cyan-500/15 border-cyan-400/25',
  },
  {
    icon: Users,
    title: 'For Faculty Mentors',
    detail: 'Monitor assigned students, verify submitted certificates quickly, and guide lab streaks.',
    accent: 'text-emerald-400 bg-emerald-500/15 border-emerald-400/25',
  },
] as const;

function OrbitalShieldVisual({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-dashed border-cyan-400/50 animate-orbit-slow"
        />
        <span
          aria-hidden="true"
          className="absolute inset-1 rounded-full bg-cyan-500/20 blur-md animate-pulse"
        />
        <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/25 to-blue-600/25 border border-cyan-400/40 flex items-center justify-center shadow-lg">
          <ShieldCheck className="w-5 h-5 text-cyan-300" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-44 h-44 xl:w-48 xl:h-48 flex items-center justify-center shrink-0 select-none">
      {/* Ambient core glow */}
      <div
        aria-hidden="true"
        className="absolute inset-4 rounded-full bg-cyan-500/20 blur-2xl animate-pulse"
      />

      {/* Outer slow rotating dashed ring with orbital node dots */}
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full border border-dashed border-cyan-400/35 animate-orbit-slow"
      >
        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.9)]" />
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
      </div>

      {/* Middle reverse-rotating arc ring */}
      <div
        aria-hidden="true"
        className="absolute inset-4 rounded-full border border-cyan-300/20 border-t-cyan-400/80 border-r-emerald-400/60 animate-orbit-reverse"
      />

      {/* Subtle radar sweep */}
      <div
        aria-hidden="true"
        className="absolute inset-6 rounded-full overflow-hidden opacity-40 animate-radar-sweep"
      >
        <div
          className="w-full h-full"
          style={{
            background:
              'conic-gradient(from 0deg, rgba(6, 182, 212, 0.45) 0deg, transparent 70deg, transparent 360deg)',
          }}
        />
      </div>

      {/* Inner floating shield emblem */}
      <div className="relative z-10 w-20 h-20 rounded-2xl bg-gradient-to-br from-slate-800/95 via-slate-900 to-slate-950 border border-cyan-400/45 shadow-[0_0_35px_rgba(6,182,212,0.28)] flex items-center justify-center animate-float-gentle">
        <ShieldCheck className="w-10 h-10 text-cyan-400" />
      </div>
    </div>
  );
}

export default function LoginPage() {
  useSEO({
    title: 'Sign In | CyberTrack Nexus',
    description:
      'Sign in to CyberTrack Nexus — Student Cyber Skill & Credential Intelligence Platform for Nandha Engineering College.',
    canonicalPath: '/login',
  });

  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPw, setShowPw] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setApiError(null);
    try {
      await login(data.email.trim(), data.password);
      navigate('/');
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        'Authentication failed. Please verify your credentials or network connection.';
      setApiError(message);
    }
  };

  return (
    <div className="login-surface h-[100dvh] w-full overflow-y-auto overflow-x-hidden bg-slate-50 text-slate-900">
      <div className="min-h-full lg:grid lg:grid-cols-12">
        {/* ── Left Visual Showcase (Desktop) ────────────────────────────────── */}
        <aside className="hidden lg:flex lg:col-span-6 relative flex-col justify-center bg-[#070913] text-slate-50 p-8 xl:p-12 overflow-hidden">
          {/* Layered Cyber Grid & Ambient Lighting */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'linear-gradient(rgba(56, 189, 248, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(56, 189, 248, 0.08) 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -left-24 w-[500px] h-[500px] rounded-full bg-cyan-500/20 blur-[130px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 right-0 w-[440px] h-[440px] rounded-full bg-indigo-500/15 blur-[130px]"
          />

          {/* Top Institutional Brand Bar */}
          <div className="relative z-10 flex items-center justify-between gap-4 mb-auto">
            <div className="flex items-center gap-3.5">
              <OrbitalShieldVisual compact />
              <div>
                <div className="text-base font-bold tracking-tight text-white">
                  CyberTrack Nexus
                </div>
                <div className="text-xs text-slate-300">
                  Nandha Engineering College (Autonomous)
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/25 text-emerald-300 text-xs font-medium">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
              </span>
              <span>Campus Portal Live</span>
            </div>
          </div>

          {/* Center Interactive Visual Showcase */}
          <div className="relative z-10 my-auto py-8 max-w-2xl space-y-6 animate-fade-in">
            {/* Hero Visual Card with Orbital Shield */}
            <div className="relative rounded-3xl bg-gradient-to-br from-white/[0.07] to-white/[0.02] border border-white/10 p-6 xl:p-8 backdrop-blur-md shadow-2xl overflow-hidden">
              <div className="flex flex-col xl:flex-row items-center gap-7">
                <OrbitalShieldVisual />

                <div className="space-y-3 text-center xl:text-left">
                  <div className="inline-flex items-center px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-[11px] font-semibold tracking-wide uppercase">
                    Academic Leadership &amp; Mentor Suite
                  </div>
                  <h2 className="text-2xl xl:text-3xl font-extrabold tracking-tight text-white leading-tight">
                    Complete Visibility Into Student Cyber Readiness
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Monitor hands-on lab progress, review verified certifications, and guide every
                    student toward top industry placements — built for HODs and Faculty Mentors.
                  </p>
                </div>
              </div>

              {/* Clean Impact Strip */}
              <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-950/60 border border-white/10 px-3.5 py-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                    <Activity className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Auto Sync</span>
                  </div>
                  <div className="text-sm font-bold text-white mt-1">4 Platforms</div>
                </div>
                <div className="rounded-xl bg-slate-950/60 border border-white/10 px-3.5 py-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Faculty Review</span>
                  </div>
                  <div className="text-sm font-bold text-white mt-1">1-Click Verify</div>
                </div>
                <div className="rounded-xl bg-slate-950/60 border border-white/10 px-3.5 py-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                    <Award className="w-3.5 h-3.5 text-amber-400" />
                    <span>HOD Analytics</span>
                  </div>
                  <div className="text-sm font-bold text-white mt-1">Placement Ready</div>
                </div>
              </div>
            </div>

            {/* HOD & Staff Role Value Cards */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              {ROLE_HIGHLIGHTS.map(({ icon: Icon, title, detail, accent }) => (
                <div
                  key={title}
                  className="flex items-start gap-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 p-4 transition-colors"
                >
                  <div
                    className={cn(
                      'w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5',
                      accent
                    )}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{title}</h3>
                    <p className="text-xs text-slate-300/90 mt-1 leading-relaxed">{detail}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Minimal Connected Platform Strip */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-medium text-slate-300 mr-1">
                Integrated Platforms:
              </span>
              {CONNECTED_PLATFORMS.map((platform) => (
                <span
                  key={platform.name}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-xs text-slate-200"
                >
                  <span className={cn('w-1.5 h-1.5 rounded-full', platform.color)} />
                  {platform.name}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-auto" />
        </aside>

        {/* ── Right Authentication Column (Mobile + Desktop) ────────────────── */}
        <main className="lg:col-span-6 relative flex flex-col min-h-[100dvh] lg:min-h-full bg-[#eef2f6] overflow-hidden">
          {/* Layered architectural backdrop & soft ambient highlights on desktop */}
          <div
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(circle at 85% 12%, rgba(6, 182, 212, 0.14), transparent 42%), radial-gradient(circle at 12% 88%, rgba(14, 165, 233, 0.10), transparent 42%), linear-gradient(rgba(15, 23, 42, 0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(15, 23, 42, 0.035) 1px, transparent 1px)',
              backgroundSize: '100% 100%, 100% 100%, 32px 32px, 32px 32px',
            }}
          />

          {/* Mobile Visual Hero Banner (Visible below lg) */}
          <div className="lg:hidden relative bg-[#040a17] text-white px-5 pt-6 pb-11 overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(56, 189, 248, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(56, 189, 248, 0.1) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 right-0 w-52 h-52 rounded-full bg-cyan-500/25 blur-3xl"
            />
            <div className="relative z-10 max-w-[500px] mx-auto space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <OrbitalShieldVisual compact />
                  <div className="min-w-0">
                    <div className="text-base font-bold tracking-tight text-white truncate">
                      CyberTrack Nexus
                    </div>
                    <div className="text-xs text-slate-300 truncate">
                      Nandha Engineering College
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[11px] font-medium shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Live
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CONNECTED_PLATFORMS.map((platform) => (
                  <span
                    key={platform.name}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/10 text-[11px] text-slate-200"
                  >
                    <span className={cn('w-1.5 h-1.5 rounded-full', platform.color)} />
                    {platform.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Form Wrapper + Copyright */}
          <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 -mt-6 lg:mt-0 sm:px-8 lg:px-10 relative z-20">
            <section className="w-full max-w-[500px] animate-fade-in space-y-5">
              {/* Top-Level Elevated Sign-In Card */}
              <div className="relative bg-white/95 backdrop-blur-xl border border-slate-200/90 rounded-3xl shadow-[0_28px_60px_-15px_rgba(2,6,23,0.14),0_4px_18px_-4px_rgba(2,6,23,0.06)] overflow-hidden">
                {/* Crisp Top Gradient Accent Edge */}
                <div
                  aria-hidden="true"
                  className="h-1.5 w-full bg-gradient-to-r from-[#3154f5] via-[#6366f1] to-[#10b981]"
                />

                <div className="p-6 sm:p-8 lg:p-10 space-y-7">
                  {/* Unified Top Row + Heading */}
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 text-white text-[11px] font-semibold tracking-wide uppercase shadow-sm">
                        <Lock className="w-3 h-3 text-cyan-400" />
                        Faculty &amp; HOD Portal
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        Verified Access
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h1 className="text-2xl sm:text-[28px] lg:text-[30px] font-extrabold tracking-tight text-slate-950 leading-tight">
                        Sign in to your account
                      </h1>
                      <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                        Access student analytics, mentee progress, and certificate reviews.
                      </p>
                    </div>
                  </div>

                  {/* Error Alert */}
                  {apiError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700"
                    >
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-600" />
                      <span>{apiError}</span>
                    </div>
                  )}

                  {/* Form */}
                  <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
                    {/* Email */}
                    <div className="space-y-2">
                      <label
                        htmlFor="email"
                        className="block text-xs font-bold uppercase tracking-wider text-slate-800"
                      >
                        Institutional Email
                      </label>
                      <div className="relative group">
                        <Mail className="w-4 h-4 text-slate-600 group-focus-within:text-[#3154f5] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="email"
                          type="email"
                          autoComplete="email"
                          inputMode="email"
                          {...register('email')}
                          aria-invalid={!!errors.email}
                          className={cn(
                            'w-full h-12 sm:h-[50px] pl-10 pr-4 rounded-xl border text-base sm:text-[15px] transition-all',
                            'bg-white text-slate-950 placeholder:text-slate-500',
                            'shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] focus:outline-none focus:ring-4',
                            errors.email
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15'
                              : 'border-slate-300 hover:border-slate-400 focus:border-[#3154f5] focus:ring-[#3154f5]/15'
                          )}
                          placeholder="name@nandhaengg.edu.in"
                        />
                      </div>
                      {errors.email && (
                        <p role="alert" className="text-xs font-medium text-red-600">
                          {errors.email.message}
                        </p>
                      )}
                    </div>

                    {/* Password */}
                    <div className="space-y-2">
                      <label
                        htmlFor="password"
                        className="block text-xs font-bold uppercase tracking-wider text-slate-800"
                      >
                        Security Passkey
                      </label>
                      <div className="relative group">
                        <Lock className="w-4 h-4 text-slate-600 group-focus-within:text-[#3154f5] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="password"
                          type={showPw ? 'text' : 'password'}
                          autoComplete="current-password"
                          {...register('password')}
                          aria-invalid={!!errors.password}
                          className={cn(
                            'w-full h-12 sm:h-[50px] pl-10 pr-12 rounded-xl border text-base sm:text-[15px] transition-all',
                            'bg-white text-slate-950 placeholder:text-slate-500',
                            'shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] focus:outline-none focus:ring-4',
                            errors.password
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15'
                              : 'border-slate-300 hover:border-slate-400 focus:border-[#3154f5] focus:ring-[#3154f5]/15'
                          )}
                          placeholder="Enter your passkey"
                        />
                        <button
                          type="button"
                          aria-label={showPw ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPw((v) => !v)}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 hover:text-slate-950 hover:bg-slate-100 transition-colors"
                        >
                          {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      {errors.password && (
                        <p role="alert" className="text-xs font-medium text-red-600">
                          {errors.password.message}
                        </p>
                      )}
                    </div>

                    {/* Primary Submit */}
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={cn(
                        'group relative overflow-hidden w-full h-12 sm:h-[50px] mt-2 flex items-center justify-center gap-2 px-4 rounded-xl',
                        'bg-gradient-to-r from-[#3154f5] via-[#4361ee] to-[#4f46e5] hover:from-[#2645d8] hover:via-[#3b52d9] hover:to-[#4338ca] active:scale-[0.99] text-white',
                        'text-[15px] font-semibold shadow-[0_12px_26px_-6px_rgba(49,84,245,0.48),inset_0_1px_0_rgba(255,255,255,0.22)] transition-all duration-150',
                        'disabled:opacity-80 disabled:cursor-wait'
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                      />
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Authenticating...</span>
                        </>
                      ) : (
                        <>
                          <span>Sign in to Workspace</span>
                          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                        </>
                      )}
                    </button>
                  </form>

                  {/* Clean Institutional Access Note */}
                  <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-2 text-xs text-slate-700">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <ShieldCheck className="w-4 h-4 text-[#3154f5] shrink-0" />
                      <span>Authorized @nandhaengg.edu.in accounts</span>
                    </span>
                    <span className="font-semibold text-slate-700 shrink-0">
                      Role-Based Access
                    </span>
                  </div>
                </div>
              </div>

              {/* Clean Institutional Copyright */}
              <p className="text-center text-xs font-medium text-slate-700">
                © {new Date().getFullYear()} Nandha Engineering College (Autonomous). All rights reserved.
              </p>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
