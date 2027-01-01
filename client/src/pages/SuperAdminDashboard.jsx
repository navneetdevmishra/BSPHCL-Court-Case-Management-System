import { ArrowRight, Database, FileText, FolderKanban, ShieldCheck, Users } from 'lucide-react';
import { StatusBadge, RoleBadge } from '../components/StatusBadge.jsx';
import { formatDateTime } from '../utils/formatters.js';

export default function SuperAdminDashboard({ data, loading, onNavigate }) {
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
  const sa = data.superAdmin || {};
  const deptRows = sa.departmentBreakdown || [];
  const roleRows = sa.roleBreakdown || [];
  const recentLogs = sa.recentAuditLogs || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F2A5C]">
            Super Admin Governance Overview
          </h1>
          <p className="mt-0.5 text-xs text-slate-600">
            Global institutional oversight across BSPHCL departments, user identities, master data, and system audit trail.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('users')}
            className="inline-flex min-h-9 items-center gap-1.5 rounded bg-[#0F2A5C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0B1F44]"
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Manage Users &amp; Roles</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('master')}
            className="inline-flex min-h-9 items-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F2A5C] hover:bg-slate-50"
          >
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Courts &amp; Categories</span>
          </button>
        </div>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="gov-card p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            System Accounts
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#0F2A5C]">
            {sa.activeUsers ?? 0} <span className="text-sm font-normal text-slate-500">/ {sa.totalUsers ?? 0} active</span>
          </p>
          <button
            type="button"
            onClick={() => onNavigate('users')}
            className="mt-2 text-xs font-semibold text-[#0F2A5C] hover:underline"
          >
            Open User Directory →
          </button>
        </div>

        <div className="gov-card p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Panel Advocates
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#0F2A5C]">
            {sa.activeLawyers ?? 0} <span className="text-sm font-normal text-slate-500">/ {sa.totalLawyers ?? 0} empaneled</span>
          </p>
          <button
            type="button"
            onClick={() => onNavigate('lawyers')}
            className="mt-2 text-xs font-semibold text-[#0F2A5C] hover:underline"
          >
            Manage Lawyers →
          </button>
        </div>

        <div className="gov-card p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Master Registry
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#0F2A5C]">
            {sa.courtsCount ?? 0} Courts · {sa.categoriesCount ?? 0} Categories
          </p>
          <button
            type="button"
            onClick={() => onNavigate('master')}
            className="mt-2 text-xs font-semibold text-[#0F2A5C] hover:underline"
          >
            Configure Master Data →
          </button>
        </div>

        <div className="gov-card p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Global Cases Tracked
          </p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#0F2A5C]">
            {kpis.totalCases ?? 0} <span className="text-sm font-normal text-slate-500">({kpis.pendingCases ?? 0} pending)</span>
          </p>
          <button
            type="button"
            onClick={() => onNavigate('cases')}
            className="mt-2 text-xs font-semibold text-[#0F2A5C] hover:underline"
          >
            View Global Docket →
          </button>
        </div>
      </div>

      {/* Department Breakdown & Role Distribution */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <section className="gov-card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
            <div className="flex items-center gap-2">
              <FolderKanban className="h-4 w-4 text-[#0F2A5C]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[#0F2A5C]">
                Department-Wise Litigation Breakdown
              </h2>
            </div>
            <span className="text-xs text-slate-500">{deptRows.length} wings</span>
          </div>

          <div className="table-wrapper">
            <table className="ccms-table">
              <thead>
                <tr>
                  <th scope="col">Department / Wing</th>
                  <th scope="col">Total</th>
                  <th scope="col">Pending</th>
                  <th scope="col">Stayed</th>
                  <th scope="col">Disposed</th>
                </tr>
              </thead>
              <tbody>
                {deptRows.map((row) => (
                  <tr key={row.department}>
                    <td data-label="Department" className="font-semibold text-slate-900">
                      {row.department}
                    </td>
                    <td data-label="Total" className="font-bold tabular-nums text-[#0F2A5C]">
                      {row.total}
                    </td>
                    <td data-label="Pending">
                      <span className="rounded border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900">
                        {row.pending}
                      </span>
                    </td>
                    <td data-label="Stayed">
                      <span className="rounded border border-red-300 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-800">
                        {row.stayed}
                      </span>
                    </td>
                    <td data-label="Disposed">
                      <span className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                        {row.disposed}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="gov-card">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
            <ShieldCheck className="h-4 w-4 text-[#0F2A5C]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#0F2A5C]">Accounts by Role</h2>
          </div>
          <ul className="divide-y divide-[#E2E8F0] p-4">
            {roleRows.map((item) => (
              <li key={item.role} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                <RoleBadge role={item.role} />
                <span className="text-xs font-semibold text-slate-700 tabular-nums">
                  {item.active} active / {item.total} total
                </span>
              </li>
            ))}
          </ul>
          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs text-slate-600">
            Staff Case Requests Pending: <span className="font-bold text-[#0F2A5C]">{sa.pendingRequestsCount ?? 0}</span>
          </div>
        </section>
      </div>

      {/* Recent Audit Logs */}
      <section className="gov-card">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#0F2A5C]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#0F2A5C]">Recent System Audit Log</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('audit')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F2A5C] hover:underline"
          >
            <span>Full Audit Trail</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="table-wrapper">
          <table className="ccms-table">
            <thead>
              <tr>
                <th scope="col">Timestamp</th>
                <th scope="col">Actor</th>
                <th scope="col">Role</th>
                <th scope="col">Action</th>
                <th scope="col">Details</th>
              </tr>
            </thead>
            <tbody>
              {recentLogs.map((log) => (
                <tr key={log._id}>
                  <td data-label="Timestamp" className="whitespace-nowrap text-xs text-slate-600">
                    {formatDateTime(log.createdAt)}
                  </td>
                  <td data-label="Actor" className="whitespace-nowrap font-semibold text-slate-900">
                    {log.actorName}
                  </td>
                  <td data-label="Role" className="whitespace-nowrap">
                    <RoleBadge role={log.actorRole} />
                  </td>
                  <td data-label="Action" className="whitespace-nowrap">
                    <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                      {log.action}
                    </span>
                  </td>
                  <td data-label="Details" className="text-slate-700">
                    {log.details}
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
