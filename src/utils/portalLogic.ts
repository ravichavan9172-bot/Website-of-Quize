import { DEMO_ACCOUNTS } from '../data/seedData';
import type {
  AuthSession,
  Exam,
  ExamLevel,
  ExamMedium,
  ExamQuestion,
  ExamSubmission,
  MotionSpeed,
  RankedSubmission,
  RegisteredStudent,
  SceneId,
  ScenePreferences,
  School,
  SchoolTopperReport,
  ScoreBucket,
  StandardGrade,
  UserRole,
  ZoneStat,
} from '../types/portal';

const LEVEL_A_STANDARDS: ReadonlySet<StandardGrade> = new Set(['5th', '6th', '7th']);
const VALID_STANDARDS: ReadonlySet<string> = new Set(['5th', '6th', '7th', '8th', '9th', '10th']);
const VALID_MEDIUMS: ReadonlySet<string> = new Set(['English', 'Hindi']);

export function getExamLevelForStandard(standard: StandardGrade): ExamLevel {
  return LEVEL_A_STANDARDS.has(standard) ? 'Level A' : 'Level B';
}

export function getSchoolsForZone(schools: School[], zone: string): School[] {
  const normalizedZone = zone.trim().toLowerCase();
  if (!normalizedZone) return [];
  return schools.filter((school) => school.zone.trim().toLowerCase() === normalizedZone);
}

export function validateQuizRegistration(
  input: {
    fullName: string;
    mobile: string;
    zone: string;
    schoolId: string;
    standard: string;
    medium: string;
  },
  schools: School[]
): {
  valid: boolean;
  error?: string;
  normalizedMobile?: string;
  selectedSchool?: School;
  examLevel?: ExamLevel;
} {
  const fullName = input.fullName.trim();
  const digits = input.mobile.replace(/\D/g, '');
  const zone = input.zone.trim();
  const standard = input.standard.trim();
  const medium = input.medium.trim();

  if (!fullName || fullName.length < 2) {
    return { valid: false, error: 'Enter your full name.' };
  }
  if (digits.length !== 10) {
    return { valid: false, error: 'Enter a valid 10-digit mobile number.' };
  }
  if (!zone) {
    return { valid: false, error: 'Select a zone.' };
  }
  const zoneSchools = getSchoolsForZone(schools, zone);
  const selectedSchool = zoneSchools.find((school) => school.id === input.schoolId);
  if (!selectedSchool) {
    return { valid: false, error: 'Select a school in the chosen zone.' };
  }
  if (!VALID_STANDARDS.has(standard)) {
    return { valid: false, error: 'Select your standard (5th to 10th).' };
  }
  if (!VALID_MEDIUMS.has(medium)) {
    return { valid: false, error: 'Select a quiz medium (English or Hindi).' };
  }

  return {
    valid: true,
    normalizedMobile: digits,
    selectedSchool,
    examLevel: getExamLevelForStandard(standard as StandardGrade),
  };
}

export function getPublishedExamsForLevel(exams: Exam[], level?: ExamLevel): Exam[] {
  const published = exams.filter((exam) => exam.status === 'published' && exam.questions.length > 0);
  if (!level) return published;

  return published
    .filter((exam) => !exam.level || exam.level === 'All' || exam.level === level)
    .sort((a, b) => {
      const aExact = a.level === level ? 0 : 1;
      const bExact = b.level === level ? 0 : 1;
      return aExact - bExact;
    });
}

export function getLocalizedQuestionText(
  question: ExamQuestion,
  medium?: ExamMedium
): {
  prompt: string;
  options: [string, string, string, string];
  explanation: string;
  isHindi: boolean;
} {
  const hasHindi =
    medium === 'Hindi' &&
    Boolean(question.promptHi?.trim()) &&
    Array.isArray(question.optionsHi) &&
    question.optionsHi.length === 4 &&
    question.optionsHi.every((opt) => Boolean(opt?.trim()));

  if (hasHindi && question.promptHi && question.optionsHi) {
    return {
      prompt: question.promptHi,
      options: question.optionsHi,
      explanation: question.explanationHi?.trim() || question.explanation,
      isHindi: true,
    };
  }

  return {
    prompt: question.prompt,
    options: question.options,
    explanation: question.explanation,
    isHindi: false,
  };
}

const VALID_SCENES: ReadonlySet<SceneId> = new Set([
  'cyber-biometric',
  'neural-matrix',
  'quantum-aurora',
  'biometric-vault',
]);

const VALID_SPEEDS: ReadonlySet<MotionSpeed> = new Set(['calm', 'live', 'turbo']);

export function validateLoginInput(email: string, password: string): {
  valid: boolean;
  emailError?: string;
  passwordError?: string;
} {
  const trimmedEmail = email.trim();
  const trimmedPassword = password.trim();
  let emailError: string | undefined;
  let passwordError: string | undefined;

  if (!trimmedEmail) {
    emailError = 'Enter your email address or account ID.';
  } else if (trimmedEmail.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    emailError = 'Enter a valid email address.';
  }

  if (!trimmedPassword) {
    passwordError = 'Enter your password.';
  } else if (trimmedPassword.length < 4) {
    passwordError = 'Password must be at least 4 characters.';
  }

  return {
    valid: !emailError && !passwordError,
    emailError,
    passwordError,
  };
}

export function authenticateUser(
  role: UserRole,
  identifierOrEmail: string,
  password: string,
  registeredStudents: RegisteredStudent[] = []
): { session: AuthSession | null; error?: string } {
  const validation = validateLoginInput(identifierOrEmail, password);
  if (!validation.valid) {
    return {
      session: null,
      error: validation.emailError ?? validation.passwordError ?? 'Check your credentials.',
    };
  }

  const target = DEMO_ACCOUNTS[role];
  const normalizedInput = identifierOrEmail.trim().toLowerCase();
  const matchesDemo =
    normalizedInput === target.email.toLowerCase() ||
    normalizedInput === target.identifier.toLowerCase();

  if (matchesDemo && password === target.password) {
    return {
      session: {
        role: target.role,
        name: target.name,
        email: target.email,
        identifier: target.identifier,
        signedInAt: new Date().toISOString(),
        schoolId: target.schoolId,
        schoolName: target.schoolName,
        zone: target.zone,
      },
    };
  }

  if (role === 'student' && registeredStudents.length > 0) {
    const matchedStudent = registeredStudents.find(
      (student) =>
        student.email.toLowerCase() === normalizedInput ||
        student.identifier.toLowerCase() === normalizedInput
    );
    if (matchedStudent && matchedStudent.password === password) {
      return {
        session: {
          role: 'student',
          name: matchedStudent.name,
          email: matchedStudent.email,
          identifier: matchedStudent.identifier,
          schoolId: matchedStudent.schoolId,
          schoolName: matchedStudent.schoolName,
          zone: matchedStudent.zone,
          signedInAt: new Date().toISOString(),
        },
      };
    }
  }

  return {
    session: null,
    error:
      role === 'admin'
        ? 'Invalid admin credentials. Use admin@portal.edu / admin123 for demo access.'
        : 'Invalid student credentials. Sign in with student@portal.edu / exam2026 or register your account.',
  };
}

export function authenticateStudentByPassword(
  password: string,
  registeredStudents: RegisteredStudent[] = []
): { session: AuthSession | null; error?: string } {
  const trimmed = password.trim();
  if (!trimmed) {
    return { session: null, error: 'Enter your password.' };
  }
  if (trimmed.length < 4) {
    return { session: null, error: 'Password must be at least 4 characters.' };
  }

  const demo = DEMO_ACCOUNTS.student;
  if (password === demo.password) {
    return {
      session: {
        role: 'student',
        name: demo.name,
        email: demo.email,
        identifier: demo.identifier,
        mobile: demo.mobile,
        schoolId: demo.schoolId,
        schoolName: demo.schoolName,
        zone: demo.zone,
        standard: demo.standard,
        examLevel: demo.standard ? getExamLevelForStandard(demo.standard) : undefined,
        medium: demo.medium,
        registeredForQuiz: false,
        signedInAt: new Date().toISOString(),
      },
    };
  }

  const matched = registeredStudents.find((student) => student.password === password);
  if (matched) {
    return {
      session: {
        role: 'student',
        name: matched.name,
        email: matched.email,
        identifier: matched.identifier,
        mobile: matched.mobile,
        schoolId: matched.schoolId,
        schoolName: matched.schoolName,
        zone: matched.zone,
        standard: matched.standard,
        examLevel: matched.examLevel ?? (matched.standard ? getExamLevelForStandard(matched.standard) : undefined),
        medium: matched.medium,
        registeredForQuiz: false,
        signedInAt: new Date().toISOString(),
      },
    };
  }

  return {
    session: null,
    error: 'Invalid password. Use exam2026 to unlock the registration form.',
  };
}

export function gradeExamAttempt(
  exam: Exam,
  answers: Record<string, number>,
  timeSpentSeconds: number
): Omit<ExamSubmission, 'id' | 'studentName' | 'studentEmail' | 'studentId' | 'submittedAt'> {
  const totalQuestions = exam.questions.length;
  let correctCount = 0;
  let unansweredCount = 0;

  for (const question of exam.questions) {
    const chosen = answers[question.id];
    if (chosen === undefined || chosen === null) {
      unansweredCount += 1;
    } else if (chosen === question.correctIndex) {
      correctCount += 1;
    }
  }

  const scorePercent =
    totalQuestions === 0 ? 0 : Math.round((correctCount / totalQuestions) * 100);
  const passed = scorePercent >= exam.passingScore;

  return {
    examId: exam.id,
    examTitle: exam.title,
    examCode: exam.code,
    answers: { ...answers },
    correctCount,
    totalQuestions,
    unansweredCount,
    scorePercent,
    passed,
    timeSpentSeconds: Math.max(0, Math.round(timeSpentSeconds)),
  };
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatRelativeDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function escapeCsvCell(value: string | number | boolean): string {
  const raw = String(value);
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function formatSubmissionsCsv(submissions: ExamSubmission[]): string {
  const headers = [
    'Submission ID',
    'Student Name',
    'Student ID',
    'Mobile',
    'Email',
    'School',
    'Zone',
    'Standard',
    'Level',
    'Medium',
    'Exam Code',
    'Exam Title',
    'Score (%)',
    'Correct',
    'Total',
    'Status',
    'Time Spent (s)',
    'Submitted At',
  ];

  const rows = submissions.map((sub) => [
    sub.id,
    sub.studentName,
    sub.studentId,
    sub.mobile ?? '',
    sub.studentEmail,
    sub.schoolName ?? 'Unassigned',
    sub.zone ?? 'Unassigned',
    sub.standard ?? '',
    sub.examLevel ?? '',
    sub.medium ?? '',
    sub.examCode,
    sub.examTitle,
    sub.scorePercent,
    sub.correctCount,
    sub.totalQuestions,
    sub.passed ? 'Passed' : 'Failed',
    sub.timeSpentSeconds,
    sub.submittedAt,
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export function upsertQuestionInExam(exam: Exam, question: ExamQuestion): Exam {
  const existingIndex = exam.questions.findIndex((item) => item.id === question.id);
  if (existingIndex === -1) {
    return {
      ...exam,
      questions: [...exam.questions, question],
    };
  }
  const updatedQuestions = [...exam.questions];
  updatedQuestions[existingIndex] = question;
  return {
    ...exam,
    questions: updatedQuestions,
  };
}

export function validateSchoolInput(
  name: string,
  code: string,
  zone: string,
  existingSchools: School[],
  editingId?: string | null
): { valid: boolean; error?: string } {
  const trimmedName = name.trim();
  const trimmedCode = code.trim().toUpperCase();
  const trimmedZone = zone.trim();

  if (!trimmedName) {
    return { valid: false, error: 'Enter the school name.' };
  }
  if (!trimmedCode) {
    return { valid: false, error: 'Enter a short school code.' };
  }
  if (!trimmedZone) {
    return { valid: false, error: 'Select or enter a zone.' };
  }

  const duplicateCode = existingSchools.some(
    (school) => school.code.toUpperCase() === trimmedCode && school.id !== editingId
  );
  if (duplicateCode) {
    return { valid: false, error: `School code ${trimmedCode} is already in use.` };
  }

  return { valid: true };
}

export function getUniqueZones(schools: School[]): string[] {
  const set = new Set<string>();
  for (const school of schools) {
    const z = school.zone.trim();
    if (z) set.add(z);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function compareByMarkAndTime(a: ExamSubmission, b: ExamSubmission): number {
  if (b.scorePercent !== a.scorePercent) return b.scorePercent - a.scorePercent;
  if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
  if (a.timeSpentSeconds !== b.timeSpentSeconds) return a.timeSpentSeconds - b.timeSpentSeconds;
  return a.submittedAt.localeCompare(b.submittedAt);
}

export function computeSchoolTopperReports(
  submissions: ExamSubmission[],
  schools: School[],
  options: {
    examId?: string;
    zone?: string;
    level?: string;
    query?: string;
  } = {}
): {
  schoolReports: SchoolTopperReport[];
  overallTopper: RankedSubmission | null;
  zoneStats: ZoneStat[];
  scoreDistribution: ScoreBucket[];
  fullLeaderboard: RankedSubmission[];
  bestSchool: SchoolTopperReport | null;
  filteredAverageScore: number;
  filteredPassRate: number;
} {
  const schoolById = new Map<string, School>();
  for (const school of schools) {
    schoolById.set(school.id, school);
  }

  const normalizedQuery = (options.query ?? '').trim().toLowerCase();
  const examFilter = options.examId && options.examId !== 'all' ? options.examId : null;
  const zoneFilter = options.zone && options.zone !== 'all' ? options.zone.toLowerCase() : null;
  const levelFilter = options.level && options.level !== 'all' ? options.level : null;

  const filtered = submissions.filter((sub) => {
    if (examFilter && sub.examId !== examFilter) return false;
    if (levelFilter && sub.examLevel !== levelFilter) return false;
    const school = sub.schoolId ? schoolById.get(sub.schoolId) : undefined;
    const resolvedSchoolName = school?.name ?? sub.schoolName ?? 'Unassigned School';
    const resolvedZone = school?.zone ?? sub.zone ?? 'Unassigned';

    if (zoneFilter && resolvedZone.toLowerCase() !== zoneFilter) return false;
    if (normalizedQuery) {
      const hit =
        resolvedSchoolName.toLowerCase().includes(normalizedQuery) ||
        resolvedZone.toLowerCase().includes(normalizedQuery) ||
        sub.studentName.toLowerCase().includes(normalizedQuery) ||
        sub.studentId.toLowerCase().includes(normalizedQuery) ||
        (sub.standard ?? '').toLowerCase().includes(normalizedQuery) ||
        (sub.examLevel ?? '').toLowerCase().includes(normalizedQuery) ||
        (sub.medium ?? '').toLowerCase().includes(normalizedQuery) ||
        sub.examCode.toLowerCase().includes(normalizedQuery) ||
        sub.examTitle.toLowerCase().includes(normalizedQuery);
      if (!hit) return false;
    }
    return true;
  });

  // Deduplicate best attempt per (student, exam) so the same student cannot hold Rank 1 & Rank 2 on one exam.
  const bestByStudentExam = new Map<string, ExamSubmission>();
  for (const sub of filtered) {
    const studentKey = (sub.studentEmail || sub.studentId || sub.studentName).toLowerCase();
    const key = `${studentKey}::${sub.examId}`;
    const current = bestByStudentExam.get(key);
    if (!current || compareByMarkAndTime(sub, current) < 0) {
      bestByStudentExam.set(key, sub);
    }
  }

  const deduplicated = Array.from(bestByStudentExam.values());

  // Group by school
  const grouped = new Map<
    string,
    {
      schoolId: string;
      schoolCode: string;
      schoolName: string;
      zone: string;
      items: ExamSubmission[];
    }
  >();

  for (const school of schools) {
    if (zoneFilter && school.zone.toLowerCase() !== zoneFilter) continue;
    grouped.set(school.id, {
      schoolId: school.id,
      schoolCode: school.code,
      schoolName: school.name,
      zone: school.zone,
      items: [],
    });
  }

  for (const sub of deduplicated) {
    const school = sub.schoolId ? schoolById.get(sub.schoolId) : undefined;
    const key = school?.id ?? sub.schoolId ?? `unassigned:${(sub.schoolName ?? 'Unassigned').toLowerCase()}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.items.push(sub);
    } else {
      grouped.set(key, {
        schoolId: key,
        schoolCode: school?.code ?? 'N/A',
        schoolName: school?.name ?? sub.schoolName ?? 'Unassigned School',
        zone: school?.zone ?? sub.zone ?? 'Unassigned',
        items: [sub],
      });
    }
  }

  const schoolReports: SchoolTopperReport[] = Array.from(grouped.values())
    .filter((entry) => {
      if (entry.items.length > 0) return true;
      if (!normalizedQuery) return true;
      return (
        entry.schoolName.toLowerCase().includes(normalizedQuery) ||
        entry.zone.toLowerCase().includes(normalizedQuery) ||
        entry.schoolCode.toLowerCase().includes(normalizedQuery)
      );
    })
    .map((entry) => {
      const sorted = [...entry.items].sort(compareByMarkAndTime);
      const ranked: RankedSubmission[] = sorted.map((sub, idx) => ({
        ...sub,
        rank: idx + 1,
        isTopper: idx === 0,
        resolvedSchoolId: entry.schoolId,
        resolvedSchoolName: entry.schoolName,
        resolvedZone: entry.zone,
      }));
      const avg =
        sorted.length === 0
          ? 0
          : Math.round(sorted.reduce((sum, s) => sum + s.scorePercent, 0) / sorted.length);
      const passRate =
        sorted.length === 0
          ? 0
          : Math.round((sorted.filter((s) => s.passed).length / sorted.length) * 100);
      const bestTimeSeconds =
        sorted.length === 0 ? null : Math.min(...sorted.map((s) => s.timeSpentSeconds));
      const uniqueStudents = new Set(
        sorted.map((s) => (s.studentEmail || s.studentId).toLowerCase())
      ).size;

      return {
        schoolId: entry.schoolId,
        schoolCode: entry.schoolCode,
        schoolName: entry.schoolName,
        zone: entry.zone,
        attempts: sorted.length,
        uniqueStudents,
        averageScore: avg,
        passRate,
        bestTimeSeconds,
        rank1: ranked[0] ?? null,
        rank2: ranked[1] ?? null,
        allRanked: ranked,
      };
    })
    .sort((a, b) => {
      if (a.attempts === 0 && b.attempts > 0) return 1;
      if (b.attempts === 0 && a.attempts > 0) return -1;
      if (b.averageScore !== a.averageScore) return b.averageScore - a.averageScore;
      const aTop = a.rank1?.scorePercent ?? -1;
      const bTop = b.rank1?.scorePercent ?? -1;
      if (bTop !== aTop) return bTop - aTop;
      return a.schoolName.localeCompare(b.schoolName);
    });

  // Full leaderboard across all matching submissions
  const fullSorted = [...deduplicated].sort(compareByMarkAndTime);
  const fullLeaderboard: RankedSubmission[] = fullSorted.map((sub, idx) => {
    const school = sub.schoolId ? schoolById.get(sub.schoolId) : undefined;
    return {
      ...sub,
      rank: idx + 1,
      isTopper: idx === 0,
      resolvedSchoolId: school?.id ?? sub.schoolId ?? 'unassigned',
      resolvedSchoolName: school?.name ?? sub.schoolName ?? 'Unassigned School',
      resolvedZone: school?.zone ?? sub.zone ?? 'Unassigned',
    };
  });

  // Zone statistics
  const zoneMap = new Map<
    string,
    { schools: Set<string>; items: RankedSubmission[] }
  >();
  for (const report of schoolReports) {
    const zEntry = zoneMap.get(report.zone) ?? { schools: new Set<string>(), items: [] };
    zEntry.schools.add(report.schoolId);
    zEntry.items.push(...report.allRanked);
    zoneMap.set(report.zone, zEntry);
  }
  const zoneStats: ZoneStat[] = Array.from(zoneMap.entries())
    .map(([zone, data]) => {
      const sortedItems = [...data.items].sort(compareByMarkAndTime);
      const averageScore =
        sortedItems.length === 0
          ? 0
          : Math.round(sortedItems.reduce((sum, s) => sum + s.scorePercent, 0) / sortedItems.length);
      const passRate =
        sortedItems.length === 0
          ? 0
          : Math.round((sortedItems.filter((s) => s.passed).length / sortedItems.length) * 100);
      return {
        zone,
        schoolCount: data.schools.size,
        attempts: sortedItems.length,
        averageScore,
        passRate,
        topper: sortedItems[0] ?? null,
      };
    })
    .sort((a, b) => {
      if (b.averageScore !== a.averageScore) return b.averageScore - a.averageScore;
      return a.zone.localeCompare(b.zone);
    });

  // Score distribution buckets
  const buckets: Array<{ label: string; test: (score: number) => boolean }> = [
    { label: '90–100%', test: (s) => s >= 90 },
    { label: '75–89%', test: (s) => s >= 75 && s < 90 },
    { label: '60–74%', test: (s) => s >= 60 && s < 75 },
    { label: '40–59%', test: (s) => s >= 40 && s < 60 },
    { label: '0–39%', test: (s) => s < 40 },
  ];
  const scoreDistribution: ScoreBucket[] = buckets.map((bucket) => {
    const count = deduplicated.filter((s) => bucket.test(s.scorePercent)).length;
    const percent =
      deduplicated.length === 0 ? 0 : Math.round((count / deduplicated.length) * 100);
    return { label: bucket.label, count, percent };
  });

  const schoolsWithAttempts = schoolReports.filter((r) => r.attempts > 0);
  const bestSchool = schoolsWithAttempts[0] ?? null;
  const filteredAverageScore =
    deduplicated.length === 0
      ? 0
      : Math.round(deduplicated.reduce((sum, s) => sum + s.scorePercent, 0) / deduplicated.length);
  const filteredPassRate =
    deduplicated.length === 0
      ? 0
      : Math.round((deduplicated.filter((s) => s.passed).length / deduplicated.length) * 100);

  return {
    schoolReports,
    overallTopper: fullLeaderboard[0] ?? null,
    zoneStats,
    scoreDistribution,
    fullLeaderboard,
    bestSchool,
    filteredAverageScore,
    filteredPassRate,
  };
}

export function formatSchoolReportCsv(reports: SchoolTopperReport[]): string {
  const headers = [
    'School Code',
    'School Name',
    'Zone',
    'Rank',
    'Position',
    'Candidate Name',
    'Student ID',
    'Standard',
    'Level',
    'Medium',
    'Exam Code',
    'Marks (Correct/Total)',
    'Score (%)',
    'Time Spent (s)',
    'Time Formatted',
    'Outcome',
    'Submitted At',
  ];

  const rows: Array<Array<string | number | boolean>> = [];
  for (const report of reports) {
    for (const entry of report.allRanked) {
      rows.push([
        report.schoolCode,
        report.schoolName,
        report.zone,
        entry.rank,
        entry.rank === 1 ? 'Rank 1 (Topper)' : entry.rank === 2 ? 'Rank 2' : `Rank ${entry.rank}`,
        entry.studentName,
        entry.studentId,
        entry.standard ?? '',
        entry.examLevel ?? '',
        entry.medium ?? '',
        entry.examCode,
        `${entry.correctCount}/${entry.totalQuestions}`,
        entry.scorePercent,
        entry.timeSpentSeconds,
        formatDuration(entry.timeSpentSeconds),
        entry.passed ? 'Passed' : 'Failed',
        entry.submittedAt,
      ]);
    }
  }

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

export function computeDashboardMetrics(exams: Exam[], submissions: ExamSubmission[]) {
  const publishedExams = exams.filter((exam) => exam.status === 'published').length;
  const uniqueStudents = new Set(submissions.map((sub) => sub.studentEmail.toLowerCase())).size;
  const averageScore =
    submissions.length === 0
      ? 0
      : Math.round(
          submissions.reduce((sum, sub) => sum + sub.scorePercent, 0) / submissions.length
        );
  const passRate =
    submissions.length === 0
      ? 0
      : Math.round(
          (submissions.filter((sub) => sub.passed).length / submissions.length) * 100
        );

  return {
    totalExams: exams.length,
    publishedExams,
    totalSubmissions: submissions.length,
    uniqueStudents,
    averageScore,
    passRate,
  };
}

export function filterExams(
  exams: Exam[],
  query: string,
  statusFilter: 'all' | 'published' | 'draft'
): Exam[] {
  const normalized = query.trim().toLowerCase();
  return exams.filter((exam) => {
    const matchesStatus = statusFilter === 'all' || exam.status === statusFilter;
    const matchesQuery =
      !normalized ||
      exam.title.toLowerCase().includes(normalized) ||
      exam.code.toLowerCase().includes(normalized) ||
      exam.category.toLowerCase().includes(normalized);
    return matchesStatus && matchesQuery;
  });
}

export function filterSubmissions(
  submissions: ExamSubmission[],
  query: string,
  outcomeFilter: 'all' | 'passed' | 'failed'
): ExamSubmission[] {
  const normalized = query.trim().toLowerCase();
  return submissions.filter((sub) => {
    const matchesOutcome =
      outcomeFilter === 'all' ||
      (outcomeFilter === 'passed' ? sub.passed : !sub.passed);
    const matchesQuery =
      !normalized ||
      sub.studentName.toLowerCase().includes(normalized) ||
      sub.studentId.toLowerCase().includes(normalized) ||
      (sub.schoolName ?? '').toLowerCase().includes(normalized) ||
      (sub.zone ?? '').toLowerCase().includes(normalized) ||
      sub.examTitle.toLowerCase().includes(normalized) ||
      sub.examCode.toLowerCase().includes(normalized);
    return matchesOutcome && matchesQuery;
  });
}

export function normalizeScenePreferences(raw: unknown): ScenePreferences {
  const fallback: ScenePreferences = {
    sceneId: 'cyber-biometric',
    speed: 'live',
    paused: false,
  };

  if (!raw || typeof raw !== 'object') return fallback;
  const candidate = raw as Partial<ScenePreferences>;
  return {
    sceneId:
      candidate.sceneId && VALID_SCENES.has(candidate.sceneId)
        ? candidate.sceneId
        : fallback.sceneId,
    speed:
      candidate.speed && VALID_SPEEDS.has(candidate.speed)
        ? candidate.speed
        : fallback.speed,
    paused: typeof candidate.paused === 'boolean' ? candidate.paused : fallback.paused,
  };
}

export function getSpeedMultiplier(speed: MotionSpeed): number {
  if (speed === 'calm') return 0.55;
  if (speed === 'turbo') return 1.85;
  return 1.0;
}
