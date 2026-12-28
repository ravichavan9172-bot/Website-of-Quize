import { useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLoginScreen } from './components/AdminLoginScreen';
import { ExamPortal } from './components/ExamPortal';
import { LiveBackground } from './components/LiveBackground';
import { LoginGateway } from './components/LoginGateway';
import { QuizRegistrationScreen } from './components/QuizRegistrationScreen';
import { SceneSwitcher } from './components/SceneSwitcher';
import { StudentLoginScreen } from './components/StudentLoginScreen';
import { DEMO_ACCOUNTS } from './data/seedData';
import type {
  AuthSession,
  Exam,
  ExamSubmission,
  RegisteredStudent,
  ScenePreferences,
  School,
  UserRole,
} from './types/portal';
import { getExamLevelForStandard } from './utils/portalLogic';
import {
  loadExams,
  loadRegisteredStudents,
  loadScenePreferences,
  loadSchools,
  loadSession,
  loadSubmissions,
  saveExams,
  saveRegisteredStudents,
  saveScenePreferences,
  saveSchools,
  saveSession,
  saveSubmissions,
} from './utils/storage';

function resolveInitialSession(): AuthSession | null {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const roleParam = params.get('role') === 'admin' ? 'admin' : 'student';
      const demo = DEMO_ACCOUNTS[roleParam];
      const stepParam = params.get('step');
      return {
        role: demo.role,
        name: demo.name,
        email: demo.email,
        identifier: demo.identifier,
        mobile: demo.mobile,
        signedInAt: new Date().toISOString(),
        schoolId: demo.schoolId,
        schoolName: demo.schoolName,
        zone: demo.zone,
        standard: demo.standard,
        examLevel: demo.standard ? getExamLevelForStandard(demo.standard) : undefined,
        medium: demo.medium,
        registeredForQuiz: roleParam === 'student' ? stepParam !== 'registration' : undefined,
      };
    }
  }
  return loadSession();
}

export default function App() {
  const [scenePrefs, setScenePrefs] = useState<ScenePreferences>(() => loadScenePreferences());
  const [exams, setExams] = useState<Exam[]>(() => loadExams());
  const [schools, setSchools] = useState<School[]>(() => loadSchools());
  const [registeredStudents, setRegisteredStudents] = useState<RegisteredStudent[]>(() =>
    loadRegisteredStudents()
  );
  const [submissions, setSubmissions] = useState<ExamSubmission[]>(() => loadSubmissions());
  const [session, setSession] = useState<AuthSession | null>(() => resolveInitialSession());
  const [authRole, setAuthRole] = useState<UserRole | null>(null);
  const [autoStartExamId, setAutoStartExamId] = useState<string | null>(null);

  useEffect(() => {
    saveScenePreferences(scenePrefs);
  }, [scenePrefs]);

  useEffect(() => {
    saveExams(exams);
  }, [exams]);

  useEffect(() => {
    saveSchools(schools);
  }, [schools]);

  useEffect(() => {
    saveRegisteredStudents(registeredStudents);
  }, [registeredStudents]);

  useEffect(() => {
    saveSubmissions(submissions);
  }, [submissions]);

  useEffect(() => {
    saveSession(session);
  }, [session]);

  const handleAuthenticated = (nextSession: AuthSession) => {
    setSession(nextSession);
    setAuthRole(null);
    setAutoStartExamId(null);
  };

  const handleSignOut = () => {
    setSession(null);
    setAuthRole(null);
    setAutoStartExamId(null);
  };

  const handleRegistrationComplete = (
    updatedSession: AuthSession,
    studentRecord: RegisteredStudent,
    startExam: Exam | null
  ) => {
    setRegisteredStudents((prev) => [studentRecord, ...prev]);
    setSession(updatedSession);
    setAutoStartExamId(startExam?.id ?? null);
  };

  const handleEditRegistration = () => {
    if (!session || session.role !== 'student') return;
    setAutoStartExamId(null);
    setSession({
      ...session,
      registeredForQuiz: false,
    });
  };

  const handleCreateExam = (created: Exam) => {
    setExams((prev) => [created, ...prev]);
  };

  const handleUpdateExam = (updated: Exam) => {
    setExams((prev) => prev.map((exam) => (exam.id === updated.id ? updated : exam)));
  };

  const handleDeleteExam = (examId: string) => {
    setExams((prev) => prev.filter((exam) => exam.id !== examId));
  };

  const handleCreateSchool = (created: School) => {
    setSchools((prev) => [...prev, created]);
  };

  const handleUpdateSchool = (updated: School) => {
    setSchools((prev) => prev.map((school) => (school.id === updated.id ? updated : school)));
  };

  const handleDeleteSchool = (schoolId: string) => {
    setSchools((prev) => prev.filter((school) => school.id !== schoolId));
  };

  const handleSubmitExam = (submission: ExamSubmission) => {
    setSubmissions((prev) => [submission, ...prev]);
  };

  const isStudentInRegistration =
    session?.role === 'student' && session.registeredForQuiz === false;

  const showLiveScene =
    !authRole && session?.role !== 'admin' && !isStudentInRegistration;

  return (
    <div
      className="relative min-h-screen w-full overflow-x-clip text-slate-50"
      data-view={
        isStudentInRegistration
          ? 'quiz-registration'
          : session
            ? `${session.role}-portal`
            : authRole === 'admin'
              ? 'admin-login'
              : authRole === 'student'
                ? 'student-login'
                : 'login-gateway'
      }
    >
      {showLiveScene && (
        <LiveBackground preferences={scenePrefs} subtleMode={Boolean(session)} />
      )}

      {!session && !authRole && (
        <LoginGateway onSelectRole={(role) => setAuthRole(role)} />
      )}

      {!session && authRole === 'student' && (
        <StudentLoginScreen
          registeredStudents={registeredStudents}
          onBack={() => setAuthRole(null)}
          onAuthenticated={handleAuthenticated}
        />
      )}

      {!session && authRole === 'admin' && (
        <AdminLoginScreen
          onBack={() => setAuthRole(null)}
          onAuthenticated={handleAuthenticated}
        />
      )}

      {isStudentInRegistration && session && (
        <QuizRegistrationScreen
          session={session}
          schools={schools}
          exams={exams}
          onComplete={handleRegistrationComplete}
          onSignOut={handleSignOut}
        />
      )}

      {session?.role === 'admin' && (
        <AdminDashboard
          session={session}
          exams={exams}
          schools={schools}
          registeredStudents={registeredStudents}
          submissions={submissions}
          onCreateExam={handleCreateExam}
          onUpdateExam={handleUpdateExam}
          onDeleteExam={handleDeleteExam}
          onCreateSchool={handleCreateSchool}
          onUpdateSchool={handleUpdateSchool}
          onDeleteSchool={handleDeleteSchool}
          onSignOut={handleSignOut}
        />
      )}

      {session?.role === 'student' && !isStudentInRegistration && (
        <ExamPortal
          session={session}
          exams={exams}
          submissions={submissions}
          initialExamId={autoStartExamId}
          onConsumeInitialExam={() => setAutoStartExamId(null)}
          onEditRegistration={handleEditRegistration}
          onSubmitExam={handleSubmitExam}
          onSignOut={handleSignOut}
        />
      )}

      {showLiveScene && (
        <SceneSwitcher preferences={scenePrefs} onChange={setScenePrefs} />
      )}
    </div>
  );
}
