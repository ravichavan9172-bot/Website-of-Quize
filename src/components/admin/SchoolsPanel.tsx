import { useMemo, useState } from 'react';
import { Building2, MapPin, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react';
import { DEFAULT_ZONES } from '../../data/seedData';
import type { ExamSubmission, RegisteredStudent, School } from '../../types/portal';
import { getUniqueZones, validateSchoolInput } from '../../utils/portalLogic';

interface SchoolsPanelProps {
  schools: School[];
  registeredStudents: RegisteredStudent[];
  submissions: ExamSubmission[];
  onCreateSchool: (school: School) => void;
  onUpdateSchool: (school: School) => void;
  onDeleteSchool: (schoolId: string) => void;
}

export function SchoolsPanel({
  schools,
  registeredStudents,
  submissions,
  onCreateSchool,
  onUpdateSchool,
  onDeleteSchool,
}: SchoolsPanelProps) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [zone, setZone] = useState(DEFAULT_ZONES[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [zoneFilter, setZoneFilter] = useState('all');

  const zones = useMemo(() => {
    const combined = new Set<string>([...DEFAULT_ZONES, ...getUniqueZones(schools)]);
    return Array.from(combined).sort((a, b) => a.localeCompare(b));
  }, [schools]);

  const activeZones = useMemo(() => getUniqueZones(schools), [schools]);

  const statsBySchool = useMemo(() => {
    const map = new Map<
      string,
      { registered: number; attempts: number; avgScore: number; passRate: number }
    >();

    for (const school of schools) {
      const regCount = registeredStudents.filter((st) => st.schoolId === school.id).length;
      const schoolSubs = submissions.filter(
        (sub) =>
          sub.schoolId === school.id ||
          (!sub.schoolId && sub.schoolName?.toLowerCase() === school.name.toLowerCase())
      );
      const avgScore =
        schoolSubs.length === 0
          ? 0
          : Math.round(schoolSubs.reduce((sum, s) => sum + s.scorePercent, 0) / schoolSubs.length);
      const passRate =
        schoolSubs.length === 0
          ? 0
          : Math.round((schoolSubs.filter((s) => s.passed).length / schoolSubs.length) * 100);

      map.set(school.id, {
        registered: regCount,
        attempts: schoolSubs.length,
        avgScore,
        passRate,
      });
    }
    return map;
  }, [schools, registeredStudents, submissions]);

  const filteredSchools = useMemo(() => {
    const normalized = searchQuery.trim().toLowerCase();
    return schools.filter((school) => {
      const matchesZone =
        zoneFilter === 'all' || school.zone.toLowerCase() === zoneFilter.toLowerCase();
      const matchesQuery =
        !normalized ||
        school.name.toLowerCase().includes(normalized) ||
        school.code.toLowerCase().includes(normalized) ||
        school.zone.toLowerCase().includes(normalized);
      return matchesZone && matchesQuery;
    });
  }, [schools, searchQuery, zoneFilter]);

  const resetForm = () => {
    setName('');
    setCode('');
    setZone(DEFAULT_ZONES[0]);
    setEditingId(null);
    setError(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const check = validateSchoolInput(name, code, zone, schools, editingId);
    if (!check.valid) {
      setError(check.error ?? 'Check the school details.');
      return;
    }

    const trimmedName = name.trim();
    const trimmedCode = code.trim().toUpperCase();
    const trimmedZone = zone.trim();

    if (editingId) {
      const existing = schools.find((s) => s.id === editingId);
      if (existing) {
        onUpdateSchool({
          ...existing,
          name: trimmedName,
          code: trimmedCode,
          zone: trimmedZone,
        });
      }
    } else {
      onCreateSchool({
        id: `sch-${Date.now()}`,
        code: trimmedCode,
        name: trimmedName,
        zone: trimmedZone,
        createdAt: new Date().toISOString(),
      });
    }
    resetForm();
  };

  const handleEdit = (school: School) => {
    setEditingId(school.id);
    setName(school.name);
    setCode(school.code);
    setZone(school.zone);
    setError(null);
  };

  const schoolsWithResults = useMemo(
    () => schools.filter((s) => (statsBySchool.get(s.id)?.attempts ?? 0) > 0).length,
    [schools, statsBySchool]
  );

  return (
    <div className="space-y-6 text-white">
      {/* KPI summary */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Total Schools',
            value: schools.length,
            detail: 'Available in registration',
            icon: Building2,
          },
          {
            label: 'Active Zones',
            value: activeZones.length,
            detail: activeZones.join(', ') || 'No zones yet',
            icon: MapPin,
          },
          {
            label: 'Registered Students',
            value: registeredStudents.length,
            detail: 'Linked to schools & zones',
            icon: Users,
          },
          {
            label: 'Participating Schools',
            value: schoolsWithResults,
            detail: 'With submitted exams',
            icon: Building2,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-2xl border border-white/20 bg-[#080a16]/86 p-5 backdrop-blur-md"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-white">{item.label}</p>
                <Icon className="h-4 w-4 text-[#45ff73]" />
              </div>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-white">
                {item.value}
              </p>
              <p className="mt-1 truncate text-xs text-white" title={item.detail}>
                {item.detail}
              </p>
            </div>
          );
        })}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Add / Edit School form */}
        <section className="rounded-2xl border border-white/20 bg-[#080a16]/88 p-5 backdrop-blur-md lg:col-span-4">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-white/15 pb-3">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                {editingId ? 'Edit School' : 'Add School with Zone'}
              </h2>
              <p className="mt-0.5 text-xs text-white">
                Used live inside student registration
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                aria-label="Cancel school edit"
                className="rounded-lg p-1.5 text-white hover:bg-white/12"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="school-name" className="mb-1 block text-xs font-medium text-white">
                School name
              </label>
              <input
                id="school-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Oakridge Science High"
                className="w-full rounded-xl border border-white/25 bg-[#040610] px-3.5 py-2 text-sm text-white placeholder:text-white/75 focus:border-[#39ff6b]/70 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="school-code" className="mb-1 block text-xs font-medium text-white">
                School code
              </label>
              <input
                id="school-code"
                type="text"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="e.g. Z1-S4"
                className="w-full rounded-xl border border-white/25 bg-[#040610] px-3.5 py-2 font-mono text-sm uppercase text-white placeholder:normal-case placeholder:text-white/75 focus:border-[#39ff6b]/70 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="school-zone" className="mb-1 block text-xs font-medium text-white">
                Zone
              </label>
              <input
                id="school-zone"
                list="available-zones-list"
                value={zone}
                onChange={(event) => setZone(event.target.value)}
                placeholder="Select or type a zone"
                className="w-full rounded-xl border border-white/25 bg-[#040610] px-3.5 py-2 text-sm text-white placeholder:text-white/75 focus:border-[#39ff6b]/70 focus:outline-none"
              />
              <datalist id="available-zones-list">
                {zones.map((z) => (
                  <option key={z} value={z} />
                ))}
              </datalist>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {DEFAULT_ZONES.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setZone(preset)}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                      zone === preset
                        ? 'border-[#39ff6b]/70 bg-[#39ff6b]/20 text-white'
                        : 'border-white/25 bg-white/8 text-white hover:border-white/45'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p className="text-xs text-rose-200" role="alert">
                {error}
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#39ff6b] px-4 py-2 font-display text-xs font-bold text-[#031d11] transition hover:bg-[#61ff88]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{editingId ? 'Update School' : 'Add School'}</span>
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-white/30 px-3.5 py-2 text-xs font-medium text-white hover:bg-white/12"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Schools table */}
        <section className="space-y-3 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search schools by name, code, or zone"
                aria-label="Search schools"
                className="w-full rounded-xl border border-white/25 bg-[#080a16]/88 py-2 pl-10 pr-4 text-sm text-white placeholder:text-white/75 focus:border-[#39ff6b]/70 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter schools by zone"
              value={zoneFilter}
              onChange={(event) => setZoneFilter(event.target.value)}
              className="rounded-xl border border-white/25 bg-[#080a16]/88 px-3.5 py-2 text-xs font-semibold text-white focus:border-[#39ff6b]/70 focus:outline-none"
            >
              <option value="all">All Zones</option>
              {activeZones.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-white/20 bg-[#080a16]/86 backdrop-blur-md">
            <table className="w-full min-w-[660px] text-left text-sm">
              <thead className="border-b border-white/15 text-xs font-semibold text-white">
                <tr>
                  <th className="px-4 py-3 font-semibold">School</th>
                  <th className="px-4 py-3 font-semibold">Zone</th>
                  <th className="px-4 py-3 text-right font-semibold">Registered</th>
                  <th className="px-4 py-3 text-right font-semibold">Attempts</th>
                  <th className="px-4 py-3 text-right font-semibold">Avg Score</th>
                  <th className="px-4 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredSchools.map((school) => {
                  const st = statsBySchool.get(school.id) ?? {
                    registered: 0,
                    attempts: 0,
                    avgScore: 0,
                    passRate: 0,
                  };
                  return (
                    <tr
                      key={school.id}
                      className={`transition hover:bg-white/6 ${
                        editingId === school.id ? 'bg-[#39ff6b]/10' : ''
                      }`}
                    >
                      <td className="px-4 py-3">
                        <span className="block font-semibold text-white">{school.name}</span>
                        <span className="font-mono text-xs text-white">{school.code}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-2.5 py-1 text-xs font-medium text-white">
                          <MapPin className="h-3 w-3 text-[#22eaff]" />
                          {school.zone}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-white">
                        {st.registered}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-white">
                        {st.attempts}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-white">
                        {st.attempts > 0 ? `${st.avgScore}%` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleEdit(school)}
                            aria-label={`Edit school ${school.name}`}
                            className="rounded-lg p-1.5 text-white transition hover:bg-white/14"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteSchool(school.id);
                              if (editingId === school.id) resetForm();
                            }}
                            aria-label={`Delete school ${school.name}`}
                            className="rounded-lg p-1.5 text-white transition hover:bg-rose-950/60 hover:text-rose-200"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filteredSchools.length === 0 && (
              <p className="px-5 py-8 text-center text-sm text-white">
                No schools match your filter.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
