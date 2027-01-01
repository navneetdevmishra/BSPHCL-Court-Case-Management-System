import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { RoleBadge } from '../components/StatusBadge.jsx';
import { formatDateTime } from '../utils/formatters.js';

export default function AuditLogsPage({ logs, loading }) {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('All');

  const actions = useMemo(() => {
    const set = new Set(['All']);
    for (const l of logs) {
      if (l.action) set.add(l.action);
    }
    return [...set];
  }, [logs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (actionFilter !== 'All' && log.action !== actionFilter) return false;
      if (q) {
        const hay = [log.actorName, log.actorRole, log.action, log.entityType, log.details]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, search, actionFilter]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-[#0F2A5C]">System Audit Log</h1>
        <p className="mt-0.5 text-xs text-slate-600">
          Immutable governance trail of authentications, case modifications, counsel assignments, approvals, and RBAC updates.
        </p>
      </div>

      <search className="gov-card p-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="audit-search" className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
              Search Actor, Entity, or Event Details
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="audit-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by actor, case number, or action details..."
                className="ccms-input pl-8"
              />
            </div>
          </div>

          <div>
            <label htmlFor="audit-action" className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
              Event Type
            </label>
            <select
              id="audit-action"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="ccms-input"
            >
              {actions.map((act) => (
                <option key={act} value={act}>
                  {act === 'All' ? 'All Actions' : act}
                </option>
              ))}
            </select>
          </div>
        </div>
      </search>

      <div className="gov-card overflow-hidden">
        {loading ? (
          <div className="p-6 text-center text-xs text-slate-500">Loading audit logs…</div>
        ) : (
          <div className="table-wrapper">
            <table className="ccms-table">
              <thead>
                <tr>
                  <th scope="col">Date &amp; Time</th>
                  <th scope="col">Actor</th>
                  <th scope="col">Role</th>
                  <th scope="col">Action</th>
                  <th scope="col">Entity</th>
                  <th scope="col">Event Details</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((log) => (
                  <tr key={log._id}>
                    <td data-label="Date & Time" className="whitespace-nowrap text-xs text-slate-600">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td data-label="Actor" className="whitespace-nowrap font-semibold text-slate-900">
                      {log.actorName}
                    </td>
                    <td data-label="Role" className="whitespace-nowrap">
                      <RoleBadge role={log.actorRole} />
                    </td>
                    <td data-label="Action" className="whitespace-nowrap">
                      <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#0F2A5C]">
                        {log.action}
                      </span>
                    </td>
                    <td data-label="Entity" className="whitespace-nowrap text-xs text-slate-600">
                      {log.entityType}
                    </td>
                    <td data-label="Event Details" className="text-slate-700">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
