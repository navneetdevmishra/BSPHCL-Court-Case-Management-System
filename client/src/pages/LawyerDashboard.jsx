import { CalendarClock, FileText, Gavel, Upload } from 'lucide-react';
import { CategoryBadge, CourtBadge, StatusBadge } from '../components/StatusBadge.jsx';
import { formatDate, getDaysUntil, getUrgencyBadgeText } from '../utils/formatters.js';

export default function LawyerDashboard({
  user,
  data,
  cases,
  loading,
  onOpenCase,
  onQuickHearing,
  onQuickUploadPdf,
  onNavigate,
}) {
  if (loading || !data) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="gov-card h-24 animate-pulse p-4" />
          ))}
        </div>
        <div className="gov-card h-64 animate-pulse p-4" />
      </div>
    );
  }

  const kpis = data.kpis || {};
  const upcomingHearings = data.upcomingHearings || [];
  const lawyerMeta = data.lawyer || {};
  const profile = user?.lawyerProfile;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F2A5C]">Panel Counsel Workbench</h1>
          <p className="mt-0.5 text-xs text-slate-600">
            Restricted advocate docket for{' '}
            <span className="font-semibold text-slate-900">
              {profile?.fullName || user?.fullName}
            </span>
            {profile?.barRegNo ? ` (Bar Reg: ${profile.barRegNo})` : ''} — showing only your assigned BSPHCL matters.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('cases')}
          className="inline-flex min-h-9 items-center gap-1.5 rounded bg-[#0F2A5C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0B1F44]"
        >
          <span>View All Assigned Cases ({cases.length})</span>
        </button>
      </div>

      {/* Scoped KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="gov-card p-3.5">
          <p className="text-[11px] font-bold uppercase text-slate-500">Assigned Cases</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F2A5C]">
            {kpis.totalCases ?? 0}
          </p>
        </div>
        <div className="gov-card p-3.5">
          <p className="text-[11px] font-bold uppercase text-amber-800">Pending</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-amber-900">
            {kpis.pendingCases ?? 0}
          </p>
        </div>
        <div className="gov-card p-3.5">
          <p className="text-[11px] font-bold uppercase text-red-800">Stayed</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-red-800">
            {kpis.stayedCases ?? 0}
          </p>
        </div>
        <div className="gov-card p-3.5">
          <p className="text-[11px] font-bold uppercase text-emerald-800">Disposed</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-800">
            {kpis.disposedCases ?? 0}
          </p>
        </div>
        <div className="gov-card p-3.5">
          <p className="text-[11px] font-bold uppercase text-slate-500">Hearings (7d)</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F2A5C]">
            {kpis.upcomingHearingsCount ?? 0}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {lawyerMeta.pendingDocsCount ?? 0} doc(s) awaiting Admin approval
          </p>
        </div>
      </div>

      {/* Upcoming Cause List */}
      <section className="gov-card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
          <CalendarClock className="h-4 w-4 text-[#0F2A5C]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[#0F2A5C]">
            My Upcoming Hearings (Next 7 Days)
          </h2>
        </div>

        {upcomingHearings.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            You have no assigned hearings within the next 7 days.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="ccms-table">
              <thead>
                <tr>
                  <th scope="col">Schedule</th>
                  <th scope="col">Case No.</th>
                  <th scope="col">Title &amp; Petitioner</th>
                  <th scope="col">Forum</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-right">Counsel Actions</th>
                </tr>
              </thead>
              <tbody>
                {upcomingHearings.map((c) => {
                  const days = getDaysUntil(c.nextHearingDate);
                  return (
                    <tr key={c._id}>
                      <td data-label="Schedule" className="whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{formatDate(c.nextHearingDate)}</div>
                        <span
                          className={`mt-0.5 inline-block rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                            days !== null && days <= 2
                              ? 'border-red-300 bg-red-50 text-red-800'
                              : 'border-amber-300 bg-amber-50 text-amber-900'
                          }`}
                        >
                          {getUrgencyBadgeText(days)}
                        </span>
                      </td>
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
                        <CourtBadge courtName={c.courtName} />
                      </td>
                      <td data-label="Status" className="whitespace-nowrap">
                        <StatusBadge status={c.status} />
                      </td>
                      <td data-label="Actions" className="whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onQuickHearing(c)}
                            className="inline-flex min-h-8 items-center gap-1 rounded bg-[#0F2A5C] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0B1F44]"
                          >
                            <Gavel className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Update Hearing</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onQuickUploadPdf(c)}
                            className="inline-flex min-h-8 items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F2A5C] hover:bg-slate-50"
                          >
                            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Order PDF</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Assigned Cases Summary Table */}
      <section className="gov-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#0F2A5C]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#0F2A5C]">My Assigned Cases ({cases.length})</h2>
          </div>
        </div>

        <div className="table-wrapper">
          <table className="ccms-table">
            <thead>
              <tr>
                <th scope="col">Case No.</th>
                <th scope="col">Title</th>
                <th scope="col">Court / Category</th>
                <th scope="col">Status</th>
                <th scope="col">Next Hearing</th>
                <th scope="col">Docs</th>
                <th scope="col" className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {cases.map((c) => (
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
                  <td data-label="Court" className="whitespace-nowrap">
                    <div className="flex flex-col items-start gap-1">
                      <CourtBadge courtName={c.courtName} />
                      <CategoryBadge category={c.category} />
                    </div>
                  </td>
                  <td data-label="Status" className="whitespace-nowrap">
                    <StatusBadge status={c.status} />
                  </td>
                  <td data-label="Next Hearing" className="whitespace-nowrap text-slate-800">
                    {formatDate(c.nextHearingDate, 'Not Scheduled')}
                  </td>
                  <td data-label="Docs" className="whitespace-nowrap text-xs text-slate-600">
                    {c.documents?.length || 0} file(s)
                  </td>
                  <td data-label="Actions" className="whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onQuickHearing(c)}
                        className="rounded border border-[#0F2A5C] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F2A5C] hover:bg-blue-50"
                      >
                        Log Hearing
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickUploadPdf(c)}
                        className="rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Upload PDF
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
