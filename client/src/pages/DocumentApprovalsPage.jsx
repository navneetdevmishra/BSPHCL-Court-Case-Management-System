import { useState } from 'react';
import { Check, ExternalLink, X } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { formatDateTime } from '../utils/formatters.js';
import { extractApiError, reviewCaseDocument } from '../services/api.js';

export default function DocumentApprovalsPage({ documents, loading, onReviewed, onOpenCase }) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [remarksMap, setRemarksMap] = useState({});
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const filtered = documents.filter((d) =>
    statusFilter === 'All' ? true : d.approvalStatus === statusFilter
  );

  const handleReview = async (doc, approvalStatus) => {
    setBusyId(doc.docId);
    setError('');
    try {
      await reviewCaseDocument(doc.caseId, doc.docId, {
        approvalStatus,
        reviewRemarks: remarksMap[doc.docId] || '',
      });
      onReviewed?.(`Document "${doc.fileName}" marked ${approvalStatus}.`);
    } catch (err) {
      setError(extractApiError(err, 'Unable to submit document review.'));
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F2A5C]">Document Verification &amp; Approvals</h1>
          <p className="mt-0.5 text-xs text-slate-600">
            Review court orders, counter affidavits, and PDF filings uploaded by panel counsel before archival.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {['All', 'Pending Review', 'Approved', 'Rejected'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded border px-3 py-1.5 text-xs font-semibold ${
                statusFilter === tab
                  ? 'border-[#0F2A5C] bg-[#0F2A5C] text-white'
                  : 'border-[#CBD5E1] bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900">
          {error}
        </div>
      ) : null}

      <div className="gov-card overflow-hidden">
        {loading ? (
          <div className="p-6 text-center text-xs text-slate-500">Loading uploaded documents…</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No documents match the selected status filter.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="ccms-table">
              <thead>
                <tr>
                  <th scope="col">Case No.</th>
                  <th scope="col">Document</th>
                  <th scope="col">Uploaded By</th>
                  <th scope="col">Status</th>
                  <th scope="col">Review Remarks</th>
                  <th scope="col" className="text-right">Decision</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((doc) => (
                  <tr key={doc.docId}>
                    <td data-label="Case No." className="whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenCase(doc.caseId)}
                        className="font-mono font-bold text-[#0F2A5C] hover:underline"
                      >
                        {doc.caseNumber}
                      </button>
                      <div className="text-[11px] text-slate-500">{doc.courtName}</div>
                    </td>
                    <td data-label="Document">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                        <span>{doc.fileName}</span>
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${doc.fileName}`}
                          className="text-[#0F2A5C] hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {doc.docType} · {formatDateTime(doc.uploadedAt)}
                      </div>
                    </td>
                    <td data-label="Uploaded By" className="text-slate-700">
                      {doc.uploadedByName}
                    </td>
                    <td data-label="Status" className="whitespace-nowrap">
                      <StatusBadge status={doc.approvalStatus} />
                    </td>
                    <td data-label="Review Remarks" className="min-w-44">
                      {doc.approvalStatus === 'Pending Review' ? (
                        <input
                          type="text"
                          value={remarksMap[doc.docId] ?? ''}
                          onChange={(e) =>
                            setRemarksMap((prev) => ({ ...prev, [doc.docId]: e.target.value }))
                          }
                          placeholder="Optional verification note..."
                          className="ccms-input"
                        />
                      ) : (
                        <span className="text-xs text-slate-600">{doc.reviewRemarks || '—'}</span>
                      )}
                    </td>
                    <td data-label="Decision" className="whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === doc.docId}
                          onClick={() => handleReview(doc, 'Approved')}
                          className="inline-flex min-h-8 items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId === doc.docId}
                          onClick={() => handleReview(doc, 'Rejected')}
                          className="inline-flex min-h-8 items-center gap-1 rounded border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-800 hover:bg-red-100 disabled:opacity-50"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reject</span>
                        </button>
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
