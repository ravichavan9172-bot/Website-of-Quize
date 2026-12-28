import { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Building2,
  Download,
  FileCheck2,
  LogOut,
  Pencil,
  Plus,
  Search,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import type {
  AuthSession,
  Exam,
  ExamLevelScope,
  ExamQuestion,
  ExamSubmission,
  RegisteredStudent,
  School,
} from '../types/portal';
import {
  computeDashboardMetrics,
  computeSchoolTopperReports,
  filterExams,
  filterSubmissions,
  formatDuration,
  formatRelativeDate,
  formatSubmissionsCsv,
  getUniqueZones,
  upsertQuestionInExam,
} from '../utils/portalLogic';
import { BrandMark } from './BrandMark';
import { ReportsPanel } from './admin/ReportsPanel';
import { SchoolsPanel } from './admin/SchoolsPanel';

interface AdminDashboardProps {
  session: AuthSession;
  exams: Exam[];
  schools: School[];
  registeredStudents: RegisteredStudent[];
  submissions: ExamSubmission[];
  onCreateExam: (exam: Exam) => void;
  onUpdateExam: (exam: Exam) => void;
  onDeleteExam: (examId: string) => void;
  onCreateSchool: (school: School) => void;
  onUpdateSchool: (school: School) => void;
  onDeleteSchool: (schoolId: string) => void;
  onSignOut: () => void;
}

type AdminTab = 'overview' | 'exams' | 'schools' | 'results' | 'reports';

export function AdminDashboard({
  session,
  exams,
  schools,
  registeredStudents,
  submissions,
  onCreateExam,
  onUpdateExam,
  onDeleteExam,
  onCreateSchool,
  onUpdateSchool,
  onDeleteSchool,
  onSignOut,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [examQuery, setExamQuery] = useState('');
  const [examStatusFilter, setExamStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [resultQuery, setResultQuery] = useState('');
  const [resultFilter, setResultFilter] = useState<'all' | 'passed' | 'failed'>('all');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newCategory, setNewCategory] = useState('5th to 7th Standard');
  const [newLevel, setNewLevel] = useState<ExamLevelScope>('Level A');
  const [newDuration, setNewDuration] = useState('15');
  const [newPassScore, setNewPassScore] = useState('60');
  const [createError, setCreateError] = useState<string | null>(null);

  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [qPrompt, setQPrompt] = useState('');
  const [qOptions, setQOptions] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState(0);
  const [qExplanation, setQExplanation] = useState('');
  const [qError, setQError] = useState<string | null>(null);
  const qPromptRef = useRef<HTMLTextAreaElement | null>(null);

  const metrics = useMemo(() => computeDashboardMetrics(exams, submissions), [exams, submissions]);
  const overviewReport = useMemo(
    () => computeSchoolTopperReports(submissions, schools),
    [submissions, schools]
  );
  const activeZones = useMemo(() => getUniqueZones(schools), [schools]);
  const filteredExams = useMemo(
    () => filterExams(exams, examQuery, examStatusFilter),
    [exams, examQuery, examStatusFilter]
  );
  const filteredSubmissions = useMemo(
    () => filterSubmissions(submissions, resultQuery, resultFilter),
    [submissions, resultQuery, resultFilter]
  );
  const selectedExam = useMemo(
    () => exams.find((exam) => exam.id === selectedExamId) ?? null,
    [exams, selectedExamId]
  );
  const editingQuestionIndex = useMemo(
    () =>
      selectedExam && editingQuestionId
        ? selectedExam.questions.findIndex((q) => q.id === editingQuestionId)
        : -1,
    [selectedExam, editingQuestionId]
  );

  const handleCreateExamSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const title = newTitle.trim();
    const code = newCode.trim().toUpperCase();
    const duration = Number(newDuration);
    const passScore = Number(newPassScore);

    if (!title || !code) {
      setCreateError('Enter both an exam title and a short exam code.');
      return;
    }
    if (!Number.isFinite(duration) || duration < 1 || duration > 180) {
      setCreateError('Duration must be between 1 and 180 minutes.');
      return;
    }
    if (!Number.isFinite(passScore) || passScore < 1 || passScore > 100) {
      setCreateError('Passing score must be between 1 and 100%.');
      return;
    }

    const created: Exam = {
      id: `exam-${Date.now()}`,
      code,
      title,
      category: newCategory.trim() || 'General',
      level: newLevel,
      durationMinutes: Math.round(duration),
      passingScore: Math.round(passScore),
      status: 'draft',
      createdAt: new Date().toISOString(),
      questions: [],
    };
    onCreateExam(created);
    setNewTitle('');
    setNewCode('');
    setNewLevel('Level A');
    setNewDuration('15');
    setNewPassScore('60');
    setCreateError(null);
    setShowCreateModal(false);
    setActiveTab('exams');
    setSelectedExamId(created.id);
  };

  const resetQuestionForm = () => {
    setEditingQuestionId(null);
    setQPrompt('');
    setQOptions(['', '', '', '']);
    setQCorrect(0);
    setQExplanation('');
    setQError(null);
  };

  const handleSaveQuestion = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedExam) return;
    const prompt = qPrompt.trim();
    const trimmedOptions = qOptions.map((opt) => opt.trim()) as [string, string, string, string];
    if (!prompt || trimmedOptions.some((opt) => !opt)) {
      setQError('Provide a question prompt and all four answer options.');
      return;
    }

    const questionPayload: ExamQuestion = {
      id: editingQuestionId ?? `q-${Date.now()}`,
      prompt,
      options: trimmedOptions,
      correctIndex: qCorrect,
      explanation: qExplanation.trim() || 'Correct option verified by the exam administrator.',
    };
    onUpdateExam(upsertQuestionInExam(selectedExam, questionPayload));
    resetQuestionForm();
  };

  const handleEditQuestion = (question: ExamQuestion) => {
    setEditingQuestionId(question.id);
    setQPrompt(question.prompt);
    setQOptions([...question.options] as [string, string, string, string]);
    setQCorrect(question.correctIndex);
    setQExplanation(question.explanation);
    setQError(null);
    window.setTimeout(() => {
      qPromptRef.current?.focus();
    }, 30);
  };

  const handleDeleteQuestion = (questionId: string) => {
    if (!selectedExam) return;
    onUpdateExam({
      ...selectedExam,
      questions: selectedExam.questions.filter((q) => q.id !== questionId),
    });
    if (editingQuestionId === questionId) {
      resetQuestionForm();
    }
  };

  const handleTogglePublish = (exam: Exam) => {
    if (exam.status === 'draft' && exam.questions.length === 0) {
      setSelectedExamId(exam.id);
      setQError('Add at least one question before publishing this exam.');
      return;
    }
    onUpdateExam({
      ...exam,
      status: exam.status === 'published' ? 'draft' : 'published',
    });
  };

  const handleExportCsv = () => {
    const csv = formatSubmissionsCsv(filteredSubmissions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `exam-results-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof BarChart3 }> = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'exams', label: 'Exams & Questions', icon: BookOpen },
    { id: 'schools', label: 'Schools & Zones', icon: Building2 },
    { id: 'results', label: 'Results', icon: FileCheck2 },
    { id: 'reports', label: 'Reports', icon: Trophy },
  ];

  const tabMeta: Record<AdminTab, { crumb: string; heading: string }> = {
    overview: { crumb: 'Overview', heading: 'Assessment Overview' },
    exams: { crumb: 'Exams & Questions', heading: 'Exams & Question Bank' },
    schools: { crumb: 'Schools & Zones', heading: 'Schools & Registration Zones' },
    results: { crumb: 'Results', heading: 'Candidate Results' },
    reports: { crumb: 'Reports', heading: 'School-wise Topper Reports' },
  };

  return (
    <div className="relative z-10 flex min-h-screen flex-col text-white md:flex-row">
      {/* Custom Admin Dashboard hexagon background */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#07070c]" aria-hidden="true">
        <img
          src="/assets/aistudio/background_image_exam_8d8d4bc1.PNG"
          alt=""
          className="h-full w-full scale-[1.1] origin-top-left object-cover select-none"
          draggable={false}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#05060e]/52 via-[#060713]/46 to-[#050611]/62" />
      </div>

      {/* Sidebar navigation */}
      <aside className="flex w-full shrink-0 flex-col border-b border-white/18 bg-[#070814]/88 backdrop-blur-md md:w-[276px] md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-4 py-5 md:block">
          <BrandMark
            size="sm"
            subtitle="Administrator Workspace"
            subtitleClassName="text-white"
          />
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 px-3 py-1.5 text-xs font-medium text-white transition hover:border-white/55 hover:bg-white/10 md:hidden"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:gap-1 md:px-3 md:pb-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                  active
                    ? 'bg-[#39ff6b]/22 text-white ring-1 ring-[#39ff6b]/50'
                    : 'text-white hover:bg-white/12'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden border-t border-white/15 p-4 md:block">
          <div className="mb-3 min-w-0">
            <p className="truncate text-sm font-semibold text-white">{session.name}</p>
            <p className="truncate text-xs text-white">{session.email}</p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-3 py-2 text-xs font-medium text-white transition hover:border-white/55 hover:bg-white/16"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <main className="flex-1 overflow-y-auto px-5 py-6 pb-24 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-[1160px]">
          <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-white/18 pb-5">
            <div>
              <p className="text-xs font-medium text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                Admin Console / {tabMeta[activeTab].crumb}
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {tabMeta[activeTab].heading}
              </h1>
            </div>
            <div className="flex items-center gap-2.5">
              {activeTab === 'results' && (
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={filteredSubmissions.length === 0}
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-white/30 bg-[#080a16]/88 px-4 py-2 text-xs font-semibold text-white transition hover:border-white/55 disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  <span>Download CSV</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[#39ff6b] px-4 py-2 font-display text-xs font-bold text-[#031d11] transition hover:bg-[#61ff88]"
              >
                <Plus className="h-4 w-4" />
                <span>Create Exam</span>
              </button>
            </div>
          </header>

          {activeTab === 'overview' && (
            <div className="space-y-8">
              <section
                aria-label="Key portal metrics"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                {[
                  {
                    label: 'Total Exams',
                    value: metrics.totalExams,
                    detail: `${metrics.publishedExams} published`,
                  },
                  {
                    label: 'Schools & Zones',
                    value: schools.length,
                    detail: `${activeZones.length} active zones`,
                  },
                  {
                    label: 'Average Score',
                    value: `${metrics.averageScore}%`,
                    detail: `${metrics.totalSubmissions} submissions`,
                  },
                  {
                    label: 'Overall Topper',
                    value: overviewReport.overallTopper
                      ? `${overviewReport.overallTopper.scorePercent}%`
                      : '—',
                    detail: overviewReport.overallTopper
                      ? `${overviewReport.overallTopper.studentName} · ${formatDuration(overviewReport.overallTopper.timeSpentSeconds)}`
                      : 'No ranked attempts',
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-white/20 bg-[#080a16]/86 p-5 backdrop-blur-md"
                  >
                    <p className="text-xs font-semibold text-white">{stat.label}</p>
                    <p className="mt-2 font-display text-3xl font-bold tabular-nums text-white">
                      {stat.value}
                    </p>
                    <p className="mt-1 truncate text-xs text-white" title={stat.detail}>
                      {stat.detail}
                    </p>
                  </div>
                ))}
              </section>

              {/* School Toppers snapshot */}
              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)]">
                    School-wise Toppers Snapshot (Rank 1 & Rank 2)
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('reports')}
                    className="text-xs font-semibold text-white underline decoration-[#39ff6b] underline-offset-4 drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)] transition hover:text-[#61ff88]"
                  >
                    Open full topper report
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {overviewReport.schoolReports.slice(0, 4).map((schoolReport) => (
                    <div
                      key={schoolReport.schoolId}
                      className="rounded-2xl border border-white/20 bg-[#080a16]/86 p-4 backdrop-blur-md"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-white/12 pb-2.5">
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-sm font-bold text-white">
                            {schoolReport.schoolName}
                          </h3>
                          <p className="text-xs text-white">{schoolReport.zone}</p>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-white">
                          Avg {schoolReport.averageScore}%
                        </span>
                      </div>
                      <div className="mt-2.5 space-y-1.5 text-xs text-white">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate">
                            <strong className="mr-1.5 text-amber-200">Rank 1:</strong>
                            {schoolReport.rank1 ? schoolReport.rank1.studentName : '—'}
                          </span>
                          {schoolReport.rank1 && (
                            <span className="shrink-0 font-mono tabular-nums">
                              {schoolReport.rank1.scorePercent}% ·{' '}
                              {formatDuration(schoolReport.rank1.timeSpentSeconds)}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate">
                            <strong className="mr-1.5 text-[#7cf3ff]">Rank 2:</strong>
                            {schoolReport.rank2 ? schoolReport.rank2.studentName : '—'}
                          </span>
                          {schoolReport.rank2 && (
                            <span className="shrink-0 font-mono tabular-nums">
                              {schoolReport.rank2.scorePercent}% ·{' '}
                              {formatDuration(schoolReport.rank2.timeSpentSeconds)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)]">
                    Recent Submissions
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('results')}
                    className="text-xs font-semibold text-white underline decoration-[#39ff6b] underline-offset-4 drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)] transition hover:text-[#61ff88]"
                  >
                    View all results
                  </button>
                </div>
                <div className="overflow-x-auto rounded-2xl border border-white/20 bg-[#080a16]/86 backdrop-blur-md">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="border-b border-white/15 text-xs font-semibold text-white">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Candidate</th>
                        <th className="px-5 py-3 font-semibold">Exam</th>
                        <th className="px-5 py-3 text-right font-semibold">Score</th>
                        <th className="px-5 py-3 font-semibold">Outcome</th>
                        <th className="px-5 py-3 text-right font-semibold">Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {submissions.slice(0, 5).map((sub) => (
                        <tr key={sub.id} className="transition hover:bg-white/6">
                          <td className="px-5 py-3.5">
                            <span className="block font-semibold text-white">{sub.studentName}</span>
                            <span className="text-xs text-white">{sub.studentId}</span>
                          </td>
                          <td className="px-5 py-3.5 text-white">
                            {sub.examCode} · {sub.examTitle}
                          </td>
                          <td className="px-5 py-3.5 text-right font-mono font-semibold tabular-nums text-white">
                            {sub.scorePercent}%
                          </td>
                          <td
                            className={`px-5 py-3.5 text-xs font-bold ${
                              sub.passed ? 'text-emerald-200' : 'text-rose-200'
                            }`}
                          >
                            {sub.passed ? 'Passed' : 'Failed'}
                          </td>
                          <td className="px-5 py-3.5 text-right text-xs text-white">
                            {formatRelativeDate(sub.submittedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {submissions.length === 0 && (
                    <p className="px-5 py-8 text-center text-sm text-white">
                      No submissions recorded yet.
                    </p>
                  )}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'exams' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full max-w-sm">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white" />
                  <input
                    type="search"
                    value={examQuery}
                    onChange={(event) => setExamQuery(event.target.value)}
                    placeholder="Search exams by title, code, or category"
                    aria-label="Search exams"
                    className="w-full rounded-xl border border-white/25 bg-[#080a16]/88 py-2 pl-10 pr-4 text-sm text-white placeholder:text-white/75 focus:border-[#39ff6b]/70 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1 rounded-xl border border-white/20 bg-[#080a16]/88 p-1">
                  {(['all', 'published', 'draft'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setExamStatusFilter(status)}
                      className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                        examStatusFilter === status
                          ? 'bg-white/20 text-white'
                          : 'text-white hover:bg-white/10'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="space-y-3 lg:col-span-5">
                  {filteredExams.map((exam) => {
                    const isSelected = selectedExam?.id === exam.id;
                    return (
                      <div
                        key={exam.id}
                        className={`rounded-2xl border p-4 backdrop-blur-md transition ${
                          isSelected
                            ? 'border-[#39ff6b]/70 bg-[#081f1a]/88'
                            : 'border-white/20 bg-[#080a16]/86 hover:border-white/35'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs text-white">
                              <span className="font-mono font-medium text-white">{exam.code}</span>
                              {exam.level ? ` · ${exam.level}` : ''}
                              {' · '}
                              {exam.category}
                              {' · '}
                              <span
                                className={
                                  exam.status === 'published'
                                    ? 'font-semibold text-emerald-200'
                                    : 'font-semibold text-amber-200'
                                }
                              >
                                {exam.status === 'published' ? 'Published' : 'Draft'}
                              </span>
                            </p>
                            <h3 className="mt-1 font-display text-base font-semibold text-white">
                              {exam.title}
                            </h3>
                            <p className="mt-1 text-xs tabular-nums text-white">
                              {exam.questions.length} questions · {exam.durationMinutes} min · Pass{' '}
                              {exam.passingScore}%
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/15 pt-3">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedExamId(exam.id);
                              resetQuestionForm();
                            }}
                            className="rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:border-white/55 hover:bg-white/16"
                          >
                            Manage Questions
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTogglePublish(exam)}
                            className="rounded-lg border border-[#39ff6b]/55 bg-[#39ff6b]/14 px-3 py-1.5 text-xs font-medium text-white transition hover:border-[#39ff6b] hover:bg-[#39ff6b]/22"
                          >
                            {exam.status === 'published' ? 'Move to Draft' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteExam(exam.id);
                              if (selectedExamId === exam.id) setSelectedExamId(null);
                            }}
                            aria-label={`Delete exam ${exam.title}`}
                            className="ml-auto rounded-lg p-1.5 text-white transition hover:bg-rose-950/60 hover:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {filteredExams.length === 0 && (
                    <div className="rounded-2xl border border-white/20 bg-[#080a16]/86 p-8 text-center">
                      <p className="text-sm text-white">No exams match your filter.</p>
                      <button
                        type="button"
                        onClick={() => setShowCreateModal(true)}
                        className="mt-3 text-xs font-semibold text-white underline decoration-[#39ff6b] underline-offset-4 hover:text-[#61ff88]"
                      >
                        Create your first exam
                      </button>
                    </div>
                  )}
                </div>

                {/* Question bank editor panel */}
                <div className="lg:col-span-7">
                  {selectedExam ? (
                    <div className="rounded-2xl border border-white/20 bg-[#080a16]/88 p-5 backdrop-blur-md sm:p-6">
                      <div className="mb-5 flex items-start justify-between gap-4 border-b border-white/15 pb-4">
                        <div>
                          <p className="font-mono text-xs font-semibold text-white">{selectedExam.code}</p>
                          <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                            {selectedExam.title}
                          </h2>
                          <p className="mt-1 text-xs text-white">
                            {selectedExam.questions.length} questions configured
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedExamId(null);
                            resetQuestionForm();
                          }}
                          aria-label="Close question editor"
                          className="rounded-lg p-1.5 text-white hover:bg-white/12"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mb-6 space-y-3">
                        {selectedExam.questions.map((question, idx) => {
                          const isEditingThis = editingQuestionId === question.id;
                          return (
                            <div
                              key={question.id}
                              className={`rounded-xl border-b border-white/12 pb-3 last:border-b-0 ${
                                isEditingThis ? 'bg-[#39ff6b]/12 p-3 ring-1 ring-[#39ff6b]/45' : ''
                              }`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <p className="text-sm font-medium text-white">
                                  <span className="mr-1.5 font-mono text-xs text-white">
                                    Q{idx + 1}.
                                  </span>
                                  {question.prompt}
                                </p>
                                <div className="flex shrink-0 items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleEditQuestion(question)}
                                    aria-label={`Edit question ${idx + 1}`}
                                    className="rounded p-1.5 text-white transition hover:bg-white/15"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteQuestion(question.id)}
                                    aria-label={`Delete question ${idx + 1}`}
                                    className="rounded p-1.5 text-white transition hover:bg-rose-950/60 hover:text-rose-200"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                              <ul className="mt-2 grid grid-cols-1 gap-1 text-xs sm:grid-cols-2">
                                {question.options.map((opt, optIdx) => (
                                  <li
                                    key={`${question.id}-${optIdx}`}
                                    className={
                                      optIdx === question.correctIndex
                                        ? 'font-semibold text-emerald-200'
                                        : 'text-white'
                                    }
                                  >
                                    {String.fromCharCode(65 + optIdx)}. {opt}
                                    {optIdx === question.correctIndex ? ' (Correct)' : ''}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          );
                        })}
                        {selectedExam.questions.length === 0 && (
                          <p className="rounded-xl bg-white/8 px-4 py-4 text-xs text-white">
                            This exam has no questions yet. Add a question below to prepare it for
                            publishing.
                          </p>
                        )}
                      </div>

                      <form onSubmit={handleSaveQuestion} className="space-y-3 border-t border-white/15 pt-5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-sm font-semibold text-white">
                            {editingQuestionId
                              ? `Edit Question #${editingQuestionIndex + 1}`
                              : 'Add Multiple-Choice Question'}
                          </h3>
                          {editingQuestionId && (
                            <button
                              type="button"
                              onClick={resetQuestionForm}
                              className="text-xs font-medium text-white underline underline-offset-4 hover:text-[#61ff88]"
                            >
                              Cancel Edit
                            </button>
                          )}
                        </div>
                        <div>
                          <label
                            htmlFor="new-q-prompt"
                            className="mb-1 block text-xs font-medium text-white"
                          >
                            Question prompt
                          </label>
                          <textarea
                            ref={qPromptRef}
                            id="new-q-prompt"
                            rows={2}
                            value={qPrompt}
                            onChange={(event) => setQPrompt(event.target.value)}
                            placeholder="Enter the question text..."
                            className="w-full rounded-xl border border-white/25 bg-[#040610] px-3.5 py-2 text-sm text-white placeholder:text-white/75 focus:border-[#39ff6b]/70 focus:outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {qOptions.map((val, optIdx) => (
                            <div key={optIdx}>
                              <label
                                htmlFor={`q-opt-${optIdx}`}
                                className="mb-1 block text-xs font-medium text-white"
                              >
                                Option {String.fromCharCode(65 + optIdx)}
                              </label>
                              <input
                                id={`q-opt-${optIdx}`}
                                type="text"
                                value={val}
                                onChange={(event) => {
                                  const next = [...qOptions] as [string, string, string, string];
                                  next[optIdx] = event.target.value;
                                  setQOptions(next);
                                }}
                                placeholder={`Choice ${String.fromCharCode(65 + optIdx)}`}
                                className="w-full rounded-xl border border-white/25 bg-[#040610] px-3 py-2 text-xs text-white placeholder:text-white/75 focus:border-[#39ff6b]/70 focus:outline-none"
                              />
                            </div>
                          ))}
                        </div>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                          <div>
                            <label
                              htmlFor="q-correct"
                              className="mb-1 block text-xs font-medium text-white"
                            >
                              Correct option
                            </label>
                            <select
                              id="q-correct"
                              value={qCorrect}
                              onChange={(event) => setQCorrect(Number(event.target.value))}
                              className="w-full rounded-xl border border-white/25 bg-[#040610] px-3 py-2 text-xs text-white focus:border-[#39ff6b]/70 focus:outline-none"
                            >
                              <option value={0}>Option A</option>
                              <option value={1}>Option B</option>
                              <option value={2}>Option C</option>
                              <option value={3}>Option D</option>
                            </select>
                          </div>
                          <div className="sm:col-span-2">
                            <label
                              htmlFor="q-explanation"
                              className="mb-1 block text-xs font-medium text-white"
                            >
                              Answer explanation (optional)
                            </label>
                            <input
                              id="q-explanation"
                              type="text"
                              value={qExplanation}
                              onChange={(event) => setQExplanation(event.target.value)}
                              placeholder="Shown to students during review"
                              className="w-full rounded-xl border border-white/25 bg-[#040610] px-3 py-2 text-xs text-white placeholder:text-white/75 focus:border-[#39ff6b]/70 focus:outline-none"
                            />
                          </div>
                        </div>
                        {qError && (
                          <p className="text-xs text-rose-200" role="alert">
                            {qError}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#39ff6b] px-4 py-2 font-display text-xs font-bold text-[#031d11] transition hover:bg-[#61ff88]"
                          >
                            {editingQuestionId ? (
                              <Pencil className="h-3.5 w-3.5" />
                            ) : (
                              <Plus className="h-3.5 w-3.5" />
                            )}
                            <span>{editingQuestionId ? 'Update Question' : 'Add Question'}</span>
                          </button>
                          {editingQuestionId && (
                            <button
                              type="button"
                              onClick={resetQuestionForm}
                              className="rounded-xl border border-white/30 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/12"
                            >
                              Cancel Edit
                            </button>
                          )}
                        </div>
                      </form>
                    </div>
                  ) : (
                    <div className="flex h-full min-h-[260px] items-center justify-center rounded-2xl border border-dashed border-white/30 bg-[#080a16]/78 p-8 text-center backdrop-blur-md">
                      <div>
                        <BookOpen className="mx-auto mb-3 h-7 w-7 text-white" />
                        <p className="text-sm font-semibold text-white">
                          Select an exam to edit its questions
                        </p>
                        <p className="mt-1 text-xs text-white">
                          Published exams appear immediately inside the Exam Portal.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'schools' && (
            <SchoolsPanel
              schools={schools}
              registeredStudents={registeredStudents}
              submissions={submissions}
              onCreateSchool={onCreateSchool}
              onUpdateSchool={onUpdateSchool}
              onDeleteSchool={onDeleteSchool}
            />
          )}

          {activeTab === 'results' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative w-full max-w-sm">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white" />
                  <input
                    type="search"
                    value={resultQuery}
                    onChange={(event) => setResultQuery(event.target.value)}
                    placeholder="Search candidate, school, zone, or exam"
                    aria-label="Search results"
                    className="w-full rounded-xl border border-white/25 bg-[#080a16]/88 py-2 pl-10 pr-4 text-sm text-white placeholder:text-white/75 focus:border-[#39ff6b]/70 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1 rounded-xl border border-white/20 bg-[#080a16]/88 p-1">
                  {(['all', 'passed', 'failed'] as const).map((outcome) => (
                    <button
                      key={outcome}
                      type="button"
                      onClick={() => setResultFilter(outcome)}
                      className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                        resultFilter === outcome
                          ? 'bg-white/20 text-white'
                          : 'text-white hover:bg-white/10'
                      }`}
                    >
                      {outcome}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-white/20 bg-[#080a16]/86 backdrop-blur-md">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead className="border-b border-white/15 text-xs font-semibold text-white">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Candidate</th>
                      <th className="px-4 py-3 font-semibold">School & Zone</th>
                      <th className="px-4 py-3 font-semibold">Exam</th>
                      <th className="px-4 py-3 text-right font-semibold">Correct</th>
                      <th className="px-4 py-3 text-right font-semibold">Score</th>
                      <th className="px-4 py-3 text-right font-semibold">Time</th>
                      <th className="px-4 py-3 font-semibold">Outcome</th>
                      <th className="px-4 py-3 text-right font-semibold">Submitted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {filteredSubmissions.map((sub) => (
                      <tr key={sub.id} className="transition hover:bg-white/6">
                        <td className="px-4 py-3.5">
                          <span className="block font-semibold text-white">{sub.studentName}</span>
                          <span className="text-xs text-white">{sub.studentEmail}</span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="block text-white">
                            {sub.schoolName ?? 'Unassigned School'}
                          </span>
                          <span className="text-xs text-white">{sub.zone ?? 'Unassigned'}</span>
                        </td>
                        <td className="px-4 py-3.5 text-white">
                          <span className="block">
                            {sub.examCode} · {sub.examTitle}
                          </span>
                          {(sub.standard || sub.examLevel || sub.medium) && (
                            <span className="text-xs text-white">
                              {[sub.standard ? `${sub.standard} Std` : '', sub.examLevel, sub.medium]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-white">
                          {sub.correctCount}/{sub.totalQuestions}
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-white">
                          {sub.scorePercent}%
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums text-white">
                          {formatDuration(sub.timeSpentSeconds)}
                        </td>
                        <td
                          className={`px-4 py-3.5 text-xs font-bold ${
                            sub.passed ? 'text-emerald-200' : 'text-rose-200'
                          }`}
                        >
                          {sub.passed ? 'Passed' : 'Failed'}
                        </td>
                        <td className="px-4 py-3.5 text-right text-xs text-white">
                          {formatRelativeDate(sub.submittedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredSubmissions.length === 0 && (
                  <p className="px-5 py-10 text-center text-sm text-white">
                    No matching candidate submissions found.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'reports' && (
            <ReportsPanel exams={exams} schools={schools} submissions={submissions} />
          )}
        </div>
      </main>

      {/* Create Exam modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#010714]/75 px-4 py-6 backdrop-blur-md"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowCreateModal(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-exam-title"
            className="animate-modal-enter w-full max-w-[460px] rounded-3xl border border-[#39ff6b]/40 bg-[#061329] p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h2
                id="create-exam-title"
                className="font-display text-xl font-bold text-white"
              >
                Create New Exam
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Close create exam dialog"
                className="rounded-lg p-1.5 text-white hover:bg-white/12"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateExamSubmit} className="space-y-4">
              <div>
                <label htmlFor="exam-title" className="mb-1 block text-xs text-white">
                  Exam title
                </label>
                <input
                  id="exam-title"
                  type="text"
                  value={newTitle}
                  onChange={(event) => setNewTitle(event.target.value)}
                  placeholder="Web Application Security"
                  className="w-full rounded-xl border border-white/25 bg-[#030c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-white/75 focus:border-[#39ff6b] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="exam-code" className="mb-1 block text-xs text-white">
                    Exam code
                  </label>
                  <input
                    id="exam-code"
                    type="text"
                    value={newCode}
                    onChange={(event) => setNewCode(event.target.value)}
                    placeholder="SEC-202"
                    className="w-full rounded-xl border border-white/25 bg-[#030c1c] px-3.5 py-2.5 font-mono text-sm uppercase text-white placeholder:text-white/75 focus:border-[#39ff6b] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="exam-category" className="mb-1 block text-xs text-white">
                    Category
                  </label>
                  <input
                    id="exam-category"
                    type="text"
                    value={newCategory}
                    onChange={(event) => setNewCategory(event.target.value)}
                    placeholder="5th to 7th Standard"
                    className="w-full rounded-xl border border-white/25 bg-[#030c1c] px-3.5 py-2.5 text-sm text-white placeholder:text-white/75 focus:border-[#39ff6b] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="exam-level" className="mb-1 block text-xs text-white">
                  Assigned Exam Level
                </label>
                <select
                  id="exam-level"
                  value={newLevel}
                  onChange={(event) => setNewLevel(event.target.value as ExamLevelScope)}
                  className="w-full rounded-xl border border-white/25 bg-[#030c1c] px-3.5 py-2.5 text-sm text-white focus:border-[#39ff6b] focus:outline-none"
                >
                  <option value="Level A">Level A (5th to 7th Standard)</option>
                  <option value="Level B">Level B (8th to 10th Standard)</option>
                  <option value="All">All Levels (5th to 10th)</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="exam-duration" className="mb-1 block text-xs text-white">
                    Duration (minutes)
                  </label>
                  <input
                    id="exam-duration"
                    type="number"
                    min={1}
                    max={180}
                    value={newDuration}
                    onChange={(event) => setNewDuration(event.target.value)}
                    className="w-full rounded-xl border border-white/25 bg-[#030c1c] px-3.5 py-2.5 font-mono text-sm tabular-nums text-white focus:border-[#39ff6b] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="exam-pass" className="mb-1 block text-xs text-white">
                    Passing score (%)
                  </label>
                  <input
                    id="exam-pass"
                    type="number"
                    min={1}
                    max={100}
                    value={newPassScore}
                    onChange={(event) => setNewPassScore(event.target.value)}
                    className="w-full rounded-xl border border-white/25 bg-[#030c1c] px-3.5 py-2.5 font-mono text-sm tabular-nums text-white focus:border-[#39ff6b] focus:outline-none"
                  />
                </div>
              </div>

              {createError && (
                <p className="text-xs text-rose-200" role="alert">
                  {createError}
                </p>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl border border-white/30 px-4 py-2 text-xs font-medium text-white transition hover:bg-white/12"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#39ff6b] px-4 py-2 font-display text-xs font-bold text-[#031d11] transition hover:bg-[#61ff88]"
                >
                  Save Exam
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
