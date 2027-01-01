import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  Eye,
  Gavel,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { CategoryBadge, CourtBadge, StatusBadge } from '../components/StatusBadge.jsx';
import { collator, exportCasesToCsv, formatDate } from '../utils/formatters.js';

const STATUSES = ['All', 'Pending', 'Stayed', 'Disposed'];

export default function CasesPage({
  role,
  cases,
  loading,
  courts = [],
  categories = [],
  filters,
  onFiltersChange,
  onOpenCase,
  onOpenNewCase,
  onEditCase,
  onDeleteCase,
  onQuickHearing,
  onQuickUploadPdf,
}) {
  const [sortConfig, setSortConfig] = useState({ key: 'nextHearingDate', direction: 'ascending' });
  const [sortStatusText, setSortStatusText] = useState('');

  const canManageCases = role === 'Admin' || role === 'Super Admin';
  const isLawyer = role === 'Lawyer';

  const courtOptions = useMemo(() => {
    const set = new Set(['All', ...courts.map((c) => c.name)]);
    for (const item of cases) if (item.courtName) set.add(item.courtName);
    return [...set];
  }, [courts, cases]);

  const categoryOptions = useMemo(() => {
    const set = new Set(['All', ...categories.map((c) => c.name)]);
    for (const item of cases) if (item.category) set.add(item.category);
    return [...set];
  }, [categories, cases]);

  const filteredAndSorted = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    const filtered = cases.filter((c) => {
      if (filters.courtName !== 'All' && c.courtName !== filters.courtName) return false;
      if (filters.category !== 'All' && c.category !== filters.category) return false;
      if (filters.status !== 'All' && c.status !== filters.status) return false;
      if (filters.lawyerId && (c.lawyerId?._id || c.lawyerId) !== filters.lawyerId) return false;

      if (query) {
        const hay = [
          c.caseNumber,
          c.title,
          c.petitioner,
          c.respondent,
          c.lawyerName,
          c.courtName,
          c.category,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    const factor = sortConfig.direction === 'ascending' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortConfig.key === 'nextHearingDate' || sortConfig.key === 'filingDate') {
        const ta = a[sortConfig.key] ? new Date(a[sortConfig.key]).getTime() : Number.MAX_SAFE_INTEGER;
        const tb = b[sortConfig.key] ? new Date(b[sortConfig.key]).getTime() : Number.MAX_SAFE_INTEGER;
        if (ta === tb) return 0;
        return (ta - tb) * factor;
      }
      const va = String(a[sortConfig.key] || '');
      const vb = String(b[sortConfig.key] || '');
      return collator.compare(va, vb) * factor;
    });
  }, [cases, filters, sortConfig]);

  const handleSort = (key, label) => {
    setSortConfig((prev) => {
      const nextDir =
        prev.key === key && prev.direction === 'ascending' ? 'descending' : 'ascending';
      setSortStatusText(`Sorted by ${label}, ${nextDir}, ${filteredAndSorted.length} cases`);
      return { key, direction: nextDir };
    });
  };

  const renderSortIcon = (key) => {
    if (sortConfig.key !== key) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />;
    }
    return sortConfig.direction === 'ascending' ? (
      <ArrowUp className="h-3.5 w-3.5 text-[#0F2A5C]" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-[#0F2A5C]" aria-hidden="true" />
    );
  };

  const hasActiveFilters =
    filters.search ||
    filters.courtName !== 'All' ||
    filters.category !== 'All' ||
    filters.status !== 'All' ||
    Boolean(filters.lawyerId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F2A5C]">
            {isLawyer ? 'My Assigned Cases' : 'Court Case Registry'}
          </h1>
          <p className="mt-0.5 text-xs text-slate-600">
            {isLawyer
              ? 'Strictly scoped to cases assigned to your counsel profile.'
              : 'Searchable, sortable, and filterable BSPHCL litigation docket.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManageCases ? (
            <>
              <button
                type="button"
                onClick={() => exportCasesToCsv(filteredAndSorted)}
                disabled={filteredAndSorted.length === 0}
                className="inline-flex min-h-9 items-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5 text-[#0F2A5C]" aria-hidden="true" />
                <span>Export CSV Report</span>
              </button>
              <button
                type="button"
                onClick={onOpenNewCase}
                className="inline-flex min-h-9 items-center gap-1.5 rounded bg-[#0F2A5C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0B1F44]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add New Case</span>
              </button>
            </>
          ) : null}
        </div>
      </div>

      {/* Filters */}
      <search className="gov-card p-3.5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div className="xl:col-span-2">
            <label htmlFor="case-search" className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
              Search Case No, Title, Petitioner, or Advocate
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="case-search"
                type="search"
                autoCorrect="off"
                spellCheck={false}
                value={filters.search}
                onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
                placeholder="e.g. CWJC/14892, Maa Tara, CGRF..."
                className="ccms-input pl-8"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-court" className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
              Court / Forum
            </label>
            <select
              id="filter-court"
              value={filters.courtName}
              onChange={(e) => onFiltersChange({ ...filters, courtName: e.target.value })}
              className="ccms-input"
            >
              {courtOptions.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Courts' : c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-category" className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
              Category
            </label>
            <select
              id="filter-category"
              value={filters.category}
              onChange={(e) => onFiltersChange({ ...filters, category: e.target.value })}
              className="ccms-input"
            >
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-status" className="mb-1 block text-[11px] font-bold uppercase text-slate-600">
              Status
            </label>
            <select
              id="filter-status"
              value={filters.status}
              onChange={(e) => onFiltersChange({ ...filters, status: e.target.value })}
              className="ccms-input"
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st === 'All' ? 'All Statuses' : st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2.5 text-xs text-slate-600">
          <p>
            Showing <span className="font-bold text-slate-900">{filteredAndSorted.length}</span> of{' '}
            <span className="font-semibold text-slate-900">{cases.length}</span> cases
            {filters.lawyerLabel ? (
              <span className="ml-2 rounded border border-[#0F2A5C]/30 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#0F2A5C]">
                Advocate: {filters.lawyerLabel}
              </span>
            ) : null}
          </p>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={() =>
                onFiltersChange({
                  search: '',
                  courtName: 'All',
                  category: 'All',
                  status: 'All',
                  lawyerId: '',
                  lawyerLabel: '',
                })
              }
              className="inline-flex min-h-8 items-center gap-1 rounded border border-[#CBD5E1] bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          ) : null}
        </div>
      </search>

      <div role="status" aria-live="polite" className="visually-hidden">
        {sortStatusText}
      </div>

      {/* Table */}
      <div className="gov-card overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading BSPHCL case docket…</div>
        ) : filteredAndSorted.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-slate-500">
            No matching court cases found.
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="cases-table-caption"
            className="table-wrapper"
          >
            <table className="ccms-table">
              <caption id="cases-table-caption" className="visually-hidden">
                BSPHCL Court Cases Registry ({filteredAndSorted.length} rows)
              </caption>
              <thead>
                <tr>
                  <th
                    scope="col"
                    {...(sortConfig.key === 'caseNumber' ? { 'aria-sort': sortConfig.direction } : {})}
                  >
                    <button
                      type="button"
                      aria-description="Sortable"
                      onClick={() => handleSort('caseNumber', 'Case Number')}
                    >
                      <span>Case No.</span>
                      {renderSortIcon('caseNumber')}
                    </button>
                  </th>
                  <th
                    scope="col"
                    {...(sortConfig.key === 'title' ? { 'aria-sort': sortConfig.direction } : {})}
                  >
                    <button
                      type="button"
                      aria-description="Sortable"
                      onClick={() => handleSort('title', 'Title')}
                    >
                      <span>Case Title &amp; Parties</span>
                      {renderSortIcon('title')}
                    </button>
                  </th>
                  <th
                    scope="col"
                    {...(sortConfig.key === 'courtName' ? { 'aria-sort': sortConfig.direction } : {})}
                  >
                    <button
                      type="button"
                      aria-description="Sortable"
                      onClick={() => handleSort('courtName', 'Court')}
                    >
                      <span>Forum / Category</span>
                      {renderSortIcon('courtName')}
                    </button>
                  </th>
                  <th
                    scope="col"
                    {...(sortConfig.key === 'status' ? { 'aria-sort': sortConfig.direction } : {})}
                  >
                    <button
                      type="button"
                      aria-description="Sortable"
                      onClick={() => handleSort('status', 'Status')}
                    >
                      <span>Status</span>
                      {renderSortIcon('status')}
                    </button>
                  </th>
                  <th
                    scope="col"
                    {...(sortConfig.key === 'nextHearingDate' ? { 'aria-sort': sortConfig.direction } : {})}
                  >
                    <button
                      type="button"
                      aria-description="Sortable"
                      onClick={() => handleSort('nextHearingDate', 'Next Hearing Date')}
                    >
                      <span>Next Hearing</span>
                      {renderSortIcon('nextHearingDate')}
                    </button>
                  </th>
                  <th scope="col">Assigned Counsel</th>
                  <th scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAndSorted.map((c) => (
                  <tr key={c._id}>
                    <td data-label="Case No." className="whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenCase(c._id)}
                        className="font-mono font-bold text-[#0F2A5C] hover:underline"
                      >
                        {c.caseNumber}
                      </button>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        Filed: {formatDate(c.filingDate)}
                      </div>
                    </td>

                    <td data-label="Title & Parties" className="max-w-md">
                      <div className="font-semibold text-slate-900">{c.title}</div>
                      <div className="mt-0.5 text-[11px] text-slate-600">
                        <span className="font-medium">Pet:</span> {c.petitioner}{' '}
                        <span className="text-slate-400">vs.</span>{' '}
                        <span className="font-medium">Resp:</span> {c.respondent || 'BSPHCL'}
                      </div>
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

                    <td data-label="Next Hearing" className="whitespace-nowrap">
                      <div className="font-medium text-slate-800">
                        {formatDate(c.nextHearingDate, 'Not Scheduled')}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {c.hearings?.length || 0} hearing(s)
                      </div>
                    </td>

                    <td data-label="Counsel" className="min-w-40">
                      <div className="font-medium text-slate-900">
                        {c.lawyerName || c.lawyerId?.fullName || 'Unassigned'}
                      </div>
                      {c.lawyerId?.phone && role === 'User' ? (
                        <div className="text-[11px] text-slate-500">{c.lawyerId.phone}</div>
                      ) : null}
                      {c.lawyerId?.barRegNo && role !== 'User' ? (
                        <div className="text-[11px] text-slate-500">{c.lawyerId.barRegNo}</div>
                      ) : null}
                    </td>

                    <td data-label="Actions" className="whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenCase(c._id)}
                          aria-label={`View details for ${c.caseNumber}`}
                          title="View Case Dossier"
                          className="inline-flex min-h-8 min-w-8 items-center justify-center rounded border border-[#CBD5E1] bg-white px-2 text-xs font-semibold text-[#0F2A5C] hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>

                        {isLawyer ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onQuickHearing?.(c)}
                              aria-label={`Update hearing for ${c.caseNumber}`}
                              title="Update Hearing"
                              className="inline-flex min-h-8 min-w-8 items-center justify-center rounded border border-[#0F2A5C] bg-white px-2 text-xs font-semibold text-[#0F2A5C] hover:bg-blue-50"
                            >
                              <Gavel className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onQuickUploadPdf?.(c)}
                              aria-label={`Upload PDF for ${c.caseNumber}`}
                              title="Upload Court Order PDF"
                              className="inline-flex min-h-8 min-w-8 items-center justify-center rounded border border-[#CBD5E1] bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </>
                        ) : null}

                        {canManageCases ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onEditCase(c)}
                              aria-label={`Edit or assign lawyer for ${c.caseNumber}`}
                              title="Edit Case / Assign Lawyer"
                              className="inline-flex min-h-8 min-w-8 items-center justify-center rounded border border-[#CBD5E1] bg-white px-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteCase(c)}
                              aria-label={`Delete ${c.caseNumber}`}
                              title="Delete Case"
                              className="inline-flex min-h-8 min-w-8 items-center justify-center rounded border border-red-300 bg-white px-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </>
                        ) : null}
                      </div>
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
