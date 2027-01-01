import { useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  Mail,
  Pencil,
  Phone,
  Power,
  Search,
  UserPlus,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge.jsx';

export default function LawyersPage({
  role,
  lawyers,
  loading,
  onAddLawyer,
  onEditLawyer,
  onToggleLawyerStatus,
  onViewLawyerCases,
}) {
  const [search, setSearch] = useState('');
  const [courtFilter, setCourtFilter] = useState('All');

  const canManage = role === 'Super Admin' || role === 'Admin';
  const isSuperAdmin = role === 'Super Admin';

  const courtOptions = useMemo(() => {
    const set = new Set(['All', 'Patna High Court', 'District Court', 'CGRF']);
    for (const l of lawyers) {
      if (l.courtSpecialization) set.add(l.courtSpecialization);
    }
    return [...set];
  }, [lawyers]);

  const filteredLawyers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lawyers.filter((l) => {
      if (
        courtFilter !== 'All' &&
        !String(l.courtSpecialization || '')
          .toLowerCase()
          .includes(courtFilter.toLowerCase())
      ) {
        return false;
      }
      if (q) {
        const hay = [l.fullName, l.barRegNo, l.specialty, l.courtSpecialization, l.email]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [lawyers, search, courtFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F2A5C]">Panel Advocate Directory</h1>
          <p className="mt-0.5 text-xs text-slate-600">
            Empaneled standing counsel representing BSPHCL, NBPDCL, SBPDCL, and BSPTCL.
          </p>
        </div>

        {canManage ? (
          <button
            type="button"
            onClick={onAddLawyer}
            className="inline-flex min-h-9 items-center gap-1.5 rounded bg-[#0F2A5C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0B1F44]"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add New Advocate</span>
          </button>
        ) : null}
      </div>

      <search className="gov-card p-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="lawyer-search" className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
              Search Advocate Name, Bar Reg No, or Specialty
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="lawyer-search"
                type="search"
                autoCorrect="off"
                spellCheck={false}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search advocate name, BR/... registration, or practice area..."
                className="ccms-input pl-8"
              />
            </div>
          </div>

          <div>
            <label htmlFor="lawyer-court" className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
              Court Specialization
            </label>
            <select
              id="lawyer-court"
              value={courtFilter}
              onChange={(e) => setCourtFilter(e.target.value)}
              className="ccms-input"
            >
              {courtOptions.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Courts' : c}
                </option>
              ))}
            </select>
          </div>
        </div>
      </search>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {[1, 2, 3].map((n) => (
            <div key={n} className="gov-card h-48 animate-pulse p-4" />
          ))}
        </div>
      ) : filteredLawyers.length === 0 ? (
        <div className="gov-card px-6 py-10 text-center text-xs text-slate-500">
          No matching advocates found.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredLawyers.map((lawyer) => (
            <li
              key={lawyer._id}
              className="gov-card flex flex-col justify-between p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[#0F2A5C]">{lawyer.fullName}</h2>
                    <p className="mt-0.5 font-mono text-[11px] font-semibold text-slate-500">
                      Bar Reg: {lawyer.barRegNo}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {lawyer.isActive === false ? <StatusBadge status="Inactive" /> : null}
                    {canManage ? (
                      <button
                        type="button"
                        onClick={() => onEditLawyer(lawyer)}
                        aria-label={`Edit ${lawyer.fullName}`}
                        className="inline-flex min-h-8 min-w-8 items-center justify-center rounded border border-[#CBD5E1] bg-white text-slate-700 hover:bg-slate-50"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-slate-700">
                  <p className="flex items-start gap-2">
                    <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F2A5C]" aria-hidden="true" />
                    <span className="font-semibold text-slate-900">{lawyer.courtSpecialization}</span>
                  </p>
                  <p className="flex items-start gap-2 text-slate-600">
                    <Briefcase className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span>{lawyer.specialty}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <a href={`tel:${lawyer.phone}`} className="font-medium text-slate-800 hover:underline">
                      {lawyer.phone}
                    </a>
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <a href={`mailto:${lawyer.email}`} className="truncate font-medium text-slate-800 hover:underline">
                      {lawyer.email}
                    </a>
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3">
                <span className="rounded border border-[#0F2A5C]/30 bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0F2A5C]">
                  {lawyer.activeCasesCount ?? 0} Active Case{(lawyer.activeCasesCount ?? 0) === 1 ? '' : 's'}
                </span>

                <div className="flex items-center gap-1.5">
                  {isSuperAdmin ? (
                    <button
                      type="button"
                      onClick={() => onToggleLawyerStatus?.(lawyer)}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold ${
                        lawyer.isActive !== false
                          ? 'border-red-300 bg-red-50 text-red-800'
                          : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      }`}
                    >
                      <Power className="h-3 w-3" aria-hidden="true" />
                      <span>{lawyer.isActive !== false ? 'Deactivate' : 'Activate'}</span>
                    </button>
                  ) : null}

                  {role !== 'Lawyer' ? (
                    <button
                      type="button"
                      onClick={() => onViewLawyerCases(lawyer)}
                      className="text-xs font-semibold text-[#0F2A5C] hover:underline"
                    >
                      Filter Cases →
                    </button>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
