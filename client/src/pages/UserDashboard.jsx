import { useMemo, useState } from 'react';
import { FolderPlus, Mail, Phone, Search } from 'lucide-react';
import { CategoryBadge, CourtBadge, StatusBadge } from '../components/StatusBadge.jsx';
import { formatDate } from '../utils/formatters.js';

export default function UserDashboard({
  user,
  data,
  cases,
  loading,
  onOpenCase,
  onNavigate,
}) {
  const [search, setSearch] = useState('');

  const quickResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? cases.filter((c) =>
          [c.caseNumber, c.title, c.petitioner, c.lawyerName, c.courtName]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(q)
        )
      : cases;
    return list.slice(0, 8);
  }, [cases, search]);

  if (loading || !data) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="gov-card h-24 animate-pulse p-4" />
          ))}
        </div>
        <div className="gov-card h-64 animate-pulse p-4" />
      </div>
    );
  }

  const kpis = data.kpis || {};
  const viewer = data.viewer || {};

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F2A5C]">
            Department Case Tracker Portal (Read-Only)
          </h1>
          <p className="mt-0.5 text-xs text-slate-600">
            Track live court dates, case status, and assigned counsel contact for{' '}
            <span className="font-semibold text-slate-900">{user?.department}</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('requests')}
          className="inline-flex min-h-9 items-center gap-1.5 rounded bg-[#0F2A5C] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0B1F44]"
        >
          <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Submit Case Request</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="gov-card p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Tracked Cases</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F2A5C]">
            {kpis.totalCases ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {kpis.pendingCases ?? 0} pending · {kpis.stayedCases ?? 0} stayed
          </p>
        </div>

        <div className="gov-card p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Upcoming Hearings (7d)</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F2A5C]">
            {kpis.upcomingHearingsCount ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Scheduled within 7 days</p>
        </div>

        <div className="gov-card p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">My Case Requests</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F2A5C]">
            {viewer.requestsTotal ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {viewer.requestsPending ?? 0} pending · {viewer.requestsApproved ?? 0} approved
          </p>
        </div>

        <div className="gov-card flex flex-col justify-between p-4">
          <div>
            <p className="text-[11px] font-bold uppercase text-slate-500">Need Legal Registration?</p>
            <p className="mt-1 text-xs text-slate-600">
              Forward new court notices to Admin Legal Cell.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('requests')}
            className="mt-2 text-left text-xs font-bold text-[#0F2A5C] hover:underline"
          >
            Open Case Request Form →
          </button>
        </div>
      </div>

      {/* Quick Case & Counsel Lookup */}
      <section className="gov-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
          <h2 className="text-sm font-bold text-[#0F2A5C]">
            Case Status &amp; Assigned Advocate Directory
          </h2>
          <div className="relative w-full sm:w-80">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search case no, petitioner, or advocate..."
              className="ccms-input pl-8"
            />
          </div>
        </div>

        <div className="table-wrapper">
          <table className="ccms-table">
            <thead>
              <tr>
                <th scope="col">Case No.</th>
                <th scope="col">Title &amp; Petitioner</th>
                <th scope="col">Forum / Category</th>
                <th scope="col">Status</th>
                <th scope="col">Next Hearing</th>
                <th scope="col">Assigned Counsel &amp; Contact</th>
                <th scope="col" className="text-right">Dossier</th>
              </tr>
            </thead>
            <tbody>
              {quickResults.map((c) => (
                <tr key={c._id}>
                  <td data-label="Case No." className="whitespace-nowrap font-mono font-bold text-[#0F2A5C]">
                    <button type="button" onClick={() => onOpenCase(c._id)} className="hover:underline">
                      {c.caseNumber}
                    </button>
                  </td>
                  <td data-label="Title">
                    <div className="font-semibold text-slate-900">{c.title}</div>
                    <div className="text-[11px] text-slate-500">Pet: {c.petitioner}</div>
                  </td>
                  <td data-label="Forum" className="whitespace-nowrap">
                    <div className="flex flex-col items-start gap-1">
                      <CourtBadge courtName={c.courtName} />
                      <CategoryBadge category={c.category} />
                    </div>
                  </td>
                  <td data-label="Status" className="whitespace-nowrap">
                    <StatusBadge status={c.status} />
                  </td>
                  <td data-label="Next Hearing" className="whitespace-nowrap font-medium text-slate-800">
                    {formatDate(c.nextHearingDate, 'Not Scheduled')}
                  </td>
                  <td data-label="Counsel Contact" className="text-xs">
                    {c.lawyerId || c.lawyerName ? (
                      <div className="space-y-0.5">
                        <div className="font-semibold text-slate-900">
                          {c.lawyerId?.fullName || c.lawyerName}
                        </div>
                        {c.lawyerId?.phone ? (
                          <div className="flex items-center gap-1 text-slate-600">
                            <Phone className="h-3 w-3" aria-hidden="true" />
                            <a href={`tel:${c.lawyerId.phone}`} className="hover:underline">
                              {c.lawyerId.phone}
                            </a>
                          </div>
                        ) : null}
                        {c.lawyerId?.email ? (
                          <div className="flex items-center gap-1 text-slate-600">
                            <Mail className="h-3 w-3" aria-hidden="true" />
                            <a href={`mailto:${c.lawyerId.email}`} className="hover:underline">
                              {c.lawyerId.email}
                            </a>
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <span className="text-slate-400">Unassigned</span>
                    )}
                  </td>
                  <td data-label="Dossier" className="whitespace-nowrap text-right">
                    <button
                      type="button"
                      onClick={() => onOpenCase(c._id)}
                      className="rounded border border-[#0F2A5C] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F2A5C] hover:bg-blue-50"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-right">
          <button
            type="button"
            onClick={() => onNavigate('cases')}
            className="text-xs font-semibold text-[#0F2A5C] hover:underline"
          >
            Browse Complete Case Registry ({cases.length}) →
          </button>
        </div>
      </section>
    </div>
  );
}
