import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flag,
  LogOut,
  XCircle,
} from 'lucide-react';
import type { AuthSession, Exam, ExamSubmission } from '../types/portal';
import { BrandMark } from './BrandMark';
import {
  formatDuration,
  formatRelativeDate,
  getLocalizedQuestionText,
  getPublishedExamsForLevel,
  gradeExamAttempt,
} from '../utils/portalLogic';

interface ExamPortalProps {
  session: AuthSession;
  exams: Exam[];
  submissions: ExamSubmission[];
  initialExamId?: string | null;
  onConsumeInitialExam?: () => void;
  onEditRegistration?: () => void;
  onSubmitExam: (submission: ExamSubmission) => void;
  onSignOut: () => void;
}

export function ExamPortal({
  session,
  exams,
  submissions,
  initialExamId,
  onConsumeInitialExam,
  onEditRegistration,
  onSubmitExam,
  onSignOut,
}: ExamPortalProps) {
  const [filter, setFilter] = useState<'all' | 'available' | 'completed'>('all');
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAtMs, setStartedAtMs] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [reviewSubmission, setReviewSubmission] = useState<ExamSubmission | null>(null);

  const autoSubmittedRef = useRef(false);

  const publishedExams = useMemo(
    () => getPublishedExamsForLevel(exams, session.examLevel),
    [exams, session.examLevel]
  );

  const mySubmissions = useMemo(
    () =>
      submissions.filter(
        (sub) => sub.studentEmail.toLowerCase() === session.email.toLowerCase()
      ),
    [submissions, session.email]
  );

  const latestByExamId = useMemo(() => {
    const map = new Map<string, ExamSubmission>();
    for (const sub of mySubmissions) {
      if (!map.has(sub.examId)) {
        map.set(sub.examId, sub);
      }
    }
    return map;
  }, [mySubmissions]);

  const visibleExams = useMemo(() => {
    return publishedExams.filter((exam) => {
      const done = latestByExamId.has(exam.id);
      if (filter === 'available') return !done;
      if (filter === 'completed') return done;
      return true;
    });
  }, [publishedExams, latestByExamId, filter]);

  const finalizeExam = useCallback(
    (exam: Exam, currentAnswers: Record<string, number>, startMs: number) => {
      const elapsedSeconds = Math.max(1, Math.round((Date.now() - startMs) / 1000));
      const graded = gradeExamAttempt(exam, currentAnswers, elapsedSeconds);
      const submission: ExamSubmission = {
        ...graded,
        id: `sub-${Date.now()}`,
        studentName: session.name,
        studentEmail: session.email,
        studentId: session.identifier,
        mobile: session.mobile,
        schoolId: session.schoolId,
        schoolName: session.schoolName,
        zone: session.zone,
        standard: session.standard,
        examLevel: session.examLevel ?? (exam.level === 'Level A' || exam.level === 'Level B' ? exam.level : undefined),
        medium: session.medium,
        submittedAt: new Date().toISOString(),
      };
      onSubmitExam(submission);
      setActiveExam(null);
      setConfirmSubmit(false);
      setReviewSubmission(submission);
    },
    [onSubmitExam, session]
  );

  useEffect(() => {
    if (!activeExam) return;
    autoSubmittedRef.current = false;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (!autoSubmittedRef.current) {
            autoSubmittedRef.current = true;
            finalizeExam(activeExam, answers, startedAtMs);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeExam, answers, startedAtMs, finalizeExam]);

  const startExam = useCallback((exam: Exam) => {
    setReviewSubmission(null);
    setActiveExam(exam);
    setQuestionIndex(0);
    setAnswers({});
    setFlaggedIds({});
    setSecondsLeft(exam.durationMinutes * 60);
    setStartedAtMs(Date.now());
    setConfirmSubmit(false);
  }, []);

  useEffect(() => {
    if (!initialExamId || activeExam) return;
    const match = publishedExams.find((exam) => exam.id === initialExamId);
    if (match) {
      startExam(match);
      onConsumeInitialExam?.();
    }
  }, [initialExamId, activeExam, publishedExams, startExam, onConsumeInitialExam]);

  const isHindiMode = session.medium === 'Hindi';

  // Active timed exam runner
  if (activeExam) {
    const currentQuestion = activeExam.questions[questionIndex];
    const localized = getLocalizedQuestionText(currentQuestion, session.medium);
    const answeredCount = activeExam.questions.filter((q) => answers[q.id] !== undefined).length;
    const unansweredCount = activeExam.questions.length - answeredCount;
    const progressPercent = Math.round((answeredCount / activeExam.questions.length) * 100);
    const isLowTime = secondsLeft < 60;

    return (
      <div className="relative z-10 min-h-screen px-4 py-5 pb-24 sm:px-8">
        <div className="mx-auto max-w-[1040px]">
          {/* Runner top bar */}
          <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800/90 bg-[#061329]/94 px-5 py-4 backdrop-blur-xl">
            <div className="min-w-0">
              <p className="font-mono text-xs text-[#22eaff]">
                {activeExam.code}
                {session.examLevel ? ` · ${session.examLevel}` : ''}
                {session.standard ? ` (${session.standard})` : ''}
                {session.medium ? ` · ${session.medium === 'Hindi' ? 'हिन्दी (Hindi)' : 'English'}` : ''}
              </p>
              <h1 className="truncate font-display text-lg font-bold text-white">
                {activeExam.title}
              </h1>
            </div>
            <div className="flex items-center gap-4">
              <div
                className={`inline-flex items-center gap-2 font-mono text-base font-semibold tabular-nums ${
                  isLowTime ? 'text-rose-400' : 'text-[#22eaff]'
                }`}
                aria-label="Time remaining"
              >
                <Clock className="h-4 w-4" />
                <span>{formatDuration(secondsLeft)}</span>
              </div>
              <button
                type="button"
                onClick={() => setConfirmSubmit(true)}
                className="whitespace-nowrap rounded-xl bg-[#00e5ff] px-4 py-2 font-display text-xs font-bold text-[#021b2d] transition hover:bg-[#52eeff]"
              >
                Submit Exam
              </button>
            </div>
          </header>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Active question card */}
            <section className="rounded-2xl border border-slate-800/90 bg-[#071226]/94 p-6 backdrop-blur-md lg:col-span-8 sm:p-7">
              <div className="mb-5 flex items-center justify-between gap-3">
                <p className="text-xs text-slate-400 tabular-nums">
                  Question {questionIndex + 1} of {activeExam.questions.length} · {answeredCount}{' '}
                  answered
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setFlaggedIds((prev) => ({
                      ...prev,
                      [currentQuestion.id]: !prev[currentQuestion.id],
                    }))
                  }
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                    flaggedIds[currentQuestion.id]
                      ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                      : 'border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>{flaggedIds[currentQuestion.id] ? 'Flagged' : 'Flag'}</span>
                </button>
              </div>

              <h2 className="font-display text-xl font-semibold leading-snug text-white">
                {localized.prompt}
              </h2>

              <div className="mt-6 space-y-2.5" role="radiogroup" aria-label="Answer choices">
                {localized.options.map((opt, idx) => {
                  const selected = answers[currentQuestion.id] === idx;
                  return (
                    <button
                      key={`${currentQuestion.id}-${idx}`}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [currentQuestion.id]: idx,
                        }))
                      }
                      className={`flex w-full items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left text-sm transition ${
                        selected
                          ? 'border-[#00e5ff] bg-[#00e5ff]/14 text-white'
                          : 'border-slate-800 bg-[#040d1d] text-slate-200 hover:border-slate-600 hover:bg-slate-900/70'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-semibold ${
                          selected
                            ? 'bg-[#00e5ff] text-[#02192b]'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-7 flex items-center justify-between border-t border-slate-800/80 pt-5">
                <button
                  type="button"
                  onClick={() => setQuestionIndex((prev) => Math.max(0, prev - 1))}
                  disabled={questionIndex === 0}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800 disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>{isHindiMode ? 'पिछला' : 'Previous'}</span>
                </button>
                {questionIndex < activeExam.questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setQuestionIndex((prev) =>
                        Math.min(activeExam.questions.length - 1, prev + 1)
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-white"
                  >
                    <span>{isHindiMode ? 'अगला' : 'Next'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmSubmit(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#00e5ff] px-4 py-2 font-display text-xs font-bold text-[#021b2d] transition hover:bg-[#52eeff]"
                  >
                    <span>{isHindiMode ? 'समीक्षा और सबमिट' : 'Review & Submit'}</span>
                  </button>
                )}
              </div>
            </section>

            {/* Question navigator palette */}
            <aside className="rounded-2xl border border-slate-800/90 bg-[#071226]/94 p-5 backdrop-blur-md lg:col-span-4">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">Progress</span>
                <span className="font-mono tabular-nums text-[#22eaff]">{progressPercent}%</span>
              </div>
              <div className="mb-5 h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-[#00e5ff] transition-all duration-200"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <p className="mb-3 text-xs font-medium text-slate-400">Question Palette</p>
              <div className="grid grid-cols-5 gap-2">
                {activeExam.questions.map((q, idx) => {
                  const isCurrent = idx === questionIndex;
                  const isAnswered = answers[q.id] !== undefined;
                  const isFlagged = Boolean(flaggedIds[q.id]);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setQuestionIndex(idx)}
                      aria-label={`Jump to question ${idx + 1}`}
                      className={`h-10 rounded-xl border font-mono text-xs font-semibold tabular-nums transition ${
                        isCurrent
                          ? 'border-white bg-white/15 text-white'
                          : isFlagged
                            ? 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                            : isAnswered
                              ? 'border-[#00e5ff]/55 bg-[#00e5ff]/15 text-[#22eaff]'
                              : 'border-slate-800 bg-[#040d1d] text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 space-y-1.5 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
                <p>Answered: {answeredCount}</p>
                <p>Remaining: {unansweredCount}</p>
                <p>
                  Flagged:{' '}
                  {Object.values(flaggedIds).filter(Boolean).length}
                </p>
              </div>
            </aside>
          </div>
        </div>

        {confirmSubmit && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#010714]/75 px-4 backdrop-blur-md"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setConfirmSubmit(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="submit-dialog-title"
              className="animate-modal-enter w-full max-w-[400px] rounded-3xl border border-[#00e5ff]/45 bg-[#061329] p-6 shadow-2xl"
            >
              <h2
                id="submit-dialog-title"
                className="font-display text-xl font-bold text-white"
              >
                Submit Exam?
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                You answered{' '}
                <strong className="tabular-nums text-white">{answeredCount}</strong> of{' '}
                <strong className="tabular-nums text-white">
                  {activeExam.questions.length}
                </strong>{' '}
                questions.
                {unansweredCount > 0
                  ? ` ${unansweredCount} question${unansweredCount === 1 ? '' : 's'} remain unanswered.`
                  : ' All questions are answered.'}
              </p>
              <div className="mt-6 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmSubmit(false)}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                >
                  Keep Working
                </button>
                <button
                  type="button"
                  onClick={() => finalizeExam(activeExam, answers, startedAtMs)}
                  className="rounded-xl bg-[#00e5ff] px-4 py-2 font-display text-xs font-bold text-[#021b2d] hover:bg-[#52eeff]"
                >
                  Confirm Submit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Instant result & answer review screen
  if (reviewSubmission) {
    const examRef = exams.find((exam) => exam.id === reviewSubmission.examId);
    return (
      <div className="relative z-10 min-h-screen px-4 py-6 pb-24 sm:px-8">
        <div className="mx-auto max-w-[900px] space-y-6">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setReviewSubmission(null)}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 transition hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Exam Portal</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>

          <section className="rounded-3xl border border-slate-800/90 bg-[#071226]/94 p-7 backdrop-blur-md">
            <p className="font-mono text-xs text-[#22eaff]">{reviewSubmission.examCode}</p>
            <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
              {reviewSubmission.examTitle}
            </h1>
            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-800/80 pt-5 sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-400">Score</p>
                <p className="mt-1 font-display text-3xl font-bold tabular-nums text-white">
                  {reviewSubmission.scorePercent}%
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Outcome</p>
                <p
                  className={`mt-2 inline-flex items-center gap-1.5 text-base font-semibold ${
                    reviewSubmission.passed ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {reviewSubmission.passed ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <XCircle className="h-5 w-5" />
                  )}
                  <span>{reviewSubmission.passed ? 'Passed' : 'Failed'}</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Correct</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-white">
                  {reviewSubmission.correctCount}/{reviewSubmission.totalQuestions}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Time Spent</p>
                <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-200">
                  {formatDuration(reviewSubmission.timeSpentSeconds)}
                </p>
              </div>
            </div>
          </section>

          {examRef && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-semibold text-white">Answer Review</h2>
              {examRef.questions.map((q, idx) => {
                const chosen = reviewSubmission.answers[q.id];
                const isRight = chosen === q.correctIndex;
                const localizedReview = getLocalizedQuestionText(q, reviewSubmission.medium ?? session.medium);
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-slate-800/90 bg-[#071226]/92 p-5"
                  >
                    <p className="text-xs font-medium text-slate-400">
                      Question {idx + 1} ·{' '}
                      <span className={isRight ? 'text-emerald-400' : 'text-rose-400'}>
                        {chosen === undefined
                          ? 'Unanswered'
                          : isRight
                            ? 'Correct'
                            : 'Incorrect'}
                      </span>
                    </p>
                    <p className="mt-1.5 font-medium text-white">{localizedReview.prompt}</p>
                    <div className="mt-3 grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
                      {localizedReview.options.map((opt, optIdx) => {
                        const isAnswer = optIdx === q.correctIndex;
                        const isUserPick = optIdx === chosen;
                        return (
                          <div
                            key={`${q.id}-${optIdx}`}
                            className={`rounded-lg border px-3 py-2 ${
                              isAnswer
                                ? 'border-emerald-500/45 bg-emerald-950/35 text-emerald-200'
                                : isUserPick
                                  ? 'border-rose-500/45 bg-rose-950/35 text-rose-200'
                                  : 'border-slate-800 text-slate-400'
                            }`}
                          >
                            {String.fromCharCode(65 + optIdx)}. {opt}
                          </div>
                        );
                      })}
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-slate-400">{localizedReview.explanation}</p>
                  </div>
                );
              })}
            </section>
          )}
        </div>
      </div>
    );
  }

  // Student Exam Portal Dashboard
  return (
    <div className="relative z-10 min-h-screen px-5 py-6 pb-24 sm:px-8 sm:py-8">
      <div className="mx-auto max-w-[1120px]">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-5">
          <BrandMark
            subtitle={[
              session.name,
              session.standard ? `${session.standard} Std` : '',
              session.examLevel ?? '',
              session.medium ?? '',
              session.schoolName ? `${session.schoolName}${session.zone ? ` (${session.zone})` : ''}` : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          />
          <div className="flex items-center gap-2.5">
            {onEditRegistration && (
              <button
                type="button"
                onClick={onEditRegistration}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/40 bg-[#051b2f] px-3.5 py-2 text-xs font-medium text-cyan-200 transition hover:border-cyan-200 hover:text-white"
              >
                <span>Update Registration</span>
              </button>
            )}
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-[#07142b] px-4 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Assigned Assessments
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {publishedExams.length} active exams · {mySubmissions.length} submitted attempts
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-slate-900/80 p-1">
            {(['all', 'available', 'completed'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                  filter === tab
                    ? 'bg-[#00e5ff]/20 text-[#22eaff]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {visibleExams.map((exam) => {
            const previous = latestByExamId.get(exam.id);
            return (
              <article
                key={exam.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#071226]/90 p-6 backdrop-blur-md transition hover:border-[#00e5ff]/45"
              >
                <div>
                  <p className="text-xs text-slate-400">
                    <span className="font-mono text-[#22eaff]">{exam.code}</span>
                    {' · '}
                    {exam.category}
                  </p>
                  <h2 className="mt-1.5 font-display text-xl font-bold text-white">
                    {exam.title}
                  </h2>
                  <p className="mt-2 text-xs tabular-nums text-slate-400">
                    {exam.questions.length} questions · {exam.durationMinutes} min · Pass{' '}
                    {exam.passingScore}%
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
                  {previous ? (
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        previous.passed ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      Last score: {previous.scorePercent}% ({previous.passed ? 'Passed' : 'Failed'})
                      · {formatRelativeDate(previous.submittedAt)}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">Not attempted yet</span>
                  )}

                  <div className="flex items-center gap-2">
                    {previous && (
                      <button
                        type="button"
                        onClick={() => setReviewSubmission(previous)}
                        className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
                      >
                        Review
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startExam(exam)}
                      className="rounded-xl bg-[#00e5ff] px-4 py-2 font-display text-xs font-bold text-[#021b2d] transition hover:bg-[#52eeff]"
                    >
                      {previous ? 'Retake Exam' : 'Start Exam'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {visibleExams.length === 0 && (
          <div className="rounded-2xl border border-slate-800 bg-[#071226]/85 p-10 text-center">
            <p className="text-sm text-slate-300">No exams in this view right now.</p>
          </div>
        )}
      </div>
    </div>
  );
}
