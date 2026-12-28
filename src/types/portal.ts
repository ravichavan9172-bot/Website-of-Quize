export type UserRole = 'admin' | 'student';

export type SceneId =
  | 'cyber-biometric'
  | 'neural-matrix'
  | 'quantum-aurora'
  | 'biometric-vault';

export type MotionSpeed = 'calm' | 'live' | 'turbo';

export interface ScenePreferences {
  sceneId: SceneId;
  speed: MotionSpeed;
  paused: boolean;
}

export type StandardGrade = '5th' | '6th' | '7th' | '8th' | '9th' | '10th';

export type ExamLevel = 'Level A' | 'Level B';

export type ExamLevelScope = ExamLevel | 'All';

export type ExamMedium = 'English' | 'Hindi';

export interface AuthSession {
  role: UserRole;
  name: string;
  email: string;
  identifier: string;
  signedInAt: string;
  mobile?: string;
  schoolId?: string;
  schoolName?: string;
  zone?: string;
  standard?: StandardGrade;
  examLevel?: ExamLevel;
  medium?: ExamMedium;
  registeredForQuiz?: boolean;
}

export interface School {
  id: string;
  code: string;
  name: string;
  zone: string;
  createdAt: string;
}

export interface RegisteredStudent {
  id: string;
  name: string;
  email: string;
  identifier: string;
  password: string;
  mobile?: string;
  schoolId: string;
  schoolName: string;
  zone: string;
  standard?: StandardGrade;
  examLevel?: ExamLevel;
  medium?: ExamMedium;
  registeredAt: string;
}

export interface ExamQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  promptHi?: string;
  optionsHi?: [string, string, string, string];
  explanationHi?: string;
}

export type ExamStatus = 'published' | 'draft';

export interface Exam {
  id: string;
  code: string;
  title: string;
  category: string;
  level?: ExamLevelScope;
  durationMinutes: number;
  passingScore: number;
  status: ExamStatus;
  createdAt: string;
  questions: ExamQuestion[];
}

export interface ExamSubmission {
  id: string;
  examId: string;
  examTitle: string;
  examCode: string;
  studentName: string;
  studentEmail: string;
  studentId: string;
  mobile?: string;
  schoolId?: string;
  schoolName?: string;
  zone?: string;
  standard?: StandardGrade;
  examLevel?: ExamLevel;
  medium?: ExamMedium;
  answers: Record<string, number>;
  correctCount: number;
  totalQuestions: number;
  unansweredCount: number;
  scorePercent: number;
  passed: boolean;
  timeSpentSeconds: number;
  submittedAt: string;
}

export interface RankedSubmission extends ExamSubmission {
  rank: number;
  isTopper: boolean;
  resolvedSchoolId: string;
  resolvedSchoolName: string;
  resolvedZone: string;
}

export interface SchoolTopperReport {
  schoolId: string;
  schoolCode: string;
  schoolName: string;
  zone: string;
  attempts: number;
  uniqueStudents: number;
  averageScore: number;
  passRate: number;
  bestTimeSeconds: number | null;
  rank1: RankedSubmission | null;
  rank2: RankedSubmission | null;
  allRanked: RankedSubmission[];
}

export interface ZoneStat {
  zone: string;
  schoolCount: number;
  attempts: number;
  averageScore: number;
  passRate: number;
  topper: RankedSubmission | null;
}

export interface ScoreBucket {
  label: string;
  count: number;
  percent: number;
}

export interface SceneOption {
  id: SceneId;
  name: string;
  description: string;
  accentHex: string;
}

