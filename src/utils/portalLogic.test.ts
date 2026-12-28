import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_EXAMS, INITIAL_SCHOOLS, INITIAL_SUBMISSIONS } from '../data/seedData';
import {
  authenticateStudentByPassword,
  authenticateUser,
  computeDashboardMetrics,
  computeSchoolTopperReports,
  filterExams,
  filterSubmissions,
  formatDuration,
  formatSchoolReportCsv,
  formatSubmissionsCsv,
  getExamLevelForStandard,
  getLocalizedQuestionText,
  getPublishedExamsForLevel,
  getSchoolsForZone,
  gradeExamAttempt,
  normalizeScenePreferences,
  upsertQuestionInExam,
  validateLoginInput,
  validateQuizRegistration,
  validateSchoolInput,
} from './portalLogic';

test('validateLoginInput rejects empty and malformed inputs', () => {
  const empty = validateLoginInput('', '');
  assert.equal(empty.valid, false);
  assert.ok(empty.emailError);
  assert.ok(empty.passwordError);

  const badEmail = validateLoginInput('not-an-email@', 'secret123');
  assert.equal(badEmail.valid, false);
  assert.ok(badEmail.emailError);

  const valid = validateLoginInput('admin@portal.edu', 'admin123');
  assert.equal(valid.valid, true);
});

test('authenticateUser verifies demo admin and student credentials accurately', () => {
  const adminOk = authenticateUser('admin', 'admin@portal.edu', 'admin123');
  assert.equal(adminOk.session?.role, 'admin');

  const adminById = authenticateUser('admin', 'ADM-0104', 'admin123');
  assert.equal(adminById.session?.role, 'admin');

  const adminWrong = authenticateUser('admin', 'admin@portal.edu', 'wrongpass');
  assert.equal(adminWrong.session, null);
  assert.ok(adminWrong.error);

  const studentOk = authenticateUser('student', 'student@portal.edu', 'exam2026');
  assert.equal(studentOk.session?.role, 'student');
  assert.equal(studentOk.session?.zone, 'Zone 1');
  assert.equal(studentOk.session?.schoolName, 'School 1');

  const customStudentOk = authenticateUser('student', 'new.student@school.edu', 'pass1234', [
    {
      id: 'reg-test',
      name: 'Test Candidate',
      email: 'new.student@school.edu',
      identifier: 'STU-9001',
      password: 'pass1234',
      schoolId: 'sch-z2-s1',
      schoolName: 'Greenwood Public Academy',
      zone: 'Zone 2',
      registeredAt: '2026-12-28T00:00:00.000Z',
    },
  ]);
  assert.equal(customStudentOk.session?.schoolName, 'Greenwood Public Academy');
  assert.equal(customStudentOk.session?.zone, 'Zone 2');
});

test('authenticateStudentByPassword validates password-only access and triggers quiz registration', () => {
  assert.equal(authenticateStudentByPassword('').session, null);
  assert.equal(authenticateStudentByPassword('12').session, null);
  assert.equal(authenticateStudentByPassword('wrongpass').session, null);

  const demoSession = authenticateStudentByPassword('exam2026');
  assert.equal(demoSession.session?.role, 'student');
  assert.equal(demoSession.session?.zone, 'Zone 1');
  assert.equal(demoSession.session?.registeredForQuiz, false);

  const regSession = authenticateStudentByPassword('mysecret99', [
    {
      id: 'reg-pwd-1',
      name: 'Priya Singh',
      email: 'priya@school.edu',
      identifier: 'STU-2026-777',
      password: 'mysecret99',
      schoolId: 'sch-z2-s2',
      schoolName: 'Horizon International School',
      zone: 'Zone 2',
      standard: '9th',
      examLevel: 'Level B',
      medium: 'Hindi',
      registeredAt: '2026-12-28T00:00:00.000Z',
    },
  ]);
  assert.equal(regSession.session?.name, 'Priya Singh');
  assert.equal(regSession.session?.schoolName, 'Horizon International School');
  assert.equal(regSession.session?.zone, 'Zone 2');
  assert.equal(regSession.session?.registeredForQuiz, false);
});

test('getExamLevelForStandard maps 5th-7th to Level A and 8th-10th to Level B', () => {
  assert.equal(getExamLevelForStandard('5th'), 'Level A');
  assert.equal(getExamLevelForStandard('6th'), 'Level A');
  assert.equal(getExamLevelForStandard('7th'), 'Level A');
  assert.equal(getExamLevelForStandard('8th'), 'Level B');
  assert.equal(getExamLevelForStandard('9th'), 'Level B');
  assert.equal(getExamLevelForStandard('10th'), 'Level B');
});

test('getSchoolsForZone filters schools strictly by selected zone', () => {
  const zone1Schools = getSchoolsForZone(INITIAL_SCHOOLS, 'Zone 1');
  assert.deepEqual(
    zone1Schools.map((s) => s.name),
    ['School 1', 'School 2', 'School 3']
  );

  const zone2Schools = getSchoolsForZone(INITIAL_SCHOOLS, 'zone 2');
  assert.equal(zone2Schools.length, 2);
  assert.ok(zone2Schools.every((s) => s.zone === 'Zone 2'));
});

test('validateQuizRegistration enforces full name, 10-digit mobile, zone-school match, standard, and medium', () => {
  assert.equal(
    validateQuizRegistration(
      { fullName: '', mobile: '9876543210', zone: 'Zone 1', schoolId: 'sch-z1-s1', standard: '6th', medium: 'English' },
      INITIAL_SCHOOLS
    ).valid,
    false
  );
  assert.equal(
    validateQuizRegistration(
      { fullName: 'Aarav', mobile: '12345', zone: 'Zone 1', schoolId: 'sch-z1-s1', standard: '6th', medium: 'English' },
      INITIAL_SCHOOLS
    ).valid,
    false
  );
  // School from Zone 2 rejected when Zone 1 is selected
  assert.equal(
    validateQuizRegistration(
      { fullName: 'Aarav', mobile: '9876543210', zone: 'Zone 1', schoolId: 'sch-z2-s1', standard: '6th', medium: 'English' },
      INITIAL_SCHOOLS
    ).valid,
    false
  );

  const okA = validateQuizRegistration(
    { fullName: 'Sneha Patil', mobile: '98765 43210', zone: 'Zone 1', schoolId: 'sch-z1-s2', standard: '7th', medium: 'Hindi' },
    INITIAL_SCHOOLS
  );
  assert.equal(okA.valid, true);
  assert.equal(okA.normalizedMobile, '9876543210');
  assert.equal(okA.examLevel, 'Level A');
  assert.equal(okA.selectedSchool?.name, 'School 2');

  const okB = validateQuizRegistration(
    { fullName: 'Rohan More', mobile: '9123456789', zone: 'Zone 2', schoolId: 'sch-z2-s1', standard: '9th', medium: 'English' },
    INITIAL_SCHOOLS
  );
  assert.equal(okB.valid, true);
  assert.equal(okB.examLevel, 'Level B');
});

test('getPublishedExamsForLevel and getLocalizedQuestionText serve level-matched bilingual questions', () => {
  const levelAExams = getPublishedExamsForLevel(INITIAL_EXAMS, 'Level A');
  assert.equal(levelAExams.length, 1);
  assert.equal(levelAExams[0].code, 'LVL-A-101');

  const levelBExams = getPublishedExamsForLevel(INITIAL_EXAMS, 'Level B');
  assert.equal(levelBExams.length, 1);
  assert.equal(levelBExams[0].code, 'LVL-B-201');

  const firstQuestion = levelAExams[0].questions[0];
  const en = getLocalizedQuestionText(firstQuestion, 'English');
  assert.equal(en.isHindi, false);
  assert.equal(en.prompt, firstQuestion.prompt);

  const hi = getLocalizedQuestionText(firstQuestion, 'Hindi');
  assert.equal(hi.isHindi, true);
  assert.equal(hi.prompt, firstQuestion.promptHi);
  assert.deepEqual(hi.options, firstQuestion.optionsHi);
});

test('gradeExamAttempt computes correct count, unanswered count, percentage, and pass status', () => {
  const exam = INITIAL_EXAMS[0];
  const perfectAnswers: Record<string, number> = {};
  for (const q of exam.questions) {
    perfectAnswers[q.id] = q.correctIndex;
  }
  const perfect = gradeExamAttempt(exam, perfectAnswers, 125);
  assert.equal(perfect.scorePercent, 100);
  assert.equal(perfect.correctCount, exam.questions.length);
  assert.equal(perfect.unansweredCount, 0);
  assert.equal(perfect.passed, true);

  const partial = gradeExamAttempt(exam, { [exam.questions[0].id]: exam.questions[0].correctIndex }, 90);
  assert.equal(partial.correctCount, 1);
  assert.equal(partial.unansweredCount, exam.questions.length - 1);
  assert.equal(partial.passed, false);
});

test('formatDuration formats seconds into MM:SS and HH:MM:SS', () => {
  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(75), '01:15');
  assert.equal(formatDuration(3665), '01:01:05');
});

test('computeDashboardMetrics aggregates exams and submissions accurately', () => {
  const metrics = computeDashboardMetrics(INITIAL_EXAMS, INITIAL_SUBMISSIONS);
  assert.equal(metrics.totalExams, 3);
  assert.equal(metrics.publishedExams, 2);
  assert.equal(metrics.totalSubmissions, INITIAL_SUBMISSIONS.length);
  assert.equal(metrics.uniqueStudents, 10);
  assert.equal(metrics.averageScore, 84);
  assert.equal(metrics.passRate, 90);
});

test('upsertQuestionInExam adds new questions and updates existing ones in place', () => {
  const exam = INITIAL_EXAMS[0];
  const originalId = exam.questions[0].id;
  const updatedExam = upsertQuestionInExam(exam, {
    ...exam.questions[0],
    prompt: 'Updated security question?',
    correctIndex: 2,
  });
  assert.equal(updatedExam.questions.length, exam.questions.length);
  assert.equal(updatedExam.questions[0].id, originalId);
  assert.equal(updatedExam.questions[0].prompt, 'Updated security question?');
  assert.equal(updatedExam.questions[0].correctIndex, 2);

  const addedExam = upsertQuestionInExam(updatedExam, {
    id: 'q-new-99',
    prompt: 'Brand new question?',
    options: ['A', 'B', 'C', 'D'],
    correctIndex: 3,
    explanation: 'Because D.',
  });
  assert.equal(addedExam.questions.length, exam.questions.length + 1);
  assert.equal(addedExam.questions[addedExam.questions.length - 1].id, 'q-new-99');
});

test('validateSchoolInput rejects empty fields and duplicate school codes', () => {
  assert.equal(validateSchoolInput('', 'SCH-X1', 'Zone 1', INITIAL_SCHOOLS).valid, false);
  assert.equal(validateSchoolInput('New School', '', 'Zone 1', INITIAL_SCHOOLS).valid, false);
  assert.equal(validateSchoolInput('New School', 'SCH-X1', '', INITIAL_SCHOOLS).valid, false);
  assert.equal(
    validateSchoolInput('Duplicate School', 'z1-s1', 'Zone 1', INITIAL_SCHOOLS).valid,
    false
  );
  assert.equal(
    validateSchoolInput('School 1', 'Z1-S1', 'Zone 1', INITIAL_SCHOOLS, 'sch-z1-s1').valid,
    true
  );
  assert.equal(
    validateSchoolInput('School 4', 'Z1-S4', 'Zone 1', INITIAL_SCHOOLS).valid,
    true
  );
});

test('computeSchoolTopperReports ranks Rank 1 (Topper) and Rank 2 by marks then fastest time and filters by level', () => {
  const result = computeSchoolTopperReports(INITIAL_SUBMISSIONS, INITIAL_SCHOOLS, {
    examId: 'all',
    zone: 'all',
  });
  const school1 = result.schoolReports.find((r) => r.schoolId === 'sch-z1-s1');
  assert.ok(school1);
  // Both Maya and Kabir scored 100% (5/5); Maya finished in 285s vs Kabir 332s -> Maya is Rank 1 Topper
  assert.equal(school1.rank1?.studentName, 'Maya Deshmukh');
  assert.equal(school1.rank1?.isTopper, true);
  assert.equal(school1.rank2?.studentName, 'Kabir Sharma');
  assert.equal(school1.rank2?.rank, 2);

  assert.equal(result.overallTopper?.studentName, 'Maya Deshmukh');
  assert.equal(result.zoneStats.length, 3);

  const totalBucketCount = result.scoreDistribution.reduce((sum, b) => sum + b.count, 0);
  assert.equal(totalBucketCount, INITIAL_SUBMISSIONS.length);

  const levelBOnly = computeSchoolTopperReports(INITIAL_SUBMISSIONS, INITIAL_SCHOOLS, {
    level: 'Level B',
  });
  assert.ok(levelBOnly.fullLeaderboard.every((entry) => entry.examLevel === 'Level B'));
  assert.equal(levelBOnly.overallTopper?.studentName, 'Vikram Iyer');
});

test('filterExams and filterSubmissions narrow datasets by query and status', () => {
  assert.equal(filterExams(INITIAL_EXAMS, '', 'published').length, 2);
  assert.equal(filterExams(INITIAL_EXAMS, 'LVL-A-101', 'all').length, 1);
  assert.equal(filterSubmissions(INITIAL_SUBMISSIONS, '', 'failed').length, 1);
  assert.equal(filterSubmissions(INITIAL_SUBMISSIONS, 'Maya', 'passed').length, 1);
  assert.equal(filterSubmissions(INITIAL_SUBMISSIONS, 'Zone 1', 'all').length, 4);
});

test('formatSubmissionsCsv and formatSchoolReportCsv include standard, level, medium, school, zone, and rank columns', () => {
  const csv = formatSubmissionsCsv(INITIAL_SUBMISSIONS);
  assert.ok(csv.startsWith('Submission ID,Student Name,Student ID,Mobile,Email,School,Zone,Standard,Level,Medium'));
  assert.ok(csv.includes('Maya Deshmukh'));
  assert.ok(csv.includes('Zone 1'));
  assert.ok(csv.includes('Level A'));

  const report = computeSchoolTopperReports(INITIAL_SUBMISSIONS, INITIAL_SCHOOLS);
  const reportCsv = formatSchoolReportCsv(report.schoolReports);
  assert.ok(reportCsv.startsWith('School Code,School Name,Zone,Rank,Position,Candidate Name,Student ID,Standard,Level,Medium'));
  assert.ok(reportCsv.includes('Rank 1 (Topper)'));
  assert.ok(reportCsv.includes('Rank 2'));
});

test('normalizeScenePreferences falls back safely on invalid stored data', () => {
  const bad = normalizeScenePreferences({ sceneId: 'unknown', speed: 'warp', paused: 'yes' });
  assert.equal(bad.sceneId, 'cyber-biometric');
  assert.equal(bad.speed, 'live');
  assert.equal(bad.paused, false);

  const valid = normalizeScenePreferences({ sceneId: 'neural-matrix', speed: 'turbo', paused: true });
  assert.equal(valid.sceneId, 'neural-matrix');
  assert.equal(valid.speed, 'turbo');
  assert.equal(valid.paused, true);
});
