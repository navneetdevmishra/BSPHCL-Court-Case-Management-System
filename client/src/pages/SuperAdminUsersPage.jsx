import { useMemo, useState } from 'react';
import { Pencil, Power, Search, UserPlus } from 'lucide-react';
import { RoleBadge, StatusBadge } from '../components/StatusBadge.jsx';
import { formatDateTime } from '../utils/formatters.js';

export default function SuperAdminUsersPage({
  users,
  loading,
  currentUserId,
  onCreateUser,
  onEditUser,
  onToggleStatus,
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'All' && u.role !== roleFilter) return false;
      if (statusFilter === 'Active' && !u.isActive) return false;
      if (statusFilter === 'Inactive' && u.isActive) return false;
      if (q) {
        const hay = [u.fullName, u.email, u.department, u.role].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [users, search, roleFilter, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F2A5C]">User &amp; Role Management</h1>
          <p className="mt-0.5 text-xs text-slate-600">
            Create, edit, and activate or deactivate Admin, Lawyer, and Department User accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateUser}
          className="inline-flex min-h-9 items-center gap-1.5 rounded bg-[#0F2A5C] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0B1F44]"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          <span>Create User Account</span>
        </button>
      </div>

      <search className="gov-card p-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label htmlFor="user-search" className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
              Search Name, Email, or Department
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="user-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search users..."
                className="ccms-input pl-8"
              />
            </div>
          </div>

          <div>
            <label htmlFor="user-role-filter" className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
              Role
            </label>
            <select
              id="user-role-filter"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="ccms-input"
            >
              <option value="All">All Roles</option>
              <option value="Super Admin">Super Admin</option>
              <option value="Admin">Admin</option>
              <option value="Lawyer">Lawyer</option>
              <option value="User">User</option>
            </select>
          </div>

          <div>
            <label htmlFor="user-status-filter" className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
              Account Status
            </label>
            <select
              id="user-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="ccms-input"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>
      </search>

      <div className="gov-card overflow-hidden">
        {loading ? (
          <div className="p-6 text-center text-xs text-slate-500">Loading system accounts…</div>
        ) : (
          <div className="table-wrapper">
            <table className="ccms-table">
              <thead>
                <tr>
                  <th scope="col">User</th>
                  <th scope="col">Role</th>
                  <th scope="col">Department / Wing</th>
                  <th scope="col">Linked Counsel</th>
                  <th scope="col">Status</th>
                  <th scope="col">Last Login</th>
                  <th scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => {
                  const isSelf = u._id === currentUserId;
                  return (
                    <tr key={u._id}>
                      <td data-label="User">
                        <div className="font-semibold text-slate-900">{u.fullName}</div>
                        <div className="font-mono text-[11px] text-slate-500">{u.email}</div>
                      </td>
                      <td data-label="Role" className="whitespace-nowrap">
                        <RoleBadge role={u.role} />
                      </td>
                      <td data-label="Department" className="text-slate-700">
                        {u.department}
                      </td>
                      <td data-label="Linked Counsel" className="text-xs text-slate-600">
                        {u.lawyerId ? (
                          <span>
                            {u.lawyerId.fullName} ({u.lawyerId.barRegNo})
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td data-label="Status" className="whitespace-nowrap">
                        <StatusBadge status={u.isActive ? 'Active' : 'Inactive'} />
                      </td>
                      <td data-label="Last Login" className="whitespace-nowrap text-xs text-slate-600">
                        {formatDateTime(u.lastLoginAt, 'Never')}
                      </td>
                      <td data-label="Actions" className="whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEditUser(u)}
                            className="inline-flex min-h-8 items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            disabled={isSelf && u.isActive}
                            onClick={() => onToggleStatus(u)}
                            title={isSelf ? 'Cannot deactivate your own active session' : undefined}
                            className={`inline-flex min-h-8 items-center gap-1 rounded border px-2.5 py-1 text-xs font-semibold disabled:opacity-40 ${
                              u.isActive
                                ? 'border-red-300 bg-red-50 text-red-800 hover:bg-red-100'
                                : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                            }`}
                          >
                            <Power className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{u.isActive ? 'Deactivate' : 'Activate'}</span>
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
      </div>
    </div>
  );
}
