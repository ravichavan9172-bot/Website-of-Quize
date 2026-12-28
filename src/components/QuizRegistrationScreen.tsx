import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  GraduationCap,
  Languages,
  Layers,
  LogOut,
  MapPin,
  Phone,
  Play,
  User,
} from 'lucide-react';
import { MEDIUM_OPTIONS, STANDARD_OPTIONS } from '../data/seedData';
import { BrandMark } from './BrandMark';
import type {
  AuthSession,
  Exam,
  ExamMedium,
  RegisteredStudent,
  School,
  StandardGrade,
} from '../types/portal';
import {
  getExamLevelForStandard,
  getPublishedExamsForLevel,
  getSchoolsForZone,
  getUniqueZones,
  validateQuizRegistration,
} from '../utils/portalLogic';

interface QuizRegistrationScreenProps {
  session: AuthSession;
  schools: School[];
  exams: Exam[];
  onComplete: (updatedSession: AuthSession, studentRecord: RegisteredStudent, startExam: Exam | null) => void;
  onSignOut: () => void;
}

export function QuizRegistrationScreen({
  session,
  schools,
  exams,
  onComplete,
  onSignOut,
}: QuizRegistrationScreenProps) {
  const availableZones = useMemo(() => getUniqueZones(schools), [schools]);

  const initialZone = useMemo(() => {
    if (session.zone && availableZones.includes(session.zone)) {
      return session.zone;
    }
    return availableZones[0] ?? '';
  }, [availableZones, session.zone]);

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [zone, setZone] = useState(initialZone);
  const [schoolId, setSchoolId] = useState(() => {
    const initialSchools = getSchoolsForZone(schools, initialZone);
    return initialSchools[0]?.id ?? '';
  });
  const [standard, setStandard] = useState<StandardGrade>(session.standard ?? '5th');
  const [medium, setMedium] = useState<ExamMedium>(session.medium ?? 'English');
  const [error, setError] = useState<string | null>(null);

  const schoolsInSelectedZone = useMemo(() => getSchoolsForZone(schools, zone), [schools, zone]);

  // Keep selected zone valid if admin edits zones
  useEffect(() => {
    if (availableZones.length > 0 && !availableZones.includes(zone)) {
      setZone(availableZones[0]);
    }
  }, [availableZones, zone]);

  // Keep selected school synced with the selected zone
  useEffect(() => {
    if (!schoolsInSelectedZone.some((s) => s.id === schoolId)) {
      setSchoolId(schoolsInSelectedZone[0]?.id ?? '');
    }
  }, [schoolsInSelectedZone, schoolId]);

  const assignedLevel = getExamLevelForStandard(standard);
  const matchingExams = useMemo(
    () => getPublishedExamsForLevel(exams, assignedLevel),
    [exams, assignedLevel]
  );
  const nextExam = matchingExams[0] ?? null;

  const handleZoneChange = (nextZone: string) => {
    setZone(nextZone);
    const nextSchools = getSchoolsForZone(schools, nextZone);
    setSchoolId(nextSchools[0]?.id ?? '');
    if (error) setError(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const validation = validateQuizRegistration(
      {
        fullName,
        mobile,
        zone,
        schoolId,
        standard,
        medium,
      },
      schools
    );

    if (!validation.valid || !validation.selectedSchool || !validation.examLevel || !validation.normalizedMobile) {
      setError(validation.error ?? 'Check your registration details.');
      return;
    }

    const cleanName = fullName.trim();
    const generatedId = `STU-${new Date().getFullYear()}-${validation.normalizedMobile.slice(-4)}`;
    const syntheticEmail = `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '.')}.${validation.normalizedMobile.slice(-4)}@portal.edu`;

    const studentRecord: RegisteredStudent = {
      id: `reg-${Date.now()}`,
      name: cleanName,
      email: syntheticEmail,
      identifier: generatedId,
      password: '',
      mobile: validation.normalizedMobile,
      schoolId: validation.selectedSchool.id,
      schoolName: validation.selectedSchool.name,
      zone: validation.selectedSchool.zone,
      standard,
      examLevel: validation.examLevel,
      medium,
      registeredAt: new Date().toISOString(),
    };

    const updatedSession: AuthSession = {
      ...session,
      name: cleanName,
      email: syntheticEmail,
      identifier: generatedId,
      mobile: validation.normalizedMobile,
      schoolId: validation.selectedSchool.id,
      schoolName: validation.selectedSchool.name,
      zone: validation.selectedSchool.zone,
      standard,
      examLevel: validation.examLevel,
      medium,
      registeredForQuiz: true,
    };

    onComplete(updatedSession, studentRecord, nextExam);
  };

  return (
    <main
      className="relative z-10 flex min-h-screen flex-col items-center justify-center overflow-x-clip bg-[#020812] px-4 py-3 text-white sm:py-4"
      data-testid="quiz-registration-screen"
    >
      {/* Subtle cyber grid backdrop — crisp & lightweight */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(0,229,255,0.16),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(255,152,0,0.12),transparent_50%),linear-gradient(to_bottom,#020914,#041322,#02070f)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 opacity-20 [background-image:linear-gradient(rgba(0,229,255,0.18)_1px,transparent_1px),linear-gradient(90deg,rgba(0,229,255,0.18)_1px,transparent_1px)] [background-size:44px_44px]"
      />

      {/* Top navigation strip */}
      <header className="mb-3 flex w-full max-w-[680px] items-center justify-between gap-3">
        <BrandMark subtitle="Candidate Registration" />
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-cyan-200/35 bg-[#041724]/85 px-3.5 py-1.5 text-xs font-medium text-white transition hover:border-cyan-200/70 hover:bg-[#07263a]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </header>

      {/* Main Registration Card */}
      <form
        id="quiz-registration-form"
        onSubmit={handleSubmit}
        noValidate
        aria-labelledby="quiz-reg-title"
        className="animate-modal-enter w-full max-w-[680px] rounded-2xl border border-cyan-300/45 bg-[#041422]/94 p-4 shadow-[0_24px_70px_rgba(0,0,0,0.65),0_0_50px_rgba(0,229,255,0.16)] sm:p-5"
      >
        <div className="mb-3 border-b border-cyan-200/20 pb-2.5">
          <h1
            id="quiz-reg-title"
            className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl"
          >
            Registration
          </h1>
          <p className="mt-0.5 text-xs text-slate-300">
            Complete your candidate details, then click Start Quiz below.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Full Name */}
          <div>
            <label htmlFor="reg-full-name" className="mb-1.5 block text-xs font-semibold text-white">
              Full Name
            </label>
            <div className="relative">
              <User
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300"
                aria-hidden="true"
              />
              <input
                id="reg-full-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter your full name"
                className="w-full rounded-xl border border-white/30 bg-[#030f1a] py-2.5 pl-10 pr-3.5 text-sm text-white placeholder:text-slate-400 transition focus:border-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
              />
            </div>
          </div>

          {/* Mobile No. */}
          <div>
            <label htmlFor="reg-mobile" className="mb-1.5 block text-xs font-semibold text-white">
              Mobile No.
            </label>
            <div className="relative">
              <Phone
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300"
                aria-hidden="true"
              />
              <input
                id="reg-mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={10}
                value={mobile}
                onChange={(event) => {
                  setMobile(event.target.value.replace(/\D/g, '').slice(0, 10));
                  if (error) setError(null);
                }}
                placeholder="10-digit mobile number"
                className="w-full rounded-xl border border-white/30 bg-[#030f1a] py-2.5 pl-10 pr-3.5 font-mono text-sm text-white placeholder:font-sans placeholder:text-slate-400 transition focus:border-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
              />
            </div>
          </div>

          {/* Zone */}
          <div>
            <label htmlFor="reg-zone" className="mb-1.5 block text-xs font-semibold text-white">
              Zone
            </label>
            <div className="relative">
              <MapPin
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300"
                aria-hidden="true"
              />
              <select
                id="reg-zone"
                value={zone}
                onChange={(event) => handleZoneChange(event.target.value)}
                className="w-full rounded-xl border border-white/30 bg-[#030f1a] py-2.5 pl-10 pr-3.5 text-sm text-white transition focus:border-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
              >
                {availableZones.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
                {availableZones.length === 0 && <option value="">No zones available</option>}
              </select>
            </div>
          </div>

          {/* School (dependent on Zone) */}
          <div>
            <label htmlFor="reg-school" className="mb-1.5 block text-xs font-semibold text-white">
              School <span className="font-normal text-cyan-200">({zone || 'Select zone'})</span>
            </label>
            <div className="relative">
              <Building2
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300"
                aria-hidden="true"
              />
              <select
                id="reg-school"
                value={schoolId}
                onChange={(event) => {
                  setSchoolId(event.target.value);
                  if (error) setError(null);
                }}
                className="w-full rounded-xl border border-white/30 bg-[#030f1a] py-2.5 pl-10 pr-3.5 text-sm text-white transition focus:border-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
              >
                {schoolsInSelectedZone.map((school) => (
                  <option key={school.id} value={school.id}>
                    {school.name}
                  </option>
                ))}
                {schoolsInSelectedZone.length === 0 && (
                  <option value="">No schools in this zone</option>
                )}
              </select>
            </div>
          </div>

          {/* Standard (5th to 10th) */}
          <div>
            <label htmlFor="reg-standard" className="mb-1.5 block text-xs font-semibold text-white">
              Standard
            </label>
            <div className="relative">
              <GraduationCap
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300"
                aria-hidden="true"
              />
              <select
                id="reg-standard"
                value={standard}
                onChange={(event) => {
                  setStandard(event.target.value as StandardGrade);
                  if (error) setError(null);
                }}
                className="w-full rounded-xl border border-white/30 bg-[#030f1a] py-2.5 pl-10 pr-3.5 text-sm text-white transition focus:border-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-400/25"
              >
                {STANDARD_OPTIONS.map((grade) => (
                  <option key={grade} value={grade}>
                    {grade} Standard
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Exam Level dependency indicator */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-white">
              Exam Level (Auto-Assigned)
            </span>
            <div
              data-testid="assigned-exam-level"
              className={`flex min-h-[42px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold ${
                assignedLevel === 'Level A'
                  ? 'border-[#39ff6b]/55 bg-[#08261a] text-[#9affb3]'
                  : 'border-cyan-300/60 bg-[#052334] text-cyan-200'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{assignedLevel}</span>
              </span>
              <span className="text-xs font-medium text-white/90">
                {assignedLevel === 'Level A' ? '5th to 7th' : '8th to 10th'}
              </span>
            </div>
          </div>
        </div>

        {/* Medium selection (English / Hindi) */}
        <div className="mt-5">
          <span
            id="reg-medium-label"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-white"
          >
            <Languages className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
            <span>Medium</span>
          </span>
          <div
            role="radiogroup"
            aria-labelledby="reg-medium-label"
            className="grid grid-cols-2 gap-3"
          >
            {MEDIUM_OPTIONS.map((option) => {
              const selected = medium === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setMedium(option);
                    if (error) setError(null);
                  }}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                    selected
                      ? 'border-cyan-300 bg-cyan-400/20 text-white shadow-[0_0_20px_rgba(0,229,255,0.2)]'
                      : 'border-white/25 bg-[#030f1a] text-slate-300 hover:border-white/50 hover:text-white'
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      selected ? 'bg-cyan-300' : 'border border-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{option === 'Hindi' ? 'Hindi (हिन्दी)' : 'English'}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Quiz Assignment Preview */}
        <div className="mt-3 rounded-xl border border-white/15 bg-[#030e19] px-4 py-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-200">
            Assigned Quiz Preview
          </p>
          {nextExam ? (
            <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-white">
                  {nextExam.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-300">
                  {nextExam.code} · {nextExam.questions.length} questions ·{' '}
                  {nextExam.durationMinutes} min · {medium} Medium
                </p>
              </div>
              <span className="shrink-0 rounded-md border border-cyan-300/40 bg-cyan-400/12 px-2.5 py-1 font-mono text-xs font-semibold text-cyan-200">
                {assignedLevel}
              </span>
            </div>
          ) : (
            <p className="mt-1 text-xs text-amber-200">
              No published exam is currently assigned to {assignedLevel}. Please contact the administrator.
            </p>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl border border-rose-300/60 bg-rose-950/50 px-3.5 py-2 text-xs text-rose-100"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {/* Separate, distinct glowing Start Quiz square box directly below Registration */}
      <div className="mt-3.5 flex w-full max-w-[680px] justify-center pb-2">
        <button
          type="submit"
          form="quiz-registration-form"
          className="group flex w-full max-w-[290px] items-center justify-center gap-3.5 rounded-2xl border-2 border-amber-300 bg-gradient-to-b from-[#d9480f] via-[#c2410c] to-[#9a3412] px-6 py-4 text-center text-white shadow-[0_0_32px_rgba(249,115,22,0.55),inset_0_1px_0_rgba(255,255,255,0.35)] transition duration-200 hover:-translate-y-0.5 hover:border-white hover:shadow-[0_0_44px_rgba(251,146,60,0.75),inset_0_1px_0_rgba(255,255,255,0.5)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300 active:scale-[0.985]"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 ring-1 ring-white/40 transition group-hover:scale-105 group-hover:bg-white/30">
            <Play className="h-5 w-5 fill-white text-white" aria-hidden="true" />
          </span>
          <span className="font-display text-2xl font-extrabold leading-none tracking-wide text-white [text-shadow:0_2px_4px_rgba(0,0,0,0.35)]">
            Start Quiz
          </span>
          <ArrowRight
            className="h-6 w-6 shrink-0 text-white transition-transform duration-200 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </button>
      </div>
    </main>
  );
}
