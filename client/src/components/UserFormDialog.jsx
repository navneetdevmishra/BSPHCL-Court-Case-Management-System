import { useEffect, useId, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import ModalDialog from './ModalDialog.jsx';
import { createAdminUser, updateAdminUser, extractApiError } from '../services/api.js';

const ROLES = ['Super Admin', 'Admin', 'Lawyer', 'User'];

function getInitialUser(initialUser) {
  if (initialUser) {
    return {
      fullName: initialUser.fullName || '',
      email: initialUser.email || '',
      role: initialUser.role || 'User',
      department: initialUser.department || '',
      password: '',
      lawyerId: initialUser.lawyerId?._id || initialUser.lawyerId || '',
      barRegNo: '',
      phone: '',
      specialty: '',
      courtSpecialization: 'Patna High Court',
    };
  }
  return {
    fullName: '',
    email: '',
    role: 'User',
    department: 'Commercial Billing & Revenue Wing',
    password: 'password123',
    lawyerId: '',
    barRegNo: '',
    phone: '',
    specialty: '',
    courtSpecialization: 'Patna High Court',
  };
}

export default function UserFormDialog({
  isOpen,
  onClose,
  initialUser = null,
  lawyers = [],
  onSaved,
}) {
  const isEditing = Boolean(initialUser?._id);
  const uid = useId();
  const [form, setForm] = useState(() => getInitialUser(initialUser));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setForm(getInitialUser(initialUser));
      setError('');
    }
  }, [isOpen, initialUser]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim() || !form.department.trim()) {
      setError('Full Name, Email, and Department are required.');
      return;
    }
    if (!isEditing && (!form.password || form.password.length < 6)) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const payload = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        role: form.role,
        department: form.department.trim(),
        ...(form.password.trim() ? { password: form.password.trim() } : {}),
        ...(form.role === 'Lawyer'
          ? {
              lawyerId: form.lawyerId || null,
              barRegNo: form.barRegNo.trim(),
              phone: form.phone.trim(),
              specialty: form.specialty.trim(),
              courtSpecialization: form.courtSpecialization.trim(),
            }
          : {}),
      };

      const saved = isEditing
        ? await updateAdminUser(initialUser._id, payload)
        : await createAdminUser(payload);

      onSaved?.(saved, isEditing);
      onClose?.();
    } catch (err) {
      setError(extractApiError(err, 'Failed to save user account.'));
    } finally {
      setSubmitting(false);
    }
  };

  const creatingNewLawyerProfile = form.role === 'Lawyer' && !form.lawyerId;

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Edit User — ${initialUser.fullName}` : 'Create RBAC User Account'}
      subtitle="Super Admin Identity & Access Provisioning"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded border border-red-300 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <span>{error}</span>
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
              value={form.fullName}
              onChange={handleChange}
              className="ccms-input"
            />
          </div>

          <div>
            <label htmlFor={`${uid}-email`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Official Email <span aria-hidden="true" className="text-red-700">*</span>
            </label>
            <input
              id={`${uid}-email`}
              name="email"
              type="email"
              required
              spellCheck={false}
              value={form.email}
              onChange={handleChange}
              className="ccms-input"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label htmlFor={`${uid}-role`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              RBAC Role <span aria-hidden="true" className="text-red-700">*</span>
            </label>
            <select
              id={`${uid}-role`}
              name="role"
              value={form.role}
              onChange={handleChange}
              className="ccms-input"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor={`${uid}-department`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
              Department / Wing <span aria-hidden="true" className="text-red-700">*</span>
            </label>
            <input
              id={`${uid}-department`}
              name="department"
              type="text"
              required
              value={form.department}
              onChange={handleChange}
              className="ccms-input"
            />
          </div>
        </div>

        <div>
          <label htmlFor={`${uid}-password`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
            {isEditing ? 'Reset Password (Leave blank to keep current)' : 'Initial Password'}
          </label>
          <input
            id={`${uid}-password`}
            name="password"
            type="password"
            autoComplete="new-password"
            required={!isEditing}
            minLength={isEditing ? undefined : 6}
            value={form.password}
            onChange={handleChange}
            placeholder={isEditing ? 'Leave blank to keep unchanged' : 'Minimum 6 characters'}
            className="ccms-input"
          />
        </div>

        {form.role === 'Lawyer' ? (
          <fieldset className="space-y-3 rounded border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
            <legend className="px-1 text-xs font-bold uppercase tracking-wide text-[#0F2A5C]">
              Panel Advocate Profile Mapping
            </legend>
            <div>
              <label htmlFor={`${uid}-lawyerId`} className="mb-1 block text-xs font-semibold text-slate-700">
                Link Existing Advocate (or leave unselected to create new profile below)
              </label>
              <select
                id={`${uid}-lawyerId`}
                name="lawyerId"
                value={form.lawyerId}
                onChange={handleChange}
                className="ccms-input"
              >
                <option value="">-- Create New Advocate Profile --</option>
                {lawyers.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.fullName} ({l.barRegNo})
                  </option>
                ))}
              </select>
            </div>

            {creatingNewLawyerProfile && !isEditing ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor={`${uid}-barRegNo`} className="mb-1 block text-xs font-semibold text-slate-700">
                    Bar Registration No. *
                  </label>
                  <input
                    id={`${uid}-barRegNo`}
                    name="barRegNo"
                    type="text"
                    required
                    value={form.barRegNo}
                    onChange={handleChange}
                    placeholder="BR/5512/2020"
                    className="ccms-input"
                  />
                </div>
                <div>
                  <label htmlFor={`${uid}-phone`} className="mb-1 block text-xs font-semibold text-slate-700">
                    Phone *
                  </label>
                  <input
                    id={`${uid}-phone`}
                    name="phone"
                    type="tel"
                    required
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+91 98350 11223"
                    className="ccms-input"
                  />
                </div>
                <div>
                  <label htmlFor={`${uid}-courtSpec`} className="mb-1 block text-xs font-semibold text-slate-700">
                    Court Specialization *
                  </label>
                  <input
                    id={`${uid}-courtSpec`}
                    name="courtSpecialization"
                    type="text"
                    required
                    value={form.courtSpecialization}
                    onChange={handleChange}
                    className="ccms-input"
                  />
                </div>
                <div>
                  <label htmlFor={`${uid}-specialty`} className="mb-1 block text-xs font-semibold text-slate-700">
                    Practice Specialty *
                  </label>
                  <input
                    id={`${uid}-specialty`}
                    name="specialty"
                    type="text"
                    required
                    value={form.specialty}
                    onChange={handleChange}
                    placeholder="Electricity Tariff & Writ Matters"
                    className="ccms-input"
                  />
                </div>
              </div>
            ) : null}
          </fieldset>
        ) : null}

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
            {submitting ? 'Saving…' : isEditing ? 'Save User' : 'Create User Account'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
