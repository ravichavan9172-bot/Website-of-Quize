import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
} from 'lucide-react';
import { DEMO_ACCOUNTS } from '../data/seedData';
import type { AuthSession, RegisteredStudent } from '../types/portal';
import { authenticateStudentByPassword } from '../utils/portalLogic';

interface StudentLoginScreenProps {
  registeredStudents: RegisteredStudent[];
  onBack: () => void;
  onAuthenticated: (session: AuthSession) => void;
}

export function StudentLoginScreen({
  registeredStudents,
  onBack,
  onAuthenticated,
}: StudentLoginScreenProps) {
  const demo = DEMO_ACCOUNTS.student;

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const passwordRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    passwordRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onBack();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onBack]);

  const handleLoginSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const result = authenticateStudentByPassword(password, registeredStudents);
    if (!result.session) {
      setError(result.error ?? 'Invalid password.');
      return;
    }
    onAuthenticated(result.session);
  };

  const handleFillDemo = () => {
    setPassword(demo.password);
    setError(null);
    passwordRef.current?.focus();
  };

  return (
    <main
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#02060a]"
      data-testid="student-login-screen"
    >
      {/* Full-bleed aspect-matched backdrop preserving floating icons, binary streams, and glowing hand */}
      {!imgFailed ? (
        <div
          className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden bg-[#02060a]"
          aria-hidden="true"
        >
          <img
            src="/assets/aistudio/login_interface_6476d54b.PNG"
            alt=""
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-center select-none"
            draggable={false}
          />
          {/* Subtle dark vignette around edges + clean dark blend covering bottom-left corner icon */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_48%,rgba(1,5,10,0.62)_100%)]" />
          <div className="absolute -bottom-[2%] -left-[2%] h-[18%] w-[14%] rounded-full bg-[#02060a] blur-[10px]" />
          {/* Soft dark-cyan glow mask directly behind the central form card so baked-in text is hidden cleanly */}
          <div className="absolute left-1/2 top-[49%] h-[42%] w-[36%] min-w-[330px] max-w-[490px] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-[radial-gradient(circle_at_50%_92%,rgba(0,229,255,0.38),rgba(4,24,36,0.94)_56%,rgba(2,10,18,0.9)_100%)] blur-[10px]" />
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-gradient-to-br from-[#020912] via-[#041926] to-[#02060a]"
        />
      )}

      {/* Top-left Back button */}
      <button
        type="button"
        onClick={onBack}
        className="fixed left-5 top-5 z-20 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-cyan-200/35 bg-[#041521]/70 px-3.5 py-2 text-xs font-medium text-white transition hover:border-cyan-200/70 hover:bg-[#062235]/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 sm:left-7 sm:top-6"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back</span>
      </button>

      {/* Center glowing glass card — Password only (no username), opens Registration after login */}
      <div className="animate-modal-enter relative z-10 flex w-full max-w-[420px] flex-col items-center px-4">
        <form
          onSubmit={handleLoginSubmit}
          noValidate
          aria-labelledby="student-screen-title"
          className="w-full rounded-xl border border-cyan-200/50 bg-[#041724]/92 px-7 py-7 shadow-[0_24px_70px_rgba(0,0,0,0.65),0_0_50px_rgba(0,229,255,0.28)]"
        >
          <h1
            id="student-screen-title"
            className="mb-6 text-center font-display text-[30px] font-medium leading-none tracking-[0.02em] text-white drop-shadow-[0_2px_12px_rgba(0,229,255,0.45)]"
          >
            Log In
          </h1>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="exam-portal-password"
                className="mb-1.5 block text-xs font-medium text-white"
              >
                Password:
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-200"
                  aria-hidden="true"
                />
                <input
                  ref={passwordRef}
                  id="exam-portal-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter exam portal password"
                  aria-invalid={Boolean(error)}
                  className="w-full rounded-md border border-white/80 bg-[#03111c]/80 py-2.5 pl-10 pr-10 text-sm text-white placeholder:text-white/70 shadow-[0_0_16px_rgba(0,229,255,0.18)] transition focus:border-cyan-300 focus:shadow-[0_0_22px_rgba(0,229,255,0.42)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-white/85 transition hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-300/60 bg-slate-950/80 px-3 py-2 text-xs text-rose-100"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-full border border-cyan-200/75 bg-gradient-to-b from-cyan-400/90 to-cyan-600/90 px-5 py-2.5 font-display text-sm font-bold text-[#021926] shadow-[0_0_20px_rgba(0,229,255,0.35)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 active:scale-[0.99]"
            >
              Log in
            </button>
          </div>
        </form>

        {/* Quiet Demo helper below card */}
        <div className="mt-4 flex items-center gap-3 rounded-lg bg-[#020b12]/80 px-3 py-1.5 text-xs text-white">
          <span className="font-mono">Demo password: {demo.password}</span>
          <button
            type="button"
            onClick={handleFillDemo}
            className="rounded-md border border-cyan-200/50 bg-[#041521]/90 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:border-cyan-200 hover:bg-[#082c42]"
          >
            Fill Demo
          </button>
        </div>
      </div>
    </main>
  );
}
