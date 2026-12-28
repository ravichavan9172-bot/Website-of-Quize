import { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Clock,
  Download,
  MapPin,
  Search,
  Trophy,
} from 'lucide-react';
import type { Exam, ExamSubmission, School } from '../../types/portal';
import {
  computeSchoolTopperReports,
  formatDuration,
  formatSchoolReportCsv,
  getUniqueZones,
} from '../../utils/portalLogic';

interface ReportsPanelProps {
  exams: Exam[];
  schools: School[];
  submissions: ExamSubmission[];
}

export function ReportsPanel({ exams, schools, submissions }: ReportsPanelProps) {
  const [selectedExamId, setSelectedExamId] = useState<string>('all');
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [query, setQuery] = useState<string>('');
  const [expandedSchoolIds, setExpandedSchoolIds] = useState<Record<string, boolean>>({});

  const availableZones = useMemo(() => {
    const set = new Set<string>(getUniqueZones(schools));
    for (const sub of submissions) {
      if (sub.zone) set.add(sub.zone);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [schools, submissions]);

  const report = useMemo(
    () =>
      computeSchoolTopperReports(submissions, schools, {
        examId: selectedExamId,
        zone: selectedZone,
        level: selectedLevel,
        query,
      }),
    [submissions, schools, selectedExamId, selectedZone, selectedLevel, query]
  );

  const handleDownloadCsv = () => {
    const csv = formatSchoolReportCsv(report.schoolReports);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `school-topper-report-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const toggleExpand = (schoolId: string) => {
    setExpandedSchoolIds((prev) => ({
      ...prev,
      [schoolId]: !prev[schoolId],
    }));
  };

  const maxBucketCount = Math.max(1, ...report.scoreDistribution.map((b) => b.count));

  return (
    <div className="space-y-6 text-white">
      {/* Filters & Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search school, zone, or student"
              aria-label="Search school report"
              className="w-full rounded-xl border border-white/25 bg-[#080a16]/88 py-2 pl-10 pr-4 text-sm text-white placeholder:text-white/75 focus:border-[#39ff6b]/70 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter report by exam"
            value={selectedExamId}
            onChange={(event) => setSelectedExamId(event.target.value)}
            className="rounded-xl border border-white/25 bg-[#080a16]/88 px-3.5 py-2 text-xs font-semibold text-white focus:border-[#39ff6b]/70 focus:outline-none"
          >
            <option value="all">All Exams</option>
            {exams.map((exam) => (
              <option key={exam.id} value={exam.id}>
                {exam.code} · {exam.title}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter report by zone"
            value={selectedZone}
            onChange={(event) => setSelectedZone(event.target.value)}
            className="rounded-xl border border-white/25 bg-[#080a16]/88 px-3.5 py-2 text-xs font-semibold text-white focus:border-[#39ff6b]/70 focus:outline-none"
          >
            <option value="all">All Zones</option>
            {availableZones.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter report by level"
            value={selectedLevel}
            onChange={(event) => setSelectedLevel(event.target.value)}
            className="rounded-xl border border-white/25 bg-[#080a16]/88 px-3.5 py-2 text-xs font-semibold text-white focus:border-[#39ff6b]/70 focus:outline-none"
          >
            <option value="all">All Levels</option>
            <option value="Level A">Level A (5th–7th)</option>
            <option value="Level B">Level B (8th–10th)</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          disabled={report.fullLeaderboard.length === 0}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-white/30 bg-[#080a16]/88 px-4 py-2 text-xs font-semibold text-white transition hover:border-white/55 disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          <span>Download Report CSV</span>
        </button>
      </div>

      {/* Top Report Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#39ff6b]/45 bg-[#081713]/88 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-white">Overall Topper (Rank 1)</p>
            <Trophy className="h-4 w-4 text-amber-300" />
          </div>
          {report.overallTopper ? (
            <>
              <p className="mt-2 truncate font-display text-xl font-bold text-white">
                {report.overallTopper.studentName}
              </p>
              <p className="mt-1 text-xs tabular-nums text-white">
                {report.overallTopper.scorePercent}% ({report.overallTopper.correctCount}/
                {report.overallTopper.totalQuestions}) ·{' '}
                {formatDuration(report.overallTopper.timeSpentSeconds)}
              </p>
              <p className="mt-0.5 truncate text-xs text-white">
                {report.overallTopper.resolvedSchoolName}
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm text-white">No ranked attempts yet</p>
          )}
        </div>

        <div className="rounded-2xl border border-white/20 bg-[#080a16]/86 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-white">Top Performing School</p>
            <Award className="h-4 w-4 text-[#22eaff]" />
          </div>
          {report.bestSchool ? (
            <>
              <p className="mt-2 truncate font-display text-xl font-bold text-white">
                {report.bestSchool.schoolName}
              </p>
              <p className="mt-1 text-xs tabular-nums text-white">
                Avg {report.bestSchool.averageScore}% · Pass {report.bestSchool.passRate}%
              </p>
              <p className="mt-0.5 text-xs text-white">{report.bestSchool.zone}</p>
            </>
          ) : (
            <p className="mt-3 text-sm text-white">No school data yet</p>
          )}
        </div>

        <div className="rounded-2xl border border-white/20 bg-[#080a16]/86 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-white">Filtered Average Score</p>
            <BarChart3 className="h-4 w-4 text-[#45ff73]" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-white">
            {report.filteredAverageScore}%
          </p>
          <p className="mt-1 text-xs text-white">
            Ranked across {report.fullLeaderboard.length} best attempts
          </p>
        </div>

        <div className="rounded-2xl border border-white/20 bg-[#080a16]/86 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-white">Pass Rate</p>
            <Clock className="h-4 w-4 text-purple-300" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-white">
            {report.filteredPassRate}%
          </p>
          <p className="mt-1 text-xs text-white">
            Tie-break: Higher marks, then faster time
          </p>
        </div>
      </section>

      {/* School-wise Topper Cards (Rank 1 & Rank 2) */}
      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
              School-wise Toppers (Rank 1 & Rank 2)
            </h2>
            <p className="text-xs text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
              Sorted strictly by Marks (score %) descending, then Time spent ascending
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {report.schoolReports.map((schoolReport) => {
            const expanded = Boolean(expandedSchoolIds[schoolReport.schoolId]);
            return (
              <article
                key={schoolReport.schoolId}
                className="rounded-2xl border border-white/20 bg-[#080a16]/88 p-5 backdrop-blur-md"
              >
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-white/15 pb-3.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-white">
                        {schoolReport.schoolCode}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md border border-white/25 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white">
                        <MapPin className="h-3 w-3 text-[#22eaff]" />
                        {schoolReport.zone}
                      </span>
                    </div>
                    <h3 className="mt-1 truncate font-display text-lg font-bold text-white">
                      {schoolReport.schoolName}
                    </h3>
                  </div>

                  <div className="flex shrink-0 items-center gap-3 text-right text-xs tabular-nums text-white">
                    <div>
                      <span className="block text-[11px] text-white">Avg Score</span>
                      <strong className="font-mono text-sm font-bold text-white">
                        {schoolReport.attempts > 0 ? `${schoolReport.averageScore}%` : '—'}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[11px] text-white">Pass Rate</span>
                      <strong className="font-mono text-sm font-bold text-white">
                        {schoolReport.attempts > 0 ? `${schoolReport.passRate}%` : '—'}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[11px] text-white">Attempts</span>
                      <strong className="font-mono text-sm font-bold text-white">
                        {schoolReport.attempts}
                      </strong>
                    </div>
                  </div>
                </div>

                {schoolReport.attempts === 0 ? (
                  <p className="rounded-xl border border-dashed border-white/20 bg-white/5 px-4 py-5 text-center text-xs text-white">
                    No exam submissions recorded for this school under the current filter.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {/* Rank 1 — Topper */}
                    {schoolReport.rank1 && (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300/45 bg-amber-500/12 px-4 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-300/50 bg-amber-400/20 text-amber-200">
                            <Trophy className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold uppercase tracking-wide text-amber-200">
                              Rank 1 · Topper
                            </p>
                            <p className="truncate text-sm font-bold text-white">
                              {schoolReport.rank1.studentName}
                            </p>
                            <p className="truncate text-xs text-white">
                              {schoolReport.rank1.studentId}
                              {schoolReport.rank1.standard ? ` · ${schoolReport.rank1.standard}` : ''}
                              {schoolReport.rank1.examLevel ? ` · ${schoolReport.rank1.examLevel}` : ''}
                              {schoolReport.rank1.medium ? ` · ${schoolReport.rank1.medium}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums text-white">
                          <p className="text-base font-bold">
                            {schoolReport.rank1.scorePercent}%{' '}
                            <span className="text-xs font-medium">
                              ({schoolReport.rank1.correctCount}/
                              {schoolReport.rank1.totalQuestions})
                            </span>
                          </p>
                          <p className="text-xs text-white">
                            Time: {formatDuration(schoolReport.rank1.timeSpentSeconds)}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Rank 2 */}
                    {schoolReport.rank2 ? (
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#00e5ff]/40 bg-[#00e5ff]/10 px-4 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#00e5ff]/45 bg-[#00e5ff]/15 text-[#7cf3ff]">
                            <Award className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold uppercase tracking-wide text-[#7cf3ff]">
                              Rank 2
                            </p>
                            <p className="truncate text-sm font-bold text-white">
                              {schoolReport.rank2.studentName}
                            </p>
                            <p className="truncate text-xs text-white">
                              {schoolReport.rank2.studentId}
                              {schoolReport.rank2.standard ? ` · ${schoolReport.rank2.standard}` : ''}
                              {schoolReport.rank2.examLevel ? ` · ${schoolReport.rank2.examLevel}` : ''}
                              {schoolReport.rank2.medium ? ` · ${schoolReport.rank2.medium}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums text-white">
                          <p className="text-base font-bold">
                            {schoolReport.rank2.scorePercent}%{' '}
                            <span className="text-xs font-medium">
                              ({schoolReport.rank2.correctCount}/
                              {schoolReport.rank2.totalQuestions})
                            </span>
                          </p>
                          <p className="text-xs text-white">
                            Time: {formatDuration(schoolReport.rank2.timeSpentSeconds)}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs text-white">
                        Rank 2: Waiting for a second candidate attempt
                      </div>
                    )}

                    {/* Additional ranked entries */}
                    {schoolReport.allRanked.length > 2 && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => toggleExpand(schoolReport.schoolId)}
                          className="text-xs font-semibold text-white underline decoration-[#39ff6b] underline-offset-4 hover:text-[#61ff88]"
                        >
                          {expanded
                            ? 'Hide remaining rankings'
                            : `View all ${schoolReport.allRanked.length} ranked candidates`}
                        </button>
                        {expanded && (
                          <div className="mt-2.5 divide-y divide-white/10 rounded-xl border border-white/15 bg-white/5">
                            {schoolReport.allRanked.slice(2).map((item) => (
                              <div
                                key={item.id}
                                className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs text-white"
                              >
                                <span className="min-w-0 truncate">
                                  <strong className="mr-2 font-mono">#{item.rank}</strong>
                                  {item.studentName} ({item.examCode})
                                </span>
                                <span className="shrink-0 font-mono tabular-nums">
                                  {item.scorePercent}% · {item.correctCount}/{item.totalQuestions} ·{' '}
                                  {formatDuration(item.timeSpentSeconds)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Statistics Charts Row */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* School Average Score Bars */}
        <div className="flex flex-col rounded-2xl border border-white/20 bg-[#080a16]/88 p-5 backdrop-blur-md lg:col-span-5">
          <h3 className="font-display text-base font-bold text-white">Average Score by School</h3>
          <p className="mt-0.5 text-xs text-white">Mean percentage across filtered attempts</p>
          <div className="mt-4 flex flex-1 flex-col justify-center space-y-4">
            {report.schoolReports.map((schoolReport) => (
              <div key={schoolReport.schoolId}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-white">
                  <span className="truncate font-semibold">{schoolReport.schoolName}</span>
                  <span className="shrink-0 font-mono font-semibold tabular-nums">
                    {schoolReport.averageScore}%
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-white/12">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#00e5ff] to-[#39ff6b] transition-all duration-300"
                    style={{ width: `${schoolReport.averageScore}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-white/12 pt-3 text-xs text-white">
            <span>Schools ranked: {report.schoolReports.length}</span>
            <span className="font-mono font-semibold tabular-nums">
              Mean: {report.filteredAverageScore}%
            </span>
          </div>
        </div>

        {/* Zone Performance */}
        <div className="rounded-2xl border border-white/20 bg-[#080a16]/88 p-5 backdrop-blur-md lg:col-span-4">
          <h3 className="font-display text-base font-bold text-white">Zone Performance</h3>
          <p className="mt-0.5 text-xs text-white">Score and pass rate by registered zone</p>
          <div className="mt-4 space-y-3">
            {report.zoneStats.map((zStat) => (
              <div
                key={zStat.zone}
                className="rounded-xl border border-white/15 bg-white/6 px-3.5 py-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <MapPin className="h-3.5 w-3.5 text-[#22eaff]" />
                    {zStat.zone}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-white">
                    {zStat.averageScore}% avg
                  </span>
                </div>
                <p className="mt-1 text-[11px] tabular-nums text-white">
                  {zStat.schoolCount} school{zStat.schoolCount === 1 ? '' : 's'} · {zStat.attempts}{' '}
                  attempt{zStat.attempts === 1 ? '' : 's'} · Pass {zStat.passRate}%
                </p>
                {zStat.topper && (
                  <p className="mt-1 truncate text-[11px] text-white">
                    Zone Topper: <strong className="font-semibold">{zStat.topper.studentName}</strong>{' '}
                    ({zStat.topper.scorePercent}%, {formatDuration(zStat.topper.timeSpentSeconds)})
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Score Distribution */}
        <div className="flex flex-col rounded-2xl border border-white/20 bg-[#080a16]/88 p-5 backdrop-blur-md lg:col-span-3">
          <h3 className="font-display text-base font-bold text-white">Score Distribution</h3>
          <p className="mt-0.5 text-xs text-white">Candidate share by mark band</p>
          <div className="mt-5 flex flex-1 min-h-[200px] items-end justify-between gap-2">
            {report.scoreDistribution.map((bucket) => {
              const barHeight = bucket.count === 0 ? 6 : Math.max(16, Math.round((bucket.count / maxBucketCount) * 100));
              return (
                <div key={bucket.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-white">
                    {bucket.count}
                  </span>
                  <div className="flex flex-1 min-h-[120px] w-full items-end rounded-lg bg-white/8 p-1">
                    <div
                      className="w-full rounded-md bg-gradient-to-t from-purple-500 via-[#00e5ff] to-[#39ff6b] transition-all duration-300"
                      style={{ height: `${barHeight}%` }}
                      title={`${bucket.label}: ${bucket.count} (${bucket.percent}%)`}
                    />
                  </div>
                  <span className="whitespace-nowrap text-[10px] font-medium text-white">
                    {bucket.label.replace('%', '')}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-white/12 pt-3 text-xs text-white">
            <span>Total attempts</span>
            <span className="font-mono font-semibold tabular-nums">
              {report.fullLeaderboard.length}
            </span>
          </div>
        </div>
      </section>

      {/* Complete Ranked Leaderboard */}
      <section>
        <h2 className="mb-3 font-display text-lg font-semibold text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
          Full Ranking Leaderboard (By Mark & Time)
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-white/20 bg-[#080a16]/88 backdrop-blur-md">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-white/15 text-xs font-semibold text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Rank</th>
                <th className="px-4 py-3 font-semibold">Candidate</th>
                <th className="px-4 py-3 font-semibold">School & Zone</th>
                <th className="px-4 py-3 font-semibold">Exam</th>
                <th className="px-4 py-3 text-right font-semibold">Marks</th>
                <th className="px-4 py-3 text-right font-semibold">Score</th>
                <th className="px-4 py-3 text-right font-semibold">Time</th>
                <th className="px-4 py-3 font-semibold">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {report.fullLeaderboard.map((entry) => (
                <tr key={entry.id} className="transition hover:bg-white/6">
                  <td className="px-4 py-3 font-mono font-bold text-white">
                    #{entry.rank}
                    {entry.rank === 1 && (
                      <span className="ml-2 rounded-md border border-amber-300/45 bg-amber-400/20 px-1.5 py-0.5 font-sans text-[10px] font-bold text-amber-200">
                        Topper
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="block font-semibold text-white">{entry.studentName}</span>
                    <span className="text-xs text-white">{entry.studentId}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="block text-white">{entry.resolvedSchoolName}</span>
                    <span className="text-xs text-white">{entry.resolvedZone}</span>
                  </td>
                  <td className="px-4 py-3 text-white">
                    <span className="block">{entry.examCode}</span>
                    {(entry.examLevel || entry.medium) && (
                      <span className="text-[11px] text-white">
                        {[entry.standard, entry.examLevel, entry.medium].filter(Boolean).join(' · ')}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-white">
                    {entry.correctCount}/{entry.totalQuestions}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-white">
                    {entry.scorePercent}%
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-white">
                    {formatDuration(entry.timeSpentSeconds)}
                  </td>
                  <td
                    className={`px-4 py-3 text-xs font-bold ${
                      entry.passed ? 'text-emerald-200' : 'text-rose-200'
                    }`}
                  >
                    {entry.passed ? 'Passed' : 'Failed'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {report.fullLeaderboard.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-white">
              No submissions match the selected filters.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
