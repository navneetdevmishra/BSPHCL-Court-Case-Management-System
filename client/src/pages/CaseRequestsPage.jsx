import { useId, useState } from 'react';
import { AlertCircle, Check, FolderPlus, X } from 'lucide-react';
import { CategoryBadge, CourtBadge, StatusBadge } from '../components/StatusBadge.jsx';
import { formatDate } from '../utils/formatters.js';
import { extractApiError, reviewCaseRequest, submitCaseRequest } from '../services/api.js';
import ModalDialog from '../components/ModalDialog.jsx';

export default function CaseRequestsPage({
  role,
  requests,
  loading,
  courts = [],
  categories = [],
  lawyers = [],
  onChanged,
  onOpenCase,
}) {
  const uid = useId();
  const isReviewer = role === 'Admin' || role === 'Super Admin';

  // User submission form state
  const [proposedCaseNumber, setProposedCaseNumber] = useState('');
  const [title, setTitle] = useState('');
  const [courtName, setCourtName] = useState(courts[0]?.name || 'Patna High Court');
  const [category, setCategory] = useState(categories[0]?.name || 'Billing');
  const [petitioner, setPetitioner] = useState('');
  const [respondent, setRespondent] = useState('BSPHCL');
  const [urgency, setUrgency] = useState('Normal');
  const [summary, setSummary] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Admin review modal state
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewAction, setReviewAction] = useState('Approved');
  const [caseNumber, setCaseNumber] = useState('');
  const [lawyerId, setLawyerId] = useState('');
  const [nextHearingDate, setNextHearingDate] = useState('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const courtList = courts.length > 0 ? courts.map((c) => c.name) : ['Patna High Court', 'District Court', 'CGRF'];
  const categoryList = categories.length > 0 ? categories.map((c) => c.name) : ['Billing', 'Service', 'Land/ROW', 'Tender'];

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    if (!title.trim() || !petitioner.trim() || !summary.trim()) {
      setSubmitError('Case title, petitioner, and matter summary are required.');
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      await submitCaseRequest({
        proposedCaseNumber: proposedCaseNumber.trim(),
        title: title.trim(),
        courtName,
        category,
        petitioner: petitioner.trim(),
        respondent: respondent.trim() || 'BSPHCL',
        urgency,
        summary: summary.trim(),
      });
      setProposedCaseNumber('');
      setTitle('');
      setPetitioner('');
      setRespondent('BSPHCL');
      setUrgency('Normal');
      setSummary('');
      onChanged?.('Case request submitted to Legal Cell for Admin approval.');
    } catch (err) {
      setSubmitError(extractApiError(err, 'Unable to submit case request.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openReviewModal = (reqItem, action) => {
    setReviewTarget(reqItem);
    setReviewAction(action);
    setCaseNumber(reqItem.proposedCaseNumber || '');
    setLawyerId('');
    setNextHearingDate('');
    setAdminRemarks('');
    setReviewError('');
  };

  const handleConfirmReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setReviewing(true);
    setReviewError('');
    try {
      await reviewCaseRequest(reviewTarget._id, {
        status: reviewAction,
        adminRemarks: adminRemarks.trim(),
        ...(reviewAction === 'Approved'
          ? {
              caseNumber: caseNumber.trim(),
              lawyerId: lawyerId || null,
              nextHearingDate: nextHearingDate || null,
            }
          : {}),
      });
      const msg =
        reviewAction === 'Approved'
          ? 'Request approved and registered into official Case Docket.'
          : 'Request rejected with remarks.';
      setReviewTarget(null);
      onChanged?.(msg);
    } catch (err) {
      setReviewError(extractApiError(err, 'Unable to process request review.'));
    } finally {
      setReviewing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0F2A5C]">
          {isReviewer ? 'Staff Case Intake Requests' : 'Submit Case Request & Intake Tracker'}
        </h1>
        <p className="mt-0.5 text-xs text-slate-600">
          {isReviewer
            ? 'Review new court notices forwarded by BSPHCL departments and register approved matters.'
            : 'Forward new litigation notices or consumer disputes to the Legal Cell for registration and counsel assignment.'}
        </p>
      </div>

      {/* Submission form for User (also usable by Admin if needed) */}
      {role === 'User' ? (
        <section className="gov-card">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
            <FolderPlus className="h-4 w-4 text-[#0F2A5C]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#0F2A5C]">Submit New Case Request</h2>
          </div>

          <form onSubmit={handleSubmitRequest} className="space-y-4 p-4">
            {submitError ? (
              <div role="alert" className="flex items-center gap-2 rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-4">
              <div>
                <label htmlFor={`${uid}-propNo`} className="mb-1 block text-xs font-bold uppercase text-slate-700">
                  Case / Notice No. (If Known)
                </label>
                <input
                  id={`${uid}-propNo`}
                  type="text"
                  value={proposedCaseNumber}
                  onChange={(e) => setProposedCaseNumber(e.target.value)}
                  placeholder="e.g., CGRF/PAT/601/2027"
                  className="ccms-input"
                />
              </div>

              <div>
                <label htmlFor={`${uid}-court`} className="mb-1 block text-xs font-bold uppercase text-slate-700">
                  Court / Forum *
                </label>
                <select
                  id={`${uid}-court`}
                  value={courtName}
                  onChange={(e) => setCourtName(e.target.value)}
                  className="ccms-input"
                >
                  {courtList.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor={`${uid}-cat`} className="mb-1 block text-xs font-bold uppercase text-slate-700">
                  Category *
                </label>
                <select
                  id={`${uid}-cat`}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="ccms-input"
                >
                  {categoryList.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor={`${uid}-urg`} className="mb-1 block text-xs font-bold uppercase text-slate-700">
                  Urgency
                </label>
                <select
                  id={`${uid}-urg`}
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value)}
                  className="ccms-input"
                >
                  <option value="Normal">Normal</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor={`${uid}-reqTitle`} className="mb-1 block text-xs font-bold uppercase text-slate-700">
                  Subject / Case Title *
                </label>
                <input
                  id={`${uid}-reqTitle`}
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Consumer / Vendor vs. BSPHCL - Matter Subject"
                  className="ccms-input"
                />
              </div>

              <div>
                <label htmlFor={`${uid}-pet`} className="mb-1 block text-xs font-bold uppercase text-slate-700">
                  Petitioner *
                </label>
                <input
                  id={`${uid}-pet`}
                  type="text"
                  required
                  value={petitioner}
                  onChange={(e) => setPetitioner(e.target.value)}
                  placeholder="Petitioner name"
                  className="ccms-input"
                />
              </div>
            </div>

            <div>
              <label htmlFor={`${uid}-summary`} className="mb-1 block text-xs font-bold uppercase text-slate-700">
                Brief Summary &amp; Department Remarks *
              </label>
              <textarea
                id={`${uid}-summary`}
                rows={3}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Summarize the notice received, relief sought, and deadline if any..."
                className="ccms-input"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="min-h-9 rounded bg-[#0F2A5C] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0B1F44] disabled:opacity-60"
              >
                {submitting ? 'Submitting…' : 'Submit Case Request for Approval'}
              </button>
            </div>
          </form>
        </section>
      ) : null}

      {/* Requests Table */}
      <section className="gov-card overflow-hidden">
        <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
          <h2 className="text-sm font-bold text-[#0F2A5C]">
            {isReviewer ? `Submitted Requests (${requests.length})` : `My Submitted Requests (${requests.length})`}
          </h2>
        </div>

        {loading ? (
          <div className="p-6 text-center text-xs text-slate-500">Loading case requests…</div>
        ) : requests.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">No case requests submitted yet.</div>
        ) : (
          <div className="table-wrapper">
            <table className="ccms-table">
              <thead>
                <tr>
                  <th scope="col">Submitted</th>
                  <th scope="col">Title &amp; Summary</th>
                  <th scope="col">Forum / Category</th>
                  <th scope="col">Urgency</th>
                  <th scope="col">Status</th>
                  <th scope="col">Admin Remarks / Case</th>
                  {isReviewer ? <th scope="col" className="text-right">Action</th> : null}
                </tr>
              </thead>
              <tbody>
                {requests.map((reqItem) => (
                  <tr key={reqItem._id}>
                    <td data-label="Submitted" className="whitespace-nowrap">
                      <div className="font-semibold text-slate-900">{reqItem.submittedByName}</div>
                      <div className="text-[11px] text-slate-500">{formatDate(reqItem.createdAt)}</div>
                    </td>
                    <td data-label="Title & Summary" className="max-w-md">
                      <div className="font-semibold text-slate-900">{reqItem.title}</div>
                      {reqItem.proposedCaseNumber ? (
                        <div className="font-mono text-[11px] text-[#0F2A5C]">
                          Ref: {reqItem.proposedCaseNumber}
                        </div>
                      ) : null}
                      <p className="mt-1 text-xs text-slate-600">{reqItem.summary}</p>
                    </td>
                    <td data-label="Forum" className="whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <CourtBadge courtName={reqItem.courtName} />
                        <CategoryBadge category={reqItem.category} />
                      </div>
                    </td>
                    <td data-label="Urgency" className="whitespace-nowrap">
                      <StatusBadge status={reqItem.urgency} />
                    </td>
                    <td data-label="Status" className="whitespace-nowrap">
                      <StatusBadge status={reqItem.status} />
                    </td>
                    <td data-label="Remarks" className="text-xs text-slate-600">
                      {reqItem.adminRemarks || '—'}
                      {reqItem.createdCaseId?._id ? (
                        <div className="mt-1">
                          <button
                            type="button"
                            onClick={() => onOpenCase(reqItem.createdCaseId._id)}
                            className="font-mono text-[11px] font-bold text-[#0F2A5C] hover:underline"
                          >
                            Case: {reqItem.createdCaseId.caseNumber} →
                          </button>
                        </div>
                      ) : null}
                    </td>
                    {isReviewer ? (
                      <td data-label="Action" className="whitespace-nowrap text-right">
                        {reqItem.status === 'Pending' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openReviewModal(reqItem, 'Approved')}
                              className="inline-flex min-h-8 items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openReviewModal(reqItem, 'Rejected')}
                              className="inline-flex min-h-8 items-center gap-1 rounded border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-800 hover:bg-red-100"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Reject</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">Reviewed</span>
                        )}
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Admin Review Modal */}
      <ModalDialog
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={reviewAction === 'Approved' ? 'Approve & Register Case' : 'Reject Case Request'}
        subtitle={reviewTarget?.title}
      >
        <form onSubmit={handleConfirmReview} className="space-y-4">
          {reviewError ? (
            <div role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900">
              {reviewError}
            </div>
          ) : null}

          {reviewAction === 'Approved' ? (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                  Official Case No.
                </label>
                <input
                  type="text"
                  value={caseNumber}
                  onChange={(e) => setCaseNumber(e.target.value)}
                  placeholder="Auto-generated if blank"
                  className="ccms-input"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                  Assign Advocate
                </label>
                <select
                  value={lawyerId}
                  onChange={(e) => setLawyerId(e.target.value)}
                  className="ccms-input"
                >
                  <option value="">-- Assign Later --</option>
                  {lawyers.map((l) => (
                    <option key={l._id} value={l._id}>
                      {l.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
                  Next Hearing Date
                </label>
                <input
                  type="date"
                  value={nextHearingDate}
                  onChange={(e) => setNextHearingDate(e.target.value)}
                  className="ccms-input"
                />
              </div>
            </div>
          ) : null}

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-700">
              Admin Review Remarks
            </label>
            <textarea
              rows={3}
              value={adminRemarks}
              onChange={(e) => setAdminRemarks(e.target.value)}
              placeholder="Provide instructions or reason for decision..."
              className="ccms-input"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-3">
            <button
              type="button"
              onClick={() => setReviewTarget(null)}
              className="min-h-9 rounded border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={reviewing}
              className={`min-h-9 rounded px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-60 ${
                reviewAction === 'Approved' ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-red-700 hover:bg-red-800'
              }`}
            >
              {reviewing
                ? 'Processing…'
                : reviewAction === 'Approved'
                  ? 'Approve & Create Case'
                  : 'Confirm Rejection'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
