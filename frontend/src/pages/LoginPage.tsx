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

function AnimatedSecurityHub({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-dashed border-sky-400/50 animate-orbit-slow"
        />
        <div className="relative w-9 h-9 rounded-xl bg-[#3154f5] shadow-md shadow-[#3154f5]/30 flex items-center justify-center">
          <ShieldCheck className="w-5 h-5 text-white" />
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-60 h-60 xl:w-64 xl:h-64 mx-auto flex items-center justify-center select-none">
      {/* Soft radial core ambient glow */}
      <div
        aria-hidden="true"
        className="absolute inset-8 rounded-full bg-[#3154f5]/25 blur-3xl animate-pulse"
      />

      {/* Expanding concentric pulse rings */}
      <span
        aria-hidden="true"
        className="absolute inset-8 rounded-full border border-sky-400/35 animate-pulse-ring"
      />
      <span
        aria-hidden="true"
        className="absolute inset-8 rounded-full border border-[#3154f5]/40 animate-pulse-ring"
        style={{ animationDelay: '1.7s' }}
      />

      {/* Outer slow-orbiting track with glowing satellite nodes */}
      <div
        aria-hidden="true"
        className="absolute inset-1 rounded-full border border-dashed border-slate-600/70 animate-orbit-slow"
      >
        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.9)]" />
        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
        <span className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-2 h-2 rounded-full bg-rose-400 shadow-[0_0_10px_rgba(251,113,133,0.9)]" />
        <span className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.9)]" />
      </div>

      {/* Inner reverse-rotating arc */}
      <div
        aria-hidden="true"
        className="absolute inset-9 rounded-full border border-white/10 border-t-sky-400/80 border-r-[#3154f5]/80 animate-orbit-reverse"
      />

      {/* Subtle radar sweep */}
      <div
        aria-hidden="true"
        className="absolute inset-11 rounded-full overflow-hidden opacity-35 animate-radar-sweep"
      >
        <div
          className="w-full h-full"
          style={{
            background:
              'conic-gradient(from 0deg, rgba(56, 189, 248, 0.5) 0deg, transparent 75deg, transparent 360deg)',
          }}
        />
      </div>

      {/* Floating Center Shield Core */}
      <div className="relative z-10 w-24 h-24 rounded-3xl bg-gradient-to-br from-[#3154f5] via-[#2b49d8] to-[#1e3a8a] border border-white/25 shadow-[0_20px_50px_rgba(49,84,245,0.45)] flex items-center justify-center animate-float-gentle">
        <ShieldCheck className="w-11 h-11 text-white drop-shadow-sm" />
      </div>
    </div>
  );
}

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
        {/* ── Left Animated Visual Showcase (Desktop) ───────────────────────── */}
        <aside className="hidden lg:flex lg:col-span-6 relative flex-col justify-between bg-[#071021] text-slate-100 p-10 xl:p-14 overflow-hidden">
          {/* Clean Architectural Grid & Soft Ambient Depth */}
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
            className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-[#3154f5]/15 blur-[130px]"
          />

          {/* Top Institutional Lockup */}
          <div className="relative z-10 flex items-center gap-3.5">
            <AnimatedSecurityHub compact />
            <div>
              <div className="text-base font-bold tracking-tight text-white">
                CyberTrack Nexus
              </div>
              <div className="text-xs text-slate-300">
                Nandha Engineering College (Autonomous)
              </div>
            </div>
          </div>

          {/* Center Clutter-Free Animated Stage */}
          <div className="relative z-10 my-auto py-8 max-w-lg mx-auto text-center space-y-8 animate-fade-in">
            <AnimatedSecurityHub />

            <div className="space-y-3">
              <h2 className="text-3xl xl:text-4xl font-bold tracking-tight text-white leading-tight">
                Student Cyber Growth, Verified.
              </h2>
              <p className="text-sm xl:text-base text-slate-300 leading-relaxed max-w-md mx-auto">
                Track student lab progress, approve verified certificates, and mentor every batch with clarity.
              </p>
            </div>

            {/* Clean Single-Row Platform Chips */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {CONNECTED_PLATFORMS.map((platform) => (
                <span
                  key={platform.name}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-xs font-medium text-slate-200 backdrop-blur-sm"
                >
                  <span className={cn('w-2 h-2 rounded-full animate-pulse', platform.dot)} />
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

          {/* Mobile Animated Header Banner (Below lg) */}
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
                <AnimatedSecurityHub compact />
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
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[11px] text-slate-200"
                  >
                    <span className={cn('w-1.5 h-1.5 rounded-full animate-pulse', platform.dot)} />
                    {platform.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Centered Sign-In Card + Copyright */}
          <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 -mt-6 lg:mt-0 sm:px-8 lg:px-10 relative z-20">
            <section className="w-full max-w-[472px] space-y-5 animate-fade-in">
              <div className="bg-white border border-slate-200/80 rounded-3xl shadow-[0_24px_48px_-12px_rgba(15,23,42,0.10),0_0_0_1px_rgba(15,23,42,0.03)] focus-within:shadow-[0_28px_60px_-14px_rgba(49,84,245,0.14),0_0_0_1px_rgba(49,84,245,0.12)] transition-shadow duration-300 overflow-hidden">
                <div className="p-6 sm:p-8 lg:p-9 space-y-6">
                  {/* Card Brand Mark & Heading */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3154f5] to-[#2545d8] text-white shadow-[0_6px_16px_-4px_rgba(49,84,245,0.45),inset_0_1px_0_rgba(255,255,255,0.25)] flex items-center justify-center shrink-0">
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
                      <h1 className="text-[26px] sm:text-[28px] font-bold tracking-[-0.025em] text-slate-950 leading-tight">
                        Sign in to your account
                      </h1>
                      <p className="text-sm text-slate-700">
                        Enter your college credentials to continue.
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
                        className="block text-[13px] font-semibold text-slate-800"
                      >
                        Institutional email
                      </label>
                      <div className="relative group">
                        <Mail className="w-4 h-4 text-slate-500 group-focus-within:text-[#3154f5] group-focus-within:scale-105 transition-all duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="email"
                          type="email"
                          autoComplete="email"
                          inputMode="email"
                          {...register('email')}
                          aria-invalid={!!errors.email}
                          className={cn(
                            'w-full h-12 pl-10 pr-4 rounded-xl border text-base sm:text-sm transition-all duration-200',
                            'bg-slate-50/80 hover:bg-white focus:bg-white text-slate-950 placeholder:text-slate-500',
                            'shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] focus:outline-none focus:ring-[3px]',
                            errors.email
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15'
                              : 'border-slate-200/90 hover:border-slate-300 focus:border-[#3154f5] focus:ring-[#3154f5]/15'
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
                        className="block text-[13px] font-semibold text-slate-800"
                      >
                        Password
                      </label>
                      <div className="relative group">
                        <Lock className="w-4 h-4 text-slate-500 group-focus-within:text-[#3154f5] group-focus-within:scale-105 transition-all duration-200 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="password"
                          type={showPw ? 'text' : 'password'}
                          autoComplete="current-password"
                          {...register('password')}
                          aria-invalid={!!errors.password}
                          className={cn(
                            'w-full h-12 pl-10 pr-12 rounded-xl border text-base sm:text-sm transition-all duration-200',
                            'bg-slate-50/80 hover:bg-white focus:bg-white text-slate-950 placeholder:text-slate-500',
                            'shadow-[inset_0_1px_2px_rgba(15,23,42,0.03)] focus:outline-none focus:ring-[3px]',
                            errors.password
                              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15'
                              : 'border-slate-200/90 hover:border-slate-300 focus:border-[#3154f5] focus:ring-[#3154f5]/15'
                          )}
                          placeholder="Enter your password"
                        />
                        <button
                          type="button"
                          aria-label={showPw ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPw((v) => !v)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 hover:text-slate-950 hover:bg-slate-100 active:scale-95 transition-all"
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
                        'bg-gradient-to-b from-[#3b5cf7] to-[#2b4ae2] hover:from-[#3154f5] hover:to-[#2240d0] active:translate-y-0 active:scale-[0.99] text-white',
                        'text-sm font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_22px_-6px_rgba(49,84,245,0.48)] hover:-translate-y-0.5 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_14px_26px_-6px_rgba(49,84,245,0.55)] transition-all duration-200',
                        'disabled:opacity-90 disabled:cursor-wait disabled:hover:translate-y-0'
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
                          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                        </>
                      )}
                    </button>
                  </form>
                </div>

                {/* Recessed Card Footer Band */}
                <div className="px-6 sm:px-8 lg:px-9 py-3.5 bg-slate-50/85 border-t border-slate-200/70 flex items-center justify-between gap-2 text-xs text-slate-700">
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
