import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Eye,
  EyeOff,
  Fingerprint,
  GraduationCap,
  Lock,
  Mail,
  MapPin,
  TerminalSquare,
  User,
  X,
} from 'lucide-react';
import { DEMO_ACCOUNTS } from '../data/seedData';
import type { AuthSession, RegisteredStudent, School, UserRole } from '../types/portal';
import { authenticateUser, validateLoginInput } from '../utils/portalLogic';

interface AuthModalProps {
  role: UserRole;
  schools?: School[];
  registeredStudents?: RegisteredStudent[];
  onRegisterStudent?: (student: RegisteredStudent) => void;
  onClose: () => void;
  onAuthenticated: (session: AuthSession) => void;
}

export function AuthModal({
  role,
  schools = [],
  registeredStudents = [],
  onRegisterStudent,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const isAdmin = role === 'admin';
  const demo = DEMO_ACCOUNTS[role];

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Registration fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regIdentifier, setRegIdentifier] = useState(
    () => `STU-${new Date().getFullYear()}-${Math.floor(500 + Math.random() * 499)}`
  );
  const [regSchoolId, setRegSchoolId] = useState<string>(schools[0]?.id ?? '');
  const [regPassword, setRegPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);

  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  const selectedSchool = useMemo(
    () => schools.find((s) => s.id === regSchoolId) ?? schools[0] ?? null,
    [schools, regSchoolId]
  );

  useEffect(() => {
    if (!regSchoolId && schools[0]?.id) {
      setRegSchoolId(schools[0].id);
    }
  }, [schools, regSchoolId]);

  useEffect(() => {
    emailInputRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (scanTimerRef.current) window.clearInterval(scanTimerRef.current);
    };
  }, [onClose]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const validation = validateLoginInput(email, password);
    if (!validation.valid) {
      setFieldErrors({ email: validation.emailError, password: validation.passwordError });
      return;
    }
    setFieldErrors({});
    const result = authenticateUser(role, email, password, registeredStudents);
    if (!result.session) {
      setError(result.error ?? 'Authentication failed.');
      return;
    }
    onAuthenticated(result.session);
  };

  const handleRegisterSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const name = regName.trim();
    const mail = regEmail.trim().toLowerCase();
    const identifier = regIdentifier.trim().toUpperCase();
    const pass = regPassword.trim();

    if (!name) {
      setError('Enter your full name.');
      return;
    }
    if (!mail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!identifier) {
      setError('Enter your student ID / roll number.');
      return;
    }
    if (!selectedSchool) {
      setError('Select a school. An administrator must add at least one school first.');
      return;
    }
    if (pass.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    if (
      registeredStudents.some((s) => s.email.toLowerCase() === mail) ||
      mail === demo.email.toLowerCase()
    ) {
      setError('An account with that email is already registered. Switch to Sign In.');
      return;
    }

    const created: RegisteredStudent = {
      id: `reg-${Date.now()}`,
      name,
      email: mail,
      identifier,
      password: pass,
      schoolId: selectedSchool.id,
      schoolName: selectedSchool.name,
      zone: selectedSchool.zone,
      registeredAt: new Date().toISOString(),
    };
    onRegisterStudent?.(created);
    onAuthenticated({
      role: 'student',
      name: created.name,
      email: created.email,
      identifier: created.identifier,
      schoolId: created.schoolId,
      schoolName: created.schoolName,
      zone: created.zone,
      signedInAt: new Date().toISOString(),
    });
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
    setScanProgress(12);

    let progress = 12;
    scanTimerRef.current = window.setInterval(() => {
      progress += 22;
      if (progress >= 100) {
        if (scanTimerRef.current) window.clearInterval(scanTimerRef.current);
        setScanProgress(100);
        setScanning(false);
        const result = authenticateUser(role, demo.email, demo.password, registeredStudents);
        if (result.session) {
          onAuthenticated(result.session);
        }
      } else {
        setScanProgress(progress);
      }
    }, 180);
  };

  const accentBorder = isAdmin ? 'border-[#39ff6b]/55' : 'border-[#00e5ff]/55';
  const accentText = isAdmin ? 'text-[#45ff73]' : 'text-[#22eaff]';
  const accentGlow = isAdmin
    ? 'shadow-[0_24px_80px_rgba(0,0,0,0.65),0_0_40px_rgba(57,255,107,0.16)]'
    : 'shadow-[0_24px_80px_rgba(0,0,0,0.65),0_0_40px_rgba(0,229,255,0.18)]';
  const primaryButton = isAdmin
    ? 'bg-[#39ff6b] text-[#031c10] hover:bg-[#61ff88] focus-visible:outline-[#39ff6b]'
    : 'bg-[#00e5ff] text-[#02192b] hover:bg-[#49edff] focus-visible:outline-[#00e5ff]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#010714]/82 px-4 py-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className={`animate-modal-enter relative my-auto w-full max-w-[460px] rounded-3xl border bg-[#061329]/95 p-7 sm:p-8 ${accentBorder} ${accentGlow}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/60 text-slate-300 transition hover:border-slate-600 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 flex items-center gap-4">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${
              isAdmin
                ? 'border-[#39ff6b]/40 bg-[#05291a] text-[#45ff73]'
                : 'border-[#00e5ff]/40 bg-[#042347] text-[#22eaff]'
            }`}
          >
            {isAdmin ? (
              <TerminalSquare className="h-6 w-6" />
            ) : (
              <GraduationCap className="h-6 w-6" />
            )}
          </div>
          <div>
            <h1
              id="auth-modal-title"
              className="font-display text-2xl font-bold tracking-tight text-white"
            >
              {isAdmin
                ? 'Admin Login'
                : mode === 'register'
                  ? 'Student Registration'
                  : 'Exam Portal Login'}
            </h1>
            <p className="text-sm text-slate-300">
              {isAdmin
                ? 'Manage exams, schools, and reports'
                : mode === 'register'
                  ? 'Select your school and zone to register'
                  : 'Access assigned assessments and scores'}
            </p>
          </div>
        </div>

        {!isAdmin && (
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-slate-800 bg-[#030c1c] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'login'
                  ? 'bg-[#00e5ff]/20 text-white ring-1 ring-[#00e5ff]/40'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'register'
                  ? 'bg-[#00e5ff]/20 text-white ring-1 ring-[#00e5ff]/40'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Register (School)
            </button>
          </div>
        )}

        {mode === 'register' && !isAdmin ? (
          <form onSubmit={handleRegisterSubmit} noValidate className="space-y-3.5">
            <div>
              <label htmlFor="reg-name" className="mb-1 block text-xs font-medium text-slate-200">
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="reg-name"
                  type="text"
                  value={regName}
                  onChange={(event) => setRegName(event.target.value)}
                  placeholder="Enter candidate name"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#030c1c] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-email" className="mb-1 block text-xs font-medium text-slate-200">
                  Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={regEmail}
                  onChange={(event) => setRegEmail(event.target.value)}
                  placeholder="name@school.edu"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#030c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="reg-id" className="mb-1 block text-xs font-medium text-slate-200">
                  Student ID
                </label>
                <input
                  id="reg-id"
                  type="text"
                  value={regIdentifier}
                  onChange={(event) => setRegIdentifier(event.target.value)}
                  placeholder="STU-2026-501"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#030c1c] px-3.5 py-2.5 font-mono text-sm uppercase text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-school" className="mb-1 block text-xs font-medium text-slate-200">
                School
              </label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  id="reg-school"
                  value={selectedSchool?.id ?? ''}
                  onChange={(event) => setRegSchoolId(event.target.value)}
                  className="w-full rounded-xl border border-slate-700/80 bg-[#030c1c] py-2.5 pl-10 pr-4 text-sm text-white focus:border-cyan-400 focus:outline-none"
                >
                  {schools.map((school) => (
                    <option key={school.id} value={school.id}>
                      {school.name} ({school.zone})
                    </option>
                  ))}
                  {schools.length === 0 && <option value="">No schools available</option>}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-[#00e5ff]/30 bg-[#041d36] px-3.5 py-2.5 text-xs text-white">
              <MapPin className="h-4 w-4 shrink-0 text-[#22eaff]" />
              <span>
                Assigned Zone:{' '}
                <strong className="font-semibold text-white">
                  {selectedSchool ? selectedSchool.zone : 'Not assigned'}
                </strong>
              </span>
            </div>

            <div>
              <label htmlFor="reg-password" className="mb-1 block text-xs font-medium text-slate-200">
                Create Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  value={regPassword}
                  onChange={(event) => setRegPassword(event.target.value)}
                  placeholder="Minimum 4 characters"
                  className="w-full rounded-xl border border-slate-700/80 bg-[#030c1c] py-2.5 pl-10 pr-11 text-sm text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-300 transition hover:text-white"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className={`w-full rounded-xl px-4 py-2.5 font-display text-sm font-bold tracking-wide transition focus-visible:outline-2 focus-visible:outline-offset-2 ${primaryButton}`}
            >
              Register & Enter Exam Portal
            </button>
          </form>
        ) : (
          <>
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="portal-email"
                  className="mb-1.5 block text-xs font-medium text-slate-200"
                >
                  {isAdmin ? 'Admin email or ID' : 'Student email or ID'}
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    ref={emailInputRef}
                    id="portal-email"
                    type="text"
                    autoComplete="username"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    placeholder={demo.email}
                    aria-invalid={Boolean(fieldErrors.email)}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#030c1c] py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-400 transition focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1.5 text-xs text-rose-300" role="alert">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="portal-password"
                  className="mb-1.5 block text-xs font-medium text-slate-200"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="portal-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: undefined }));
                      }
                    }}
                    placeholder="Enter password"
                    aria-invalid={Boolean(fieldErrors.password)}
                    className="w-full rounded-xl border border-slate-700/80 bg-[#030c1c] py-2.5 pl-10 pr-11 text-sm text-white placeholder:text-slate-400 transition focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-300 transition hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1.5 text-xs text-rose-300" role="alert">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={scanning}
                className={`w-full rounded-xl px-4 py-2.5 font-display text-sm font-bold tracking-wide transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${primaryButton}`}
              >
                {isAdmin ? 'Sign in as Admin' : 'Sign in to Exam Portal'}
              </button>
            </form>

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-800" />
              <span className="text-xs text-slate-400">or</span>
              <div className="h-px flex-1 bg-slate-800" />
            </div>

            <button
              type="button"
              onClick={handleBiometricVerify}
              disabled={scanning}
              className="relative flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-xl border border-slate-700/80 bg-slate-900/60 px-4 py-2.5 text-sm font-medium text-slate-100 transition hover:border-slate-500 hover:bg-slate-800/80 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-90"
            >
              {scanning && (
                <span
                  className={`absolute inset-y-0 left-0 transition-all duration-150 ${
                    isAdmin ? 'bg-[#39ff6b]/20' : 'bg-[#00e5ff]/20'
                  }`}
                  style={{ width: `${scanProgress}%` }}
                  aria-hidden="true"
                />
              )}
              <Fingerprint className={`relative h-4 w-4 ${accentText}`} />
              <span className="relative">
                {scanning
                  ? `Scanning fingerprint (${scanProgress}%)...`
                  : 'Quick Biometric Sign In'}
              </span>
            </button>

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-800/80 pt-4 text-xs">
              <div className="min-w-0 text-slate-300">
                <span className="block truncate font-mono text-white">{demo.email}</span>
                <span className="font-mono text-slate-400">Password: {demo.password}</span>
              </div>
              <button
                type="button"
                onClick={handleFillDemo}
                className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 font-medium transition hover:bg-white/5 ${
                  isAdmin
                    ? 'border-[#39ff6b]/35 text-[#45ff73]'
                    : 'border-[#00e5ff]/35 text-[#22eaff]'
                }`}
              >
                Fill Demo
              </button>
            </div>
          </>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to login gateway</span>
        </button>
      </div>
    </div>
  );
}

