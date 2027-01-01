import { useEffect, useId, useState } from 'react';
import { AlertCircle, Upload } from 'lucide-react';
import ModalDialog from './ModalDialog.jsx';
import { addHearing, extractApiError, uploadCaseDocument } from '../services/api.js';
import { toDateInputValue } from '../utils/formatters.js';

export default function HearingUploadDialog({
  isOpen,
  onClose,
  caseItem,
  initialTab = 'hearing',
  onSaved,
}) {
  const uid = useId();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [hearingDate, setHearingDate] = useState(toDateInputValue(new Date()));
  const [courtRoomNo, setCourtRoomNo] = useState('');
  const [remarksSummary, setRemarksSummary] = useState('');
  const [nextDateGiven, setNextDateGiven] = useState('');
  const [status, setStatus] = useState('');

  const [docType, setDocType] = useState('Court Order');
  const [pdfFile, setPdfFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [fileUrl, setFileUrl] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setHearingDate(toDateInputValue(new Date()));
      setCourtRoomNo('');
      setRemarksSummary('');
      setNextDateGiven(toDateInputValue(caseItem?.nextHearingDate));
      setStatus(caseItem?.status || 'Pending');
      setDocType('Court Order');
      setPdfFile(null);
      setFileName('');
      setFileUrl('');
      setError('');
    }
  }, [isOpen, initialTab, caseItem]);

  if (!caseItem) return null;

  const handleSaveHearing = async (e) => {
    e.preventDefault();
    if (!hearingDate || !remarksSummary.trim()) {
      setError('Hearing date and remarks summary are required.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const updated = await addHearing(caseItem._id, {
        hearingDate,
        courtRoomNo: courtRoomNo.trim(),
        remarksSummary: remarksSummary.trim(),
        nextDateGiven: nextDateGiven || null,
        status,
      });
      onSaved?.(updated, `Updated hearing record for ${caseItem.caseNumber}`);
      onClose?.();
    } catch (err) {
      setError(extractApiError(err, 'Unable to update hearing details.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadPdf = async (e) => {
    e.preventDefault();
    if (!pdfFile && (!fileName.trim() || !fileUrl.trim())) {
      setError('Select a court order PDF file to upload (or provide file name and URL).');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const updated = await uploadCaseDocument(caseItem._id, {
        file: pdfFile,
        fileName: fileName.trim(),
        docType,
        fileUrl: fileUrl.trim(),
      });
      onSaved?.(updated, `Uploaded document to ${caseItem.caseNumber}`);
      onClose?.();
    } catch (err) {
      setError(extractApiError(err, 'Failed to upload court order PDF.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title={`${caseItem.caseNumber} — Counsel Filing Action`}
      subtitle={caseItem.title}
    >
      <div className="mb-4 flex border-b border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => {
            setActiveTab('hearing');
            setError('');
          }}
          className={`border-b-2 px-4 py-2 text-xs font-bold uppercase tracking-wide ${
            activeTab === 'hearing'
              ? 'border-[#0F2A5C] text-[#0F2A5C]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Update Hearing &amp; Status
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('pdf');
            setError('');
          }}
          className={`border-b-2 px-4 py-2 text-xs font-bold uppercase tracking-wide ${
            activeTab === 'pdf'
              ? 'border-[#0F2A5C] text-[#0F2A5C]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Upload Court Order PDF
        </button>
      </div>

      {error ? (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded border border-red-300 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {activeTab === 'hearing' ? (
        <form onSubmit={handleSaveHearing} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label htmlFor={`${uid}-hDate`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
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
              <label htmlFor={`${uid}-nextDate`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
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

            <div>
              <label htmlFor={`${uid}-status`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
                Hearing Status
              </label>
              <select
                id={`${uid}-status`}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="ccms-input"
              >
                <option value="Pending">Pending</option>
                <option value="Stayed">Stayed</option>
                <option value="Disposed">Disposed</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor={`${uid}-room`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Court Room / Bench
            </label>
            <input
              id={`${uid}-room`}
              type="text"
              value={courtRoomNo}
              onChange={(e) => setCourtRoomNo(e.target.value)}
              placeholder="e.g., Court Room No. 14"
              className="ccms-input"
            />
          </div>

          <div>
            <label htmlFor={`${uid}-remarks`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Proceeding Remarks Summary *
            </label>
            <textarea
              id={`${uid}-remarks`}
              rows={3}
              required
              value={remarksSummary}
              onChange={(e) => setRemarksSummary(e.target.value)}
              placeholder="Enter Bench direction, filing status, or adjournment reason..."
              className="ccms-input"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-9 rounded border border-slate-300 bg-white px-4 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-9 rounded bg-[#0F2A5C] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#0B1F44] disabled:opacity-60"
            >
              {submitting ? 'Saving…' : 'Save Hearing Update'}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleUploadPdf} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor={`${uid}-docType`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
                Document Category
              </label>
              <select
                id={`${uid}-docType`}
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="ccms-input"
              >
                <option value="Court Order">Court Order</option>
                <option value="Counter Affidavit">Counter Affidavit</option>
                <option value="Petition">Petition</option>
                <option value="Billing Ledger">Billing Ledger</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label htmlFor={`${uid}-docTitle`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
                Display Title (Optional)
              </label>
              <input
                id={`${uid}-docTitle`}
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="Order_Dated_01_Jan.pdf"
                className="ccms-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor={`${uid}-pdfFile`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Select Court Order PDF (.pdf, max 10 MB)
            </label>
            <input
              id={`${uid}-pdfFile`}
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                setPdfFile(file);
                if (file && !fileName) setFileName(file.name);
              }}
              className="block w-full rounded border border-[#CBD5E1] bg-white p-2 text-xs text-slate-700 file:mr-3 file:rounded file:border-0 file:bg-[#0F2A5C] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
            />
          </div>

          <div>
            <label htmlFor={`${uid}-fileUrl`} className="mb-1 block text-xs font-semibold text-slate-600">
              Or External eCourts / Repository PDF URL (if not uploading file)
            </label>
            <input
              id={`${uid}-fileUrl`}
              type="url"
              value={fileUrl}
              onChange={(e) => setFileUrl(e.target.value)}
              placeholder="https://patnahighcourt.gov.in/orders/..."
              className="ccms-input"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-9 rounded border border-slate-300 bg-white px-4 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-9 items-center gap-1.5 rounded bg-[#0F2A5C] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#0B1F44] disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{submitting ? 'Uploading…' : 'Upload Court Order PDF'}</span>
            </button>
          </div>
        </form>
      )}
    </ModalDialog>
  );
}
