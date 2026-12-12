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
  'TryHackMe',
  'Hack The Box',
  'PortSwigger',
  'Cisco NetAcad',
] as const;

const WORKFLOW_ROWS = [
  {
    icon: BarChart3,
    title: 'Department Oversight (HOD)',
    detail: 'Track cohort lab activity, verified certifications, and placement readiness across batches.',
  },
  {
    icon: Users,
    title: 'Mentor Review (Faculty)',
    detail: 'Monitor assigned students, review uploaded evidence, and approve certificates in one place.',
  },
] as const;

function ShieldEmblem({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-dashed border-sky-400/40 animate-orbit-slow"
        />
        <div className="w-8 h-8 rounded-lg bg-slate-800/90 border border-slate-700 flex items-center justify-center">
          <ShieldCheck className="w-4 h-4 text-sky-400" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-20 h-20 flex items-center justify-center shrink-0 select-none">
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full border border-dashed border-sky-400/30 animate-orbit-slow"
      >
        <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-sky-400" />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-2 rounded-full border border-slate-700/80 border-t-sky-400/70 animate-orbit-reverse"
      />
      <div className="relative w-12 h-12 rounded-xl bg-slate-900 border border-slate-700/90 shadow-lg flex items-center justify-center animate-float-gentle">
        <ShieldCheck className="w-6 h-6 text-sky-400" />
      </div>
    </div>
  );
}

export default function LoginPage() {
  useSEO({
    title: 'Sign In | CyberTrack Nexus',
    description:
      'Sign in to CyberTrack Nexus for Nandha Engineering College.',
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
    <div className="login-surface h-[100dvh] w-full overflow-y-auto overflow-x-hidden bg-[#f3f5f8] text-slate-900">
      <div className="min-h-full lg:grid lg:grid-cols-12">
        {/* ── Left Institutional Overview (Desktop) ─────────────────────────── */}
        <aside className="hidden lg:flex lg:col-span-6 relative flex-col justify-between bg-[#081020] text-slate-100 p-10 xl:p-14 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(rgba(148, 163, 184, 0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.14) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 -left-24 w-[420px] h-[420px] rounded-full bg-blue-600/15 blur-[120px]"
          />

          {/* Top Lockup */}
          <div className="relative z-10 flex items-center gap-3">
            <ShieldEmblem compact />
            <div>
              <div className="text-base font-semibold tracking-tight text-white">
                CyberTrack Nexus
              </div>
              <div className="text-xs text-slate-300">
                Nandha Engineering College (Autonomous)
              </div>
            </div>
          </div>

          {/* Center Content */}
          <div className="relative z-10 my-auto py-8 max-w-xl space-y-8">
            <div className="flex items-center gap-5">
              <ShieldEmblem />
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                  Faculty &amp; Leadership Portal
                </p>
                <h2 className="text-2xl xl:text-3xl font-bold tracking-tight text-white leading-snug">
                  Student cybersecurity progress, verified in one place.
                </h2>
              </div>
            </div>

            <p className="text-sm xl:text-[15px] text-slate-300 leading-relaxed">
              Follow student lab activity, review submitted certificates, and monitor cohort
              readiness across batches without spreadsheets or manual follow-ups.
            </p>

            {/* Single Clean Surface with Hairline Dividers */}
            <div className="rounded-2xl bg-white/[0.04] border border-white/10 divide-y divide-white/10">
              {WORKFLOW_ROWS.map(({ icon: Icon, title, detail }) => (
                <div key={title} className="flex items-start gap-4 p-5">
                  <div className="w-9 h-9 rounded-lg bg-slate-800/90 border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4 text-sky-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{title}</h3>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">{detail}</p>
                  </div>
                </div>
              ))}

              <div className="px-5 py-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-300">
                <span className="text-slate-400 font-medium">Supported platforms:</span>
                {CONNECTED_PLATFORMS.map((platform) => (
                  <span
                    key={platform}
                    className="px-2.5 py-1 rounded-md bg-slate-900/80 border border-slate-700/80 text-slate-200 font-medium"
                  >
                    {platform}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div />
        </aside>

        {/* ── Right Sign-In Column (Mobile + Desktop) ───────────────────────── */}
        <main className="lg:col-span-6 relative flex flex-col min-h-[100dvh] lg:min-h-full bg-[#f3f5f8]">
          {/* Mobile Header (Below lg) */}
          <div className="lg:hidden bg-[#081020] text-white px-5 pt-6 pb-10">
            <div className="max-w-[460px] mx-auto flex items-center gap-3">
              <ShieldEmblem compact />
              <div className="min-w-0">
                <div className="text-base font-semibold tracking-tight text-white truncate">
                  CyberTrack Nexus
                </div>
                <div className="text-xs text-slate-300 truncate">
                  Nandha Engineering College (Autonomous)
                </div>
              </div>
            </div>
          </div>

          {/* Centered Form Card + Copyright */}
          <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 -mt-5 lg:mt-0 sm:px-8 lg:px-10">
            <section className="w-full max-w-[460px] space-y-5">
              <div className="bg-white border border-slate-200 rounded-2xl shadow-[0_8px_30px_rgba(15,23,42,0.07)] p-6 sm:p-8 lg:p-9 space-y-6">
                {/* Header */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#3154f5]">
                    Faculty &amp; HOD Sign In
                  </p>
                  <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-950">
                    Sign in to your account
                  </h1>
                  <p className="text-sm text-slate-700">
                    Use your institutional email and password to continue.
                  </p>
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
                      className="block text-sm font-medium text-slate-800"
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
                          'w-full h-11 sm:h-12 pl-10 pr-4 rounded-xl border text-base sm:text-sm transition-colors',
                          'bg-white text-slate-950 placeholder:text-slate-500',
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
                      className="block text-sm font-medium text-slate-800"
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
                          'w-full h-11 sm:h-12 pl-10 pr-12 rounded-xl border text-base sm:text-sm transition-colors',
                          'bg-white text-slate-950 placeholder:text-slate-500',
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
                      'w-full h-11 sm:h-12 mt-2 flex items-center justify-center gap-2 px-4 rounded-xl',
                      'bg-[#3154f5] hover:bg-[#2545d8] active:bg-[#1e3bc2] text-white',
                      'text-sm font-semibold shadow-sm transition-colors',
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
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>

                {/* Subtle Access Note */}
                <p className="pt-4 border-t border-slate-200 text-xs text-slate-700">
                  Authorized <span className="font-medium text-slate-900">@nandhaengg.edu.in</span> faculty and HOD accounts only.
                </p>
              </div>

              {/* Clean Institutional Copyright */}
              <p className="text-center text-xs text-slate-700">
                © {new Date().getFullYear()} Nandha Engineering College (Autonomous). All rights reserved.
              </p>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
