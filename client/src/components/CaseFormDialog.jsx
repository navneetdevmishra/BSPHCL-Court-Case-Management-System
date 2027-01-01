import { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import ModalDialog from './ModalDialog.jsx';
import { createCase, updateCase, extractApiError } from '../services/api.js';
import { toDateInputValue } from '../utils/formatters.js';

const STATUS_OPTIONS = ['Pending', 'Stayed', 'Disposed'];

function getInitialState(initialCase, courts, categories) {
  const defaultCourt = courts[0]?.name || 'Patna High Court';
  const defaultCategory = categories[0]?.name || 'Billing';

  if (initialCase) {
    return {
      caseNumber: initialCase.caseNumber || '',
      title: initialCase.title || '',
      courtName: initialCase.courtName || defaultCourt,
      category: initialCase.category || defaultCategory,
      department: initialCase.department || 'Commercial Billing & Revenue Wing',
      petitioner: initialCase.petitioner || '',
      respondent: initialCase.respondent || 'BSPHCL',
      filingDate: toDateInputValue(initialCase.filingDate),
      status: initialCase.status || 'Pending',
      nextHearingDate: toDateInputValue(initialCase.nextHearingDate),
      lawyerId: initialCase.lawyerId?._id || initialCase.lawyerId || '',
    };
  }
  return {
    caseNumber: '',
    title: '',
    courtName: defaultCourt,
    category: defaultCategory,
    department: 'Commercial Billing & Revenue Wing',
    petitioner: '',
    respondent: 'BSPHCL',
    filingDate: toDateInputValue(new Date()),
    status: 'Pending',
    nextHearingDate: '',
    lawyerId: '',
  };
}

export default function CaseFormDialog({
  isOpen,
  onClose,
  initialCase = null,
  lawyers = [],
  courts = [],
  categories = [],
  onSaved,
}) {
  const isEditing = Boolean(initialCase?._id);
  const uid = useId();
  const formRef = useRef(null);
  const [form, setForm] = useState(() => getInitialState(initialCase, courts, categories));
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setForm(getInitialState(initialCase, courts, categories));
      setTouched({});
      setServerError('');
    }
  }, [isOpen, initialCase, courts, categories]);

  const courtList =
    courts.length > 0
      ? courts.map((c) => c.name)
      : ['Patna High Court', 'District Court', 'CGRF'];
  const categoryList =
    categories.length > 0
      ? categories.map((c) => c.name)
      : ['Billing', 'Service', 'Land/ROW', 'Tender'];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (serverError) setServerError('');
  };

  const handleBlur = (e) => {
    setTouched((prev) => ({ ...prev, [e.target.name]: true }));
  };

  const isFieldInvalid = (name, value) => {
    if (!touched[name]) return false;
    return !String(value || '').trim();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({
      caseNumber: true,
      title: true,
      petitioner: true,
      filingDate: true,
    });

    if (formRef.current && !formRef.current.checkValidity()) {
      formRef.current.querySelector(':invalid')?.focus();
      return;
    }

    setSubmitting(true);
    setServerError('');

    try {
      const payload = {
        ...form,
        caseNumber: form.caseNumber.trim(),
        title: form.title.trim(),
        petitioner: form.petitioner.trim(),
        respondent: form.respondent.trim() || 'BSPHCL',
        department: form.department.trim() || 'Legal Cell',
        nextHearingDate: form.nextHearingDate || null,
        lawyerId: form.lawyerId || null,
      };

      const saved = isEditing
        ? await updateCase(initialCase._id, payload)
        : await createCase(payload);

      onSaved?.(saved, isEditing);
      onClose?.();
    } catch (err) {
      setServerError(extractApiError(err, 'Unable to save case details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Case — ${initialCase.caseNumber}` : 'Register New Court Case'}
      subtitle="BSPHCL Legal Cell Case Filing & Counsel Assignment"
    >
      <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-4">
        {serverError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded border border-red-300 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor={`${uid}-caseNumber`} className="block text-xs font-bold uppercase tracking-wide text-slate-700">
              Case Number <span aria-hidden="true" className="text-red-700">*</span>
            </label>
            <span id={`${uid}-caseNumber-hint`} className="mb-1 block text-[11px] text-slate-500">
              Format: CWJC/14892/2026 or CGRF/PAT/412/2026
            </span>
            <input
              id={`${uid}-caseNumber`}
              name="caseNumber"
              type="text"
              required
              autoFocus={!isEditing}
              autoCorrect="off"
              autoCapitalize="characters"
              spellCheck={false}
              value={form.caseNumber}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-describedby={
                isFieldInvalid('caseNumber', form.caseNumber)
                  ? `${uid}-caseNumber-hint ${uid}-caseNumber-err`
                  : `${uid}-caseNumber-hint`
              }
              aria-invalid={isFieldInvalid('caseNumber', form.caseNumber) ? 'true' : 'false'}
              className={`ccms-input ${isFieldInvalid('caseNumber', form.caseNumber) ? 'user-invalid-fallback' : ''}`}
              placeholder="CWJC/15420/2026"
            />
            <span id={`${uid}-caseNumber-err`} className="ccms-error-msg">
              <span role="img" aria-label="Error">!</span> Unique case number is required.
            </span>
          </div>

          <div>
            <label htmlFor={`${uid}-filingDate`} className="block text-xs font-bold uppercase tracking-wide text-slate-700">
              Filing Date <span aria-hidden="true" className="text-red-700">*</span>
            </label>
            <span id={`${uid}-filingDate-hint`} className="mb-1 block text-[11px] text-slate-500">
              Institution date
            </span>
            <input
              id={`${uid}-filingDate`}
              name="filingDate"
              type="date"
              required
              value={form.filingDate}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-describedby={`${uid}-filingDate-hint`}
              aria-invalid={isFieldInvalid('filingDate', form.filingDate) ? 'true' : 'false'}
              className={`ccms-input ${isFieldInvalid('filingDate', form.filingDate) ? 'user-invalid-fallback' : ''}`}
            />
            <span className="ccms-error-msg">
              <span role="img" aria-label="Error">!</span> Filing date is required.
            </span>
          </div>
        </div>

        <div>
          <label htmlFor={`${uid}-title`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
            Case Title / Subject Matter <span aria-hidden="true" className="text-red-700">*</span>
          </label>
          <input
            id={`${uid}-title`}
            name="title"
            type="text"
            required
            autoFocus={isEditing}
            value={form.title}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={isFieldInvalid('title', form.title) ? 'true' : 'false'}
            className={`ccms-input ${isFieldInvalid('title', form.title) ? 'user-invalid-fallback' : ''}`}
            placeholder="M/s ABC Industries vs. BSPHCL (HT Tariff Surcharge Dispute)"
          />
          <span className="ccms-error-msg">
            <span role="img" aria-label="Error">!</span> Case title is required.
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label htmlFor={`${uid}-courtName`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Court / Forum
            </label>
            <select
              id={`${uid}-courtName`}
              name="courtName"
              value={form.courtName}
              onChange={handleChange}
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
            <label htmlFor={`${uid}-category`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Category
            </label>
            <select
              id={`${uid}-category`}
              name="category"
              value={form.category}
              onChange={handleChange}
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
            <label htmlFor={`${uid}-status`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Status
            </label>
            <select
              id={`${uid}-status`}
              name="status"
              value={form.status}
              onChange={handleChange}
              className="ccms-input"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label htmlFor={`${uid}-petitioner`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Petitioner <span aria-hidden="true" className="text-red-700">*</span>
            </label>
            <input
              id={`${uid}-petitioner`}
              name="petitioner"
              type="text"
              required
              value={form.petitioner}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={isFieldInvalid('petitioner', form.petitioner) ? 'true' : 'false'}
              className={`ccms-input ${isFieldInvalid('petitioner', form.petitioner) ? 'user-invalid-fallback' : ''}`}
            />
            <span className="ccms-error-msg">
              <span role="img" aria-label="Error">!</span> Petitioner is required.
            </span>
          </div>

          <div>
            <label htmlFor={`${uid}-respondent`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Respondent
            </label>
            <input
              id={`${uid}-respondent`}
              name="respondent"
              type="text"
              value={form.respondent}
              onChange={handleChange}
              className="ccms-input"
              placeholder="BSPHCL"
            />
          </div>

          <div>
            <label htmlFor={`${uid}-department`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Concerned Wing
            </label>
            <input
              id={`${uid}-department`}
              name="department"
              type="text"
              value={form.department}
              onChange={handleChange}
              className="ccms-input"
              placeholder="Commercial Billing & Revenue Wing"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor={`${uid}-nextHearingDate`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Next Hearing Date
            </label>
            <input
              id={`${uid}-nextHearingDate`}
              name="nextHearingDate"
              type="date"
              value={form.nextHearingDate}
              onChange={handleChange}
              className="ccms-input"
            />
          </div>

          <div>
            <label htmlFor={`${uid}-lawyerId`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Assign / Reassign Advocate
            </label>
            <select
              id={`${uid}-lawyerId`}
              name="lawyerId"
              value={form.lawyerId}
              onChange={handleChange}
              className="ccms-input"
            >
              <option value="">-- Unassigned --</option>
              {lawyers.map((lawyer) => (
                <option key={lawyer._id} value={lawyer._id}>
                  {lawyer.fullName} ({lawyer.courtSpecialization})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="min-h-9 rounded border border-slate-300 bg-white px-4 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-9 rounded bg-[#0F2A5C] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#0B1F44] disabled:opacity-60"
          >
            {submitting
              ? 'Saving…'
              : isEditing
                ? 'Save Case Updates'
                : 'Register Case'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
