import { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import ModalDialog from './ModalDialog.jsx';
import { createLawyer, updateLawyer, extractApiError } from '../services/api.js';

function getInitialLawyer(initialLawyer) {
  if (initialLawyer) {
    return {
      fullName: initialLawyer.fullName || '',
      phone: initialLawyer.phone || '',
      email: initialLawyer.email || '',
      barRegNo: initialLawyer.barRegNo || '',
      specialty: initialLawyer.specialty || '',
      courtSpecialization: initialLawyer.courtSpecialization || 'Patna High Court',
    };
  }
  return {
    fullName: '',
    phone: '',
    email: '',
    barRegNo: '',
    specialty: '',
    courtSpecialization: 'Patna High Court',
  };
}

export default function LawyerFormDialog({ isOpen, onClose, initialLawyer = null, onSaved }) {
  const isEditing = Boolean(initialLawyer?._id);
  const uid = useId();
  const formRef = useRef(null);
  const [form, setForm] = useState(() => getInitialLawyer(initialLawyer));
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setForm(getInitialLawyer(initialLawyer));
      setTouched({});
      setServerError('');
    }
  }, [isOpen, initialLawyer]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (serverError) setServerError('');
  };

  const handleBlur = (e) => {
    setTouched((prev) => ({ ...prev, [e.target.name]: true }));
  };

  const isFieldInvalid = (name, type = 'text') => {
    if (!touched[name]) return false;
    const val = String(form[name] || '').trim();
    if (!val) return true;
    if (type === 'email') return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
    return false;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({
      fullName: true,
      phone: true,
      email: true,
      barRegNo: true,
      specialty: true,
      courtSpecialization: true,
    });

    if (formRef.current && !formRef.current.checkValidity()) {
      formRef.current.querySelector(':invalid')?.focus();
      return;
    }

    setSubmitting(true);
    setServerError('');

    try {
      const payload = {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        barRegNo: form.barRegNo.trim(),
        specialty: form.specialty.trim(),
        courtSpecialization: form.courtSpecialization.trim(),
      };
      const saved = isEditing
        ? await updateLawyer(initialLawyer._id, payload)
        : await createLawyer(payload);

      onSaved?.(saved, isEditing);
      onClose?.();
    } catch (err) {
      setServerError(extractApiError(err, 'Unable to save advocate profile.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit Advocate — ${initialLawyer.fullName}` : 'Add Panel Advocate'}
      subtitle="BSPHCL Empaneled Standing Counsel Registry"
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
            <label htmlFor={`${uid}-fullName`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Full Name <span aria-hidden="true" className="text-red-700">*</span>
            </label>
            <input
              id={`${uid}-fullName`}
              name="fullName"
              type="text"
              required
              autoFocus
              autoComplete="name"
              value={form.fullName}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={isFieldInvalid('fullName') ? 'true' : 'false'}
              className={`ccms-input ${isFieldInvalid('fullName') ? 'user-invalid-fallback' : ''}`}
            />
            <span className="ccms-error-msg">Full name is required.</span>
          </div>

          <div>
            <label htmlFor={`${uid}-barRegNo`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Bar Registration No. <span aria-hidden="true" className="text-red-700">*</span>
            </label>
            <input
              id={`${uid}-barRegNo`}
              name="barRegNo"
              type="text"
              required
              autoCorrect="off"
              spellCheck={false}
              value={form.barRegNo}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={isFieldInvalid('barRegNo') ? 'true' : 'false'}
              className={`ccms-input ${isFieldInvalid('barRegNo') ? 'user-invalid-fallback' : ''}`}
              placeholder="BR/3104/2012"
            />
            <span className="ccms-error-msg">Bar Reg No is required.</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor={`${uid}-phone`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Phone <span aria-hidden="true" className="text-red-700">*</span>
            </label>
            <input
              id={`${uid}-phone`}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              value={form.phone}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={isFieldInvalid('phone') ? 'true' : 'false'}
              className={`ccms-input ${isFieldInvalid('phone') ? 'user-invalid-fallback' : ''}`}
            />
            <span className="ccms-error-msg">Phone is required.</span>
          </div>

          <div>
            <label htmlFor={`${uid}-email`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Email <span aria-hidden="true" className="text-red-700">*</span>
            </label>
            <input
              id={`${uid}-email`}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              spellCheck={false}
              required
              value={form.email}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={isFieldInvalid('email', 'email') ? 'true' : 'false'}
              className={`ccms-input ${isFieldInvalid('email', 'email') ? 'user-invalid-fallback' : ''}`}
            />
            <span className="ccms-error-msg">Valid email is required.</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor={`${uid}-courtSpecialization`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Court Specialization <span aria-hidden="true" className="text-red-700">*</span>
            </label>
            <input
              id={`${uid}-courtSpecialization`}
              name="courtSpecialization"
              type="text"
              required
              value={form.courtSpecialization}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={isFieldInvalid('courtSpecialization') ? 'true' : 'false'}
              className={`ccms-input ${isFieldInvalid('courtSpecialization') ? 'user-invalid-fallback' : ''}`}
            />
            <span className="ccms-error-msg">Court specialization is required.</span>
          </div>

          <div>
            <label htmlFor={`${uid}-specialty`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Practice Specialty <span aria-hidden="true" className="text-red-700">*</span>
            </label>
            <input
              id={`${uid}-specialty`}
              name="specialty"
              type="text"
              required
              value={form.specialty}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={isFieldInvalid('specialty') ? 'true' : 'false'}
              className={`ccms-input ${isFieldInvalid('specialty') ? 'user-invalid-fallback' : ''}`}
            />
            <span className="ccms-error-msg">Practice specialty is required.</span>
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
            {submitting ? 'Saving…' : isEditing ? 'Save Advocate' : 'Add Advocate'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
