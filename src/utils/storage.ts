import {
  INITIAL_EXAMS,
  INITIAL_REGISTERED_STUDENTS,
  INITIAL_SCHOOLS,
  INITIAL_SUBMISSIONS,
} from '../data/seedData';
import type {
  AuthSession,
  Exam,
  ExamSubmission,
  RegisteredStudent,
  ScenePreferences,
  School,
} from '../types/portal';
import { normalizeScenePreferences } from './portalLogic';

const KEYS = {
  exams: 'cyberexam_exams_v2',
  submissions: 'cyberexam_submissions_v2',
  schools: 'cyberexam_schools_v2',
  registeredStudents: 'cyberexam_registered_students_v2',
  scenePrefs: 'cyberexam_scene_prefs_v1',
  session: 'cyberexam_session_v2',
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function loadExams(): Exam[] {
  const stored = safeReadJson<Exam[] | null>(KEYS.exams, null);
  if (!Array.isArray(stored) || stored.length === 0) return INITIAL_EXAMS;
  return stored;
}

export function saveExams(exams: Exam[]): void {
  safeWriteJson(KEYS.exams, exams);
}

export function loadSchools(): School[] {
  const stored = safeReadJson<School[] | null>(KEYS.schools, null);
  if (!Array.isArray(stored) || stored.length === 0) return INITIAL_SCHOOLS;
  return stored;
}

export function saveSchools(schools: School[]): void {
  safeWriteJson(KEYS.schools, schools);
}

export function loadRegisteredStudents(): RegisteredStudent[] {
  const stored = safeReadJson<RegisteredStudent[] | null>(KEYS.registeredStudents, null);
  if (!Array.isArray(stored) || stored.length === 0) return INITIAL_REGISTERED_STUDENTS;
  return stored;
}

export function saveRegisteredStudents(students: RegisteredStudent[]): void {
  safeWriteJson(KEYS.registeredStudents, students);
}

export function loadSubmissions(): ExamSubmission[] {
  const stored = safeReadJson<ExamSubmission[] | null>(KEYS.submissions, null);
  if (!Array.isArray(stored)) return INITIAL_SUBMISSIONS;
  // Backfill school/zone metadata for legacy stored submissions without losing user records.
  const seedById = new Map(INITIAL_SUBMISSIONS.map((s) => [s.id, s]));
  const enriched = stored.map((sub) => {
    if (sub.schoolId || sub.schoolName) return sub;
    const match = seedById.get(sub.id);
    if (!match) return sub;
    return {
      ...sub,
      schoolId: match.schoolId,
      schoolName: match.schoolName,
      zone: match.zone,
    };
  });
  return enriched;
}

export function saveSubmissions(submissions: ExamSubmission[]): void {
  safeWriteJson(KEYS.submissions, submissions);
}

export function loadScenePreferences(): ScenePreferences {
  const stored = safeReadJson<unknown>(KEYS.scenePrefs, null);
  return normalizeScenePreferences(stored);
}

export function saveScenePreferences(prefs: ScenePreferences): void {
  safeWriteJson(KEYS.scenePrefs, prefs);
}

export function loadSession(): AuthSession | null {
  const stored = safeReadJson<AuthSession | null>(KEYS.session, null);
  if (!stored || (stored.role !== 'admin' && stored.role !== 'student')) return null;
  return stored;
}

export function saveSession(session: AuthSession | null): void {
  try {
    if (!session) {
      window.localStorage.removeItem(KEYS.session);
    } else {
      window.localStorage.setItem(KEYS.session, JSON.stringify(session));
    }
  } catch {
    // Ignore storage failures
  }
}

