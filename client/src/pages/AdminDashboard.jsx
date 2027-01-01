import {
  CalendarClock,
  CheckSquare,
  FileCheck2,
  FolderPlus,
  Plus,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { CategoryBadge, CourtBadge, StatusBadge } from '../components/StatusBadge.jsx';
import { formatDate, getDaysUntil, getUrgencyBadgeText } from '../utils/formatters.js';

const STATUS_COLORS = {
  Pending: '#D97706', // Muted Amber
  Stayed: '#B91C1C', // Muted Red
  Disposed: '#047857', // Muted Green
};

export default function AdminDashboard({
  data,
  loading,
  onOpenCase,
  onOpenNewCase,
  onNavigate,
  onNavigateCasesStatus,
}) {
  if (loading || !data) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="gov-card h-24 animate-pulse p-4" />
          ))}
        </div>
        <div className="gov-card h-72 animate-pulse p-4" />
      </div>
    );
  }

  const kpis = data.kpis || {};
  const adminMeta = data.admin || {};
  const byStatus = data.charts?.byStatus || [];
  const byCourt = data.charts?.byCourt || [];
  const upcomingHearings = data.upcomingHearings || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F2A5C]">
            Legal Cell Admin Dashboard
          </h1>
          <p className="mt-0.5 text-xs text-slate-600">
            Case docketing, advocate assignment, document verification, and staff request intake.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('approvals')}
            className="inline-flex min-h-9 items-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2A5C] hover:bg-slate-50"
          >
            <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Docs Review ({adminMeta.pendingDocsCount ?? 0})</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('requests')}
            className="inline-flex min-h-9 items-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2A5C] hover:bg-slate-50"
          >
            <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Case Requests ({adminMeta.pendingRequestsCount ?? 0})</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewCase}
            className="inline-flex min-h-9 items-center gap-1.5 rounded bg-[#0F2A5C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0B1F44]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Register Case</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <button
          type="button"
          onClick={() => onNavigateCasesStatus('All')}
          className="gov-card p-3.5 text-left hover:border-[#0F2A5C]"
        >
          <p className="text-[11px] font-bold uppercase text-slate-500">Total Cases</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F2A5C]">{kpis.totalCases ?? 0}</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateCasesStatus('Pending')}
          className="gov-card p-3.5 text-left hover:border-[#0F2A5C]"
        >
          <p className="text-[11px] font-bold uppercase text-amber-800">Pending</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-amber-900">{kpis.pendingCases ?? 0}</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateCasesStatus('Stayed')}
          className="gov-card p-3.5 text-left hover:border-[#0F2A5C]"
        >
          <p className="text-[11px] font-bold uppercase text-red-800">Stayed</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-red-800">{kpis.stayedCases ?? 0}</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateCasesStatus('Disposed')}
          className="gov-card p-3.5 text-left hover:border-[#0F2A5C]"
        >
          <p className="text-[11px] font-bold uppercase text-emerald-800">Disposed</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-800">{kpis.disposedCases ?? 0}</p>
        </button>

        <div className="gov-card p-3.5">
          <p className="text-[11px] font-bold uppercase text-slate-500">Hearings (7d)</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F2A5C]">
            {kpis.upcomingHearingsCount ?? 0}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('approvals')}
          className="gov-card p-3.5 text-left hover:border-[#0F2A5C]"
        >
          <p className="text-[11px] font-bold uppercase text-slate-500">Docs Pending</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F2A5C]">
            {adminMeta.pendingDocsCount ?? 0}
          </p>
        </button>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="gov-card min-w-0 p-4">
          <div className="mb-3 flex items-center justify-between border-b border-[#E2E8F0] pb-2">
            <h2 className="text-sm font-bold text-[#0F2A5C]">Docket by Case Status</h2>
            <span className="text-[11px] text-slate-500">Live MongoDB Aggregation</span>
          </div>
          <div className="h-60 w-full min-w-0">
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={byStatus} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  interval={0}
                  tickFormatter={(v) => (v === 'Electricity Ombudsman, Bihar' ? 'Ombudsman' : v)}
                  tick={{ fill: '#334155', fontSize: 11 }}
                />
                <YAxis allowDecimals={false} tick={{ fill: '#475569', fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Cases" radius={[2, 2, 0, 0]} maxBarSize={56}>
                  {byStatus.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#0F2A5C'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="gov-card min-w-0 p-4">
          <div className="mb-3 flex items-center justify-between border-b border-[#E2E8F0] pb-2">
            <h2 className="text-sm font-bold text-[#0F2A5C]">Docket by Judicial Forum</h2>
            <span className="text-[11px] text-slate-500">PHC · CGRF · Ombudsman · District</span>
          </div>
          <div className="h-60 w-full min-w-0">
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={byCourt} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  interval={0}
                  tickFormatter={(v) => (v === 'Electricity Ombudsman, Bihar' ? 'Ombudsman' : v)}
                  tick={{ fill: '#334155', fontSize: 11 }}
                />
                <YAxis allowDecimals={false} tick={{ fill: '#475569', fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Cases" fill="#0F2A5C" radius={[2, 2, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Upcoming Hearings Alert Table */}
      <section className="gov-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[#0F2A5C]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#0F2A5C]">
              Upcoming Hearings Cause List (Next 7 Days)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('cases')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F2A5C] hover:underline"
          >
            <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open All Cases &amp; Export CSV</span>
          </button>
        </div>

        {upcomingHearings.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No hearings scheduled within the next 7 days.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="ccms-table">
              <thead>
                <tr>
                  <th scope="col">Urgency</th>
                  <th scope="col">Case No.</th>
                  <th scope="col">Title &amp; Petitioner</th>
                  <th scope="col">Forum / Category</th>
                  <th scope="col">Hearing Date</th>
                  <th scope="col">Assigned Counsel</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {upcomingHearings.map((item) => {
                  const days = getDaysUntil(item.nextHearingDate);
                  return (
                    <tr key={item._id}>
                      <td data-label="Urgency" className="whitespace-nowrap">
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-bold ${
                            days !== null && days <= 2
                              ? 'border-red-300 bg-red-50 text-red-800'
                              : 'border-amber-300 bg-amber-50 text-amber-900'
                          }`}
                        >
                          {getUrgencyBadgeText(days)}
                        </span>
                      </td>
                      <td data-label="Case No." className="whitespace-nowrap font-mono font-bold text-[#0F2A5C]">
                        {item.caseNumber}
                      </td>
                      <td data-label="Title">
                        <div className="font-semibold text-slate-900">{item.title}</div>
                        <div className="text-[11px] text-slate-500">Pet: {item.petitioner}</div>
                      </td>
                      <td data-label="Forum" className="whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <CourtBadge courtName={item.courtName} />
                          <CategoryBadge category={item.category} />
                        </div>
                      </td>
                      <td data-label="Hearing Date" className="whitespace-nowrap font-medium text-slate-800">
                        {formatDate(item.nextHearingDate)}
                      </td>
                      <td data-label="Counsel" className="text-slate-700">
                        {item.lawyerName || item.lawyerId?.fullName || 'Unassigned'}
                      </td>
                      <td data-label="Status" className="whitespace-nowrap">
                        <StatusBadge status={item.status} />
                      </td>
                      <td data-label="Action" className="whitespace-nowrap text-right">
                        <button
                          type="button"
                          onClick={() => onOpenCase(item._id)}
                          className="rounded border border-[#0F2A5C] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F2A5C] hover:bg-blue-50"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
