import { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Fingerprint, Lock } from 'lucide-react';
import { DEMO_ACCOUNTS } from '../data/seedData';
import type { AuthSession } from '../types/portal';
import { authenticateUser, validateLoginInput } from '../utils/portalLogic';

interface AdminLoginScreenProps {
  onBack: () => void;
  onAuthenticated: (session: AuthSession) => void;
}

export function AdminLoginScreen({ onBack, onAuthenticated }: AdminLoginScreenProps) {
  const demo = DEMO_ACCOUNTS.admin;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  const emailRef = useRef<HTMLInputElement | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  useEffect(() => {
    emailRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onBack();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (scanTimerRef.current) window.clearInterval(scanTimerRef.current);
    };
  }, [onBack]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const validation = validateLoginInput(email, password);
    if (!validation.valid) {
      setFieldErrors({ email: validation.emailError, password: validation.passwordError });
      return;
    }
    setFieldErrors({});
    const result = authenticateUser('admin', email, password);
    if (!result.session) {
      setError(result.error ?? 'Authentication failed.');
      return;
    }
    onAuthenticated(result.session);
  };

  const handleFillDemo = () => {
    setEmail(demo.email);
    setPassword(demo.password);
    setFieldErrors({});
    setError(null);
  };

  const handleBiometricVerify = () => {
    if (scanning) return;
    setError(null);
    setFieldErrors({});
    setScanning(true);
    setScanProgress(15);

    let progress = 15;
    scanTimerRef.current = window.setInterval(() => {
      progress += 22;
      if (progress >= 100) {
        if (scanTimerRef.current) window.clearInterval(scanTimerRef.current);
        setScanProgress(100);
        setScanning(false);
        const result = authenticateUser('admin', demo.email, demo.password);
        if (result.session) {
          onAuthenticated(result.session);
        }
      } else {
        setScanProgress(progress);
      }
    }, 170);
  };

  return (
    <main
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#7c8c9c] px-4 py-8"
      data-testid="admin-login-screen"
    >
      {/* Full-bleed blurred laptop photo matching reference atmosphere while cropping out bottom-left icon and softening baked wireframe */}
      {!imgFailed ? (
        <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
          <img
            src="/assets/aistudio/login_inteface_1_f0110de5.PNG"
            alt=""
            onError={() => setImgFailed(true)}
            className="h-full w-full scale-[1.32] origin-right object-cover object-center blur-[28px] brightness-[0.9] select-none"
            draggable={false}
          />
          {/* Subtle atmospheric tint ensuring crisp white wireframe readability with smooth bokeh depth */}
          <div className="absolute inset-0 bg-gradient-to-b from-slate-800/35 via-slate-800/38 to-slate-950/55" />
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-gradient-to-br from-slate-600 via-slate-700 to-slate-900"
        />
      )}

      {/* Subtle top-left back button to return to the CyberExam gateway */}
      <button
        type="button"
        onClick={onBack}
        className="fixed left-5 top-5 z-20 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/35 bg-slate-950/28 px-3.5 py-2 text-xs font-medium text-white transition hover:border-white/65 hover:bg-slate-950/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:left-7 sm:top-6"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back</span>
      </button>

      {/* Transparent white-bordered Login card faithful to the user's attached screenshot */}
      <div className="animate-modal-enter relative z-10 flex w-full max-w-[330px] flex-col items-center">
        <form
          onSubmit={handleSubmit}
          noValidate
          aria-labelledby="admin-screen-title"
          className="w-full rounded-2xl border border-white/75 bg-white/10 px-7 py-8 shadow-[0_20px_60px_rgba(15,23,42,0.28)]"
        >
          {/* Solid white user avatar silhouette matching the reference */}
          <div className="mx-auto mb-3 flex h-[74px] w-[74px] items-center justify-center">
            <svg
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
              className="h-full w-full text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.2)]"
            >
              <circle cx="32" cy="19" r="11.5" fill="currentColor" />
              <path
                d="M11 54.5C11 43.2 20.4 35.5 32 35.5C43.6 35.5 53 43.2 53 54.5C53 55.9 51.9 57 50.5 57H13.5C12.1 57 11 55.9 11 54.5Z"
                fill="currentColor"
              />
            </svg>
          </div>

          <h1
            id="admin-screen-title"
            className="mb-6 text-center font-display text-[32px] font-medium leading-none tracking-[0.02em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.22)]"
          >
            Login
          </h1>

          <div className="space-y-3.5">
            {/* Username / Email wireframe field */}
            <div>
              <label htmlFor="admin-screen-email" className="sr-only">
                Admin email or ID
              </label>
              <div className="relative">
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/90"
                >
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4.5 20c0-3.8 3.3-6.5 7.5-6.5s7.5 2.7 7.5 6.5c0 .6-.4 1-1 1h-13c-.6 0-1-.4-1-1z" />
                </svg>
                <input
                  ref={emailRef}
                  id="admin-screen-email"
                  type="text"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  placeholder="Username or email"
                  aria-invalid={Boolean(fieldErrors.email)}
                  className="w-full rounded-lg border border-white/75 bg-white/12 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-white/80 transition focus:border-white focus:bg-white/20 focus:outline-none"
                />
              </div>
              {fieldErrors.email && (
                <p
                  role="alert"
                  className="mt-1 rounded bg-slate-950/60 px-2 py-0.5 text-[11px] font-medium text-rose-200"
                >
                  {fieldErrors.email}
                </p>
              )}
            </div>

            {/* Password wireframe field */}
            <div>
              <label htmlFor="admin-screen-password" className="sr-only">
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/90"
                  aria-hidden="true"
                />
                <input
                  id="admin-screen-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  placeholder="••••••••"
                  aria-invalid={Boolean(fieldErrors.password)}
                  className="w-full rounded-lg border border-white/75 bg-white/12 py-2.5 pl-10 pr-10 text-sm tracking-wider text-white placeholder:text-white/85 transition focus:border-white focus:bg-white/20 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-white/80 transition hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p
                  role="alert"
                  className="mt-1 rounded bg-slate-950/60 px-2 py-0.5 text-[11px] font-medium text-rose-200"
                >
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-300/60 bg-slate-950/70 px-3 py-2 text-xs text-rose-100"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" />
                <span>{error}</span>
              </div>
            )}

            {/* Solid white LOG IN button matching the attached screenshot */}
            <button
              type="submit"
              disabled={scanning}
              className="mt-1 w-full rounded-md bg-white px-4 py-2.5 font-display text-sm font-semibold tracking-[0.12em] text-slate-800 shadow-[0_6px_18px_rgba(15,23,42,0.2)] transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.99] disabled:opacity-65"
            >
              LOG IN
            </button>
          </div>
        </form>

        {/* Quiet demo access & biometric helpers outside the clean wireframe card */}
        <div className="mt-4 flex w-full items-center justify-between gap-2 px-1 text-xs text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)]">
          <button
            type="button"
            onClick={handleBiometricVerify}
            disabled={scanning}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/35 bg-slate-950/28 px-2.5 py-1.5 font-medium text-white transition hover:border-white/70 hover:bg-slate-950/45 disabled:opacity-80"
          >
            <Fingerprint className="h-3.5 w-3.5" />
            <span>{scanning ? `Scanning ${scanProgress}%` : 'Biometric'}</span>
          </button>

          <button
            type="button"
            onClick={handleFillDemo}
            className="rounded-md border border-white/35 bg-slate-950/28 px-2.5 py-1.5 font-medium text-white transition hover:border-white/70 hover:bg-slate-950/45"
          >
            Fill Demo
          </button>
        </div>
        <p className="mt-2 font-mono text-[11px] text-white/80 drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)]">
          {demo.email} · {demo.password}
        </p>
      </div>
    </main>
  );
}
