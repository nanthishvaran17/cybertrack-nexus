// Login page — CyberTrack Nexus Institutional Access (Desktop & Mobile Responsive)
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
  Users,
  BarChart3,
  CheckCircle2,
  Award,
  TrendingUp,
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
  { name: 'TryHackMe', dot: 'bg-rose-400' },
  { name: 'Hack The Box', dot: 'bg-emerald-400' },
  { name: 'PortSwigger', dot: 'bg-amber-400' },
  { name: 'Cisco NetAcad', dot: 'bg-sky-400' },
] as const;

const PREVIEW_ROWS = [
  {
    label: 'TryHackMe & HTB Lab Sync',
    detail: 'Room streaks and challenge scores updated automatically',
    status: 'Synced',
    statusColor: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20',
  },
  {
    label: 'Student Certificate Verification',
    detail: 'Faculty mentor review queue with approval history',
    status: 'Reviewed',
    statusColor: 'text-sky-300 bg-sky-500/10 border-sky-500/20',
  },
  {
    label: 'Batch Readiness Summary',
    detail: 'Department-wide skill index for HOD oversight',
    status: 'Active',
    statusColor: 'text-indigo-300 bg-indigo-500/10 border-indigo-500/20',
  },
] as const;

export default function LoginPage() {
  useSEO({
    title: 'Sign In | CyberTrack Nexus',
    description: 'Sign in to CyberTrack Nexus for Nandha Engineering College.',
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
        'Authentication failed. Please check your credentials and try again.';
      setApiError(message);
    }
  };

  return (
    <div className="login-surface h-[100dvh] w-full overflow-y-auto overflow-x-hidden bg-[#eef2f7] text-slate-900">
      <div className="min-h-full lg:grid lg:grid-cols-12">
        {/* ── Left Brand & Product Preview Column (Desktop) ─────────────────── */}
        <aside className="hidden lg:flex lg:col-span-6 relative flex-col justify-between bg-[#071021] text-slate-100 p-10 xl:p-14 overflow-hidden">
          {/* Architectural Background Grid & Subtle Ambient Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(rgba(148, 163, 184, 0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.12) 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -left-24 w-[460px] h-[460px] rounded-full bg-[#3154f5]/20 blur-[130px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 right-0 w-[400px] h-[400px] rounded-full bg-sky-500/10 blur-[130px]"
          />

          {/* Top Institutional Lockup */}
          <div className="relative z-10 flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#3154f5] shadow-lg shadow-[#3154f5]/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-white">
                CyberTrack Nexus
              </div>
              <div className="text-xs text-slate-300">
                Nandha Engineering College (Autonomous)
              </div>
            </div>
          </div>

          {/* Center Product Showcase */}
          <div className="relative z-10 my-auto py-8 max-w-xl space-y-7">
            <div className="space-y-3">
              <h2 className="text-3xl xl:text-[34px] font-bold tracking-tight text-white leading-[1.18]">
                Student cyber readiness, verified at a glance.
              </h2>
              <p className="text-sm xl:text-[15px] text-slate-300 leading-relaxed">
                Bring hands-on lab telemetry, faculty certificate approvals, and department-wide
                placement insights together in one structured portal for HODs and mentors.
              </p>
            </div>

            {/* Product Preview Frame */}
            <div className="rounded-2xl bg-[#0d172c]/90 border border-white/10 shadow-2xl overflow-hidden">
              {/* Preview Top Bar */}
              <div className="px-5 py-3.5 bg-white/[0.03] border-b border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-sky-400" />
                  <span className="text-xs font-semibold text-white">
                    Department Intelligence Snapshot
                  </span>
                </div>
                <span className="text-[11px] font-medium text-slate-300">
                  HOD &amp; Mentor View
                </span>
              </div>

              {/* Preview Metric Row */}
              <div className="grid grid-cols-3 divide-x divide-white/10 border-b border-white/10">
                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-300">
                    <span>Lab Progress</span>
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div className="text-lg font-bold text-white">87%</div>
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full w-[87%] rounded-full bg-gradient-to-r from-[#3154f5] to-sky-400" />
                  </div>
                </div>

                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-300">
                    <span>Verified Certs</span>
                    <Award className="w-3.5 h-3.5 text-amber-400" />
                  </div>
                  <div className="text-lg font-bold text-white">340+</div>
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full w-[76%] rounded-full bg-emerald-400" />
                  </div>
                </div>

                <div className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-300">
                    <span>Mentor Coverage</span>
                    <Users className="w-3.5 h-3.5 text-sky-400" />
                  </div>
                  <div className="text-lg font-bold text-white">100%</div>
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full w-full rounded-full bg-sky-400" />
                  </div>
                </div>
              </div>

              {/* Preview Workflow Rows */}
              <div className="divide-y divide-white/10">
                {PREVIEW_ROWS.map((row) => (
                  <div
                    key={row.label}
                    className="px-5 py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">
                          {row.label}
                        </div>
                        <div className="text-[11px] text-slate-300 truncate mt-0.5">
                          {row.detail}
                        </div>
                      </div>
                    </div>
                    <span
                      className={cn(
                        'text-[11px] font-medium px-2.5 py-0.5 rounded-md border shrink-0',
                        row.statusColor
                      )}
                    >
                      {row.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Single-Line Platform Bar */}
            <div className="flex flex-wrap items-center gap-2">
              {CONNECTED_PLATFORMS.map((platform) => (
                <span
                  key={platform.name}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/10 text-xs font-medium text-slate-200"
                >
                  <span className={cn('w-1.5 h-1.5 rounded-full', platform.dot)} />
                  {platform.name}
                </span>
              ))}
            </div>
          </div>

          <div />
        </aside>

        {/* ── Right Sign-In Column (Mobile + Desktop) ───────────────────────── */}
        <main className="lg:col-span-6 relative flex flex-col min-h-[100dvh] lg:min-h-full bg-[#eef2f7] overflow-hidden">
          {/* Subtle Architectural Backdrop on Desktop */}
          <div
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(circle at 80% 15%, rgba(49, 84, 245, 0.08), transparent 45%), radial-gradient(circle at 15% 85%, rgba(14, 165, 233, 0.07), transparent 45%), linear-gradient(rgba(15, 23, 42, 0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(15, 23, 42, 0.035) 1px, transparent 1px)',
              backgroundSize: '100% 100%, 100% 100%, 32px 32px, 32px 32px',
            }}
          />

          {/* Mobile Header Banner (Below lg) */}
          <div className="lg:hidden relative bg-[#071021] text-white px-5 pt-6 pb-11 overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-25"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(148, 163, 184, 0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.14) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            />
            <div className="relative z-10 max-w-[490px] mx-auto space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#3154f5] shadow-md flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="text-base font-bold tracking-tight text-white truncate">
                    CyberTrack Nexus
                  </div>
                  <div className="text-xs text-slate-300 truncate">
                    Nandha Engineering College (Autonomous)
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CONNECTED_PLATFORMS.map((platform) => (
                  <span
                    key={platform.name}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.06] border border-white/10 text-[11px] text-slate-200"
                  >
                    <span className={cn('w-1.5 h-1.5 rounded-full', platform.dot)} />
                    {platform.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Centered Sign-In Card + Copyright */}
          <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 -mt-6 lg:mt-0 sm:px-8 lg:px-10 relative z-20">
            <section className="w-full max-w-[490px] space-y-5">
              <div className="bg-white border border-slate-200/90 rounded-2xl shadow-[0_20px_50px_-14px_rgba(15,23,42,0.12),0_4px_16px_-4px_rgba(15,23,42,0.05)] overflow-hidden">
                <div className="p-6 sm:p-8 lg:p-9 space-y-6">
                  {/* Card Brand Mark & Heading */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#3154f5] text-white shadow-md shadow-[#3154f5]/20 flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-950 leading-tight">
                          CyberTrack Nexus
                        </div>
                        <div className="text-xs font-medium text-[#3154f5]">
                          Faculty &amp; HOD Portal
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-950">
                        Sign in to your account
                      </h1>
                      <p className="text-sm text-slate-700">
                        Enter your institutional email and password to open the dashboard.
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
                  <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                    {/* Email */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="email"
                        className="block text-sm font-semibold text-slate-800"
                      >
                        Institutional email
                      </label>
                      <div className="relative group">
                        <Mail className="w-4 h-4 text-slate-500 group-focus-within:text-[#3154f5] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="email"
                          type="email"
                          autoComplete="email"
                          inputMode="email"
                          {...register('email')}
                          aria-invalid={!!errors.email}
                          className={cn(
                            'w-full h-12 pl-10 pr-4 rounded-xl border text-base sm:text-sm transition-all',
                            'bg-slate-50/60 focus:bg-white text-slate-950 placeholder:text-slate-500',
                            'focus:outline-none focus:ring-4',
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
                    <div className="space-y-1.5">
                      <label
                        htmlFor="password"
                        className="block text-sm font-semibold text-slate-800"
                      >
                        Password
                      </label>
                      <div className="relative group">
                        <Lock className="w-4 h-4 text-slate-500 group-focus-within:text-[#3154f5] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="password"
                          type={showPw ? 'text' : 'password'}
                          autoComplete="current-password"
                          {...register('password')}
                          aria-invalid={!!errors.password}
                          className={cn(
                            'w-full h-12 pl-10 pr-12 rounded-xl border text-base sm:text-sm transition-all',
                            'bg-slate-50/60 focus:bg-white text-slate-950 placeholder:text-slate-500',
                            'focus:outline-none focus:ring-4',
                            errors.password
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15'
                              : 'border-slate-300 hover:border-slate-400 focus:border-[#3154f5] focus:ring-[#3154f5]/15'
                          )}
                          placeholder="Enter your password"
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

                    {/* Submit */}
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={cn(
                        'group w-full h-12 mt-2 flex items-center justify-center gap-2 px-4 rounded-xl',
                        'bg-[#3154f5] hover:bg-[#2545d8] active:bg-[#1e3bc2] text-white',
                        'text-sm font-semibold shadow-[0_10px_22px_-6px_rgba(49,84,245,0.45)] transition-all',
                        'disabled:opacity-90 disabled:cursor-wait'
                      )}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Signing in...</span>
                        </>
                      ) : (
                        <>
                          <span>Sign in</span>
                          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                        </>
                      )}
                    </button>
                  </form>
                </div>

                {/* Recessed Card Footer Band */}
                <div className="px-6 sm:px-8 lg:px-9 py-4 bg-slate-50/90 border-t border-slate-200/80 flex items-center justify-between gap-2 text-xs text-slate-700">
                  <span className="inline-flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#3154f5] shrink-0" />
                    <span>
                      Authorized <span className="font-semibold text-slate-900">@nandhaengg.edu.in</span> accounts only
                    </span>
                  </span>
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
