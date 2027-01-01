import { useId, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CalendarPlus,
  Check,
  ExternalLink,
  FilePlus2,
  FileText,
  Gavel,
  Mail,
  Pencil,
  Phone,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { CategoryBadge, CourtBadge, StatusBadge } from '../components/StatusBadge.jsx';
import {
  addHearing,
  extractApiError,
  reviewCaseDocument,
  uploadCaseDocument,
} from '../services/api.js';
import { formatDate, toDateInputValue } from '../utils/formatters.js';

export default function CaseDetailPage({
  role,
  caseItem,
  loading,
  onBack,
  onEditCase,
  onDeleteCase,
  onCaseUpdated,
}) {
  const uid = useId();
  const canManageCases = role === 'Admin' || role === 'Super Admin';
  const canUpdateHearingAndDocs = role === 'Admin' || role === 'Super Admin' || role === 'Lawyer';

  // Hearing form state
  const [hearingDate, setHearingDate] = useState(toDateInputValue(new Date()));
  const [courtRoomNo, setCourtRoomNo] = useState('');
  const [remarksSummary, setRemarksSummary] = useState('');
  const [nextDateGiven, setNextDateGiven] = useState('');
  const [statusUpdate, setStatusUpdate] = useState('');
  const [savingHearing, setSavingHearing] = useState(false);
  const [hearingError, setHearingError] = useState('');

  // Document upload form state
  const [showDocForm, setShowDocForm] = useState(false);
  const [pdfFile, setPdfFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [docType, setDocType] = useState('Court Order');
  const [fileUrl, setFileUrl] = useState('');
  const [savingDoc, setSavingDoc] = useState(false);
  const [docError, setDocError] = useState('');

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="gov-card h-28 animate-pulse" />
        <div className="gov-card h-64 animate-pulse" />
      </div>
    );
  }

  if (!caseItem) {
    return (
      <div className="gov-card p-8 text-center">
        <h1 className="text-base font-bold text-slate-900">Case Not Found or Restricted</h1>
        <p className="mt-1 text-xs text-slate-600">
          The selected case record could not be loaded or is outside your RBAC scope.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 inline-flex min-h-9 items-center gap-1.5 rounded bg-[#0F2A5C] px-4 py-1.5 text-xs font-semibold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Cases</span>
        </button>
      </div>
    );
  }

  const hearingsChronological = [...(caseItem.hearings || [])].sort(
    (a, b) => new Date(b.hearingDate).getTime() - new Date(a.hearingDate).getTime()
  );

  const handleAddHearing = async (e) => {
    e.preventDefault();
    if (!hearingDate || !remarksSummary.trim()) {
      setHearingError('Hearing date and remarks summary are required.');
      return;
    }

    setSavingHearing(true);
    setHearingError('');

    try {
      const updated = await addHearing(caseItem._id, {
        hearingDate,
        courtRoomNo: courtRoomNo.trim(),
        remarksSummary: remarksSummary.trim(),
        nextDateGiven: nextDateGiven || null,
        ...(statusUpdate ? { status: statusUpdate } : {}),
      });
      setCourtRoomNo('');
      setRemarksSummary('');
      setNextDateGiven('');
      setStatusUpdate('');
      onCaseUpdated?.(updated, 'Hearing remark logged and next hearing date updated.');
    } catch (err) {
      setHearingError(extractApiError(err, 'Failed to record hearing entry.'));
    } finally {
      setSavingHearing(false);
    }
  };

  const handleAddDocument = async (e) => {
    e.preventDefault();
    if (!pdfFile && (!fileName.trim() || !fileUrl.trim())) {
      setDocError('Select a PDF file or enter both file name and URL.');
      return;
    }

    setSavingDoc(true);
    setDocError('');

    try {
      const updated = await uploadCaseDocument(caseItem._id, {
        file: pdfFile,
        fileName: fileName.trim(),
        docType,
        fileUrl: fileUrl.trim(),
      });
      setPdfFile(null);
      setFileName('');
      setFileUrl('');
      setShowDocForm(false);
      onCaseUpdated?.(updated, 'Document uploaded to case dossier.');
    } catch (err) {
      setDocError(extractApiError(err, 'Failed to upload document.'));
    } finally {
      setSavingDoc(false);
    }
  };

  const handleDocReview = async (docId, approvalStatus) => {
    try {
      const updated = await reviewCaseDocument(caseItem._id, docId, { approvalStatus });
      onCaseUpdated?.(updated, `Document marked ${approvalStatus}.`);
    } catch (err) {
      setDocError(extractApiError(err, 'Unable to review document.'));
    }
  };

  const lawyer = caseItem.lawyerId;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-9 items-center gap-1.5 rounded border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Cases</span>
        </button>

        {canManageCases ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEditCase(caseItem)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded border border-[#0F2A5C] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F2A5C] hover:bg-blue-50"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit / Reassign Counsel</span>
            </button>
            <button
              type="button"
              onClick={() => onDeleteCase(caseItem)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Delete Case</span>
            </button>
          </div>
        ) : null}
      </div>

      {/* Case Header Dossier */}
      <section className="gov-card p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-[#0F2A5C] px-2.5 py-0.5 font-mono text-xs font-bold text-white">
            {caseItem.caseNumber}
          </span>
          <CourtBadge courtName={caseItem.courtName} />
          <CategoryBadge category={caseItem.category} />
          <StatusBadge status={caseItem.status} />
        </div>

        <h1 className="mt-2.5 text-lg font-bold text-slate-900 sm:text-xl">
          {caseItem.title}
        </h1>

        <dl className="mt-4 grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-4 text-xs sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <dt className="font-bold uppercase text-slate-500">Petitioner</dt>
            <dd className="mt-1 font-semibold text-slate-900">{caseItem.petitioner}</dd>
          </div>
          <div>
            <dt className="font-bold uppercase text-slate-500">Respondent</dt>
            <dd className="mt-1 font-semibold text-slate-900">{caseItem.respondent || 'BSPHCL'}</dd>
          </div>
          <div>
            <dt className="font-bold uppercase text-slate-500">Department Wing</dt>
            <dd className="mt-1 font-medium text-slate-800">{caseItem.department || 'Legal Cell'}</dd>
          </div>
          <div>
            <dt className="font-bold uppercase text-slate-500">Filing Date</dt>
            <dd className="mt-1 font-medium text-slate-900">{formatDate(caseItem.filingDate)}</dd>
          </div>
          <div>
            <dt className="font-bold uppercase text-slate-500">Next Hearing Date</dt>
            <dd className="mt-1 font-bold text-[#0F2A5C]">
              {formatDate(caseItem.nextHearingDate, 'Not Scheduled')}
            </dd>
          </div>
        </dl>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Left Column: Advocate & Documents */}
        <div className="space-y-5">
          <section className="gov-card p-4">
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2.5">
              <UserCheck className="h-4 w-4 text-[#0F2A5C]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[#0F2A5C]">Assigned Panel Counsel</h2>
            </div>

            {lawyer || caseItem.lawyerName ? (
              <div className="mt-3 space-y-2 text-xs">
                <p className="text-sm font-bold text-[#0F2A5C]">
                  {lawyer?.fullName || caseItem.lawyerName}
                </p>
                {lawyer?.barRegNo ? (
                  <p className="font-semibold text-slate-600">
                    Bar Reg: {lawyer.barRegNo} · {lawyer.courtSpecialization}
                  </p>
                ) : null}
                {lawyer?.specialty ? <p className="text-slate-600">{lawyer.specialty}</p> : null}
                {lawyer?.phone ? (
                  <p className="flex items-center gap-1.5 text-slate-700">
                    <Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <a href={`tel:${lawyer.phone}`} className="hover:text-[#0F2A5C] hover:underline">
                      {lawyer.phone}
                    </a>
                  </p>
                ) : null}
                {lawyer?.email ? (
                  <p className="flex items-center gap-1.5 text-slate-700">
                    <Mail className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <a href={`mailto:${lawyer.email}`} className="truncate hover:text-[#0F2A5C] hover:underline">
                      {lawyer.email}
                    </a>
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-500">No advocate currently assigned.</p>
            )}
          </section>

          <section className="gov-card p-4">
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2.5">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#0F2A5C]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[#0F2A5C]">
                  Case Documents ({caseItem.documents?.length || 0})
                </h2>
              </div>

              {canUpdateHearingAndDocs ? (
                <button
                  type="button"
                  onClick={() => setShowDocForm((v) => !v)}
                  className="inline-flex min-h-8 items-center gap-1 rounded border border-[#CBD5E1] bg-slate-50 px-2.5 py-1 text-xs font-semibold text-[#0F2A5C] hover:bg-slate-100"
                >
                  <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{showDocForm ? 'Cancel' : 'Upload PDF'}</span>
                </button>
              ) : null}
            </div>

            {showDocForm && canUpdateHearingAndDocs ? (
              <form onSubmit={handleAddDocument} className="mt-3 space-y-2.5 rounded border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                {docError ? (
                  <p role="alert" className="text-xs font-semibold text-red-700">
                    {docError}
                  </p>
                ) : null}
                <div>
                  <label htmlFor={`${uid}-docType`} className="mb-1 block text-[11px] font-bold uppercase text-slate-700">
                    Document Type
                  </label>
                  <select
                    id={`${uid}-docType`}
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="ccms-input"
                  >
                    <option value="Court Order">Court Order</option>
                    <option value="Petition">Petition</option>
                    <option value="Counter Affidavit">Counter Affidavit</option>
                    <option value="Billing Ledger">Billing Ledger</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label htmlFor={`${uid}-pdf`} className="mb-1 block text-[11px] font-bold uppercase text-slate-700">
                    Upload PDF File
                  </label>
                  <input
                    id={`${uid}-pdf`}
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setPdfFile(f);
                      if (f && !fileName) setFileName(f.name);
                    }}
                    className="block w-full rounded border border-[#CBD5E1] bg-white p-1.5 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor={`${uid}-docName`} className="mb-1 block text-[11px] font-bold uppercase text-slate-700">
                    Document Title
                  </label>
                  <input
                    id={`${uid}-docName`}
                    type="text"
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    placeholder="Order_Dated_01_Jan.pdf"
                    className="ccms-input"
                  />
                </div>
                <div>
                  <label htmlFor={`${uid}-docUrl`} className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Or External URL (if not uploading PDF)
                  </label>
                  <input
                    id={`${uid}-docUrl`}
                    type="url"
                    value={fileUrl}
                    onChange={(e) => setFileUrl(e.target.value)}
                    placeholder="https://..."
                    className="ccms-input"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingDoc}
                  className="min-h-9 w-full rounded bg-[#0F2A5C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B1F44] disabled:opacity-60"
                >
                  {savingDoc ? 'Uploading…' : 'Submit Document'}
                </button>
              </form>
            ) : null}

            {!caseItem.documents || caseItem.documents.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No documents attached yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {caseItem.documents.map((doc) => (
                  <li
                    key={doc._id || doc.fileName}
                    className="rounded border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">{doc.fileName}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {doc.docType} · {formatDate(doc.uploadedAt)}
                        </p>
                      </div>
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${doc.fileName}`}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#CBD5E1] bg-white text-[#0F2A5C] hover:bg-slate-100"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge status={doc.approvalStatus || 'Pending Review'} />
                      {canManageCases && (doc.approvalStatus || 'Pending Review') === 'Pending Review' ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDocReview(doc._id, 'Approved')}
                            className="inline-flex items-center gap-0.5 rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800"
                          >
                            <Check className="h-3 w-3" aria-hidden="true" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDocReview(doc._id, 'Rejected')}
                            className="inline-flex items-center gap-0.5 rounded border border-red-300 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-800"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                            <span>Reject</span>
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right Column: Hearing Form (Admin/Lawyer only) & Hearing Timeline */}
        <div className="space-y-5 lg:col-span-2">
          {canUpdateHearingAndDocs ? (
            <section className="gov-card p-4">
              <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2.5">
                <CalendarPlus className="h-4 w-4 text-[#0F2A5C]" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-bold text-[#0F2A5C]">
                    Log Hearing Remark &amp; Update Next Date
                  </h2>
                </div>
              </div>

              <form onSubmit={handleAddHearing} className="mt-3.5 space-y-3">
                {hearingError ? (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded border border-red-300 bg-red-50 p-2.5 text-xs font-semibold text-red-900"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                    <span>{hearingError}</span>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor={`${uid}-hDate`} className="mb-1 block text-[11px] font-bold uppercase text-slate-700">
                      Hearing Date *
                    </label>
                    <input
                      id={`${uid}-hDate`}
                      type="date"
                      required
                      value={hearingDate}
                      onChange={(e) => setHearingDate(e.target.value)}
                      className="ccms-input"
                    />
                  </div>

                  <div>
                    <label htmlFor={`${uid}-courtRoom`} className="mb-1 block text-[11px] font-bold uppercase text-slate-700">
                      Court Room / Bench
                    </label>
                    <input
                      id={`${uid}-courtRoom`}
                      type="text"
                      value={courtRoomNo}
                      onChange={(e) => setCourtRoomNo(e.target.value)}
                      placeholder="Court Room No. 14"
                      className="ccms-input"
                    />
                  </div>

                  <div>
                    <label htmlFor={`${uid}-nextDate`} className="mb-1 block text-[11px] font-bold uppercase text-slate-700">
                      Next Hearing Date
                    </label>
                    <input
                      id={`${uid}-nextDate`}
                      type="date"
                      value={nextDateGiven}
                      onChange={(e) => setNextDateGiven(e.target.value)}
                      className="ccms-input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label htmlFor={`${uid}-remarks`} className="mb-1 block text-[11px] font-bold uppercase text-slate-700">
                      Proceedings / Remarks Summary *
                    </label>
                    <textarea
                      id={`${uid}-remarks`}
                      rows={3}
                      required
                      value={remarksSummary}
                      onChange={(e) => setRemarksSummary(e.target.value)}
                      placeholder="Summarize proceedings, interim orders, or adjournment direction..."
                      className="ccms-input"
                    />
                  </div>

                  <div>
                    <label htmlFor={`${uid}-statusOpt`} className="mb-1 block text-[11px] font-bold uppercase text-slate-700">
                      Hearing Status
                    </label>
                    <select
                      id={`${uid}-statusOpt`}
                      value={statusUpdate}
                      onChange={(e) => setStatusUpdate(e.target.value)}
                      className="ccms-input"
                    >
                      <option value="">Keep ({caseItem.status})</option>
                      <option value="Pending">Pending</option>
                      <option value="Stayed">Stayed</option>
                      <option value="Disposed">Disposed</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingHearing}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded bg-[#0F2A5C] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0B1F44] disabled:opacity-60"
                  >
                    <Gavel className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{savingHearing ? 'Saving…' : 'Save Hearing Update'}</span>
                  </button>
                </div>
              </form>
            </section>
          ) : null}

          <section className="gov-card p-4">
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-2.5">
              <Calendar className="h-4 w-4 text-[#0F2A5C]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[#0F2A5C]">
                Hearing History Timeline ({hearingsChronological.length})
              </h2>
            </div>

            {hearingsChronological.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">No hearing proceedings recorded yet.</p>
            ) : (
              <ol className="relative mt-4 space-y-3 border-l-2 border-slate-300 pl-5">
                {hearingsChronological.map((h, idx) => (
                  <li key={h._id || `${h.hearingDate}-${idx}`} className="relative">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-[#0F2A5C] bg-white"
                    />
                    <div className="rounded border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0F2A5C]">
                          {formatDate(h.hearingDate)}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          {h.courtRoomNo ? (
                            <span className="rounded border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-700">
                              {h.courtRoomNo}
                            </span>
                          ) : null}
                          {h.nextDateGiven ? (
                            <span className="rounded border border-[#0F2A5C]/30 bg-blue-50 px-2 py-0.5 font-semibold text-[#0F2A5C]">
                              Next Date: {formatDate(h.nextDateGiven)}
                            </span>
                          ) : null}
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                        {h.remarksSummary}
                      </p>
                      {h.updatedByName ? (
                        <p className="mt-1 text-[11px] text-slate-500">
                          Updated by {h.updatedByName}
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
