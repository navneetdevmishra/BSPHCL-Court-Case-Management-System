import { useId, useState } from 'react';
import { AlertCircle, Eye, EyeOff, Lock, Scale, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { extractApiError, loginRequest } from '../services/api.js';

const DEMO_ACCOUNTS = [
  {
    role: 'Super Admin',
    email: 'superadmin@bsphcl.co.in',
    password: 'password123',
    label: 'Super Admin',
    subtitle: 'System Governance, Users, Master Data & Audit Logs',
    Icon: ShieldCheck,
  },
  {
    role: 'Admin',
    email: 'admin@bsphcl.co.in',
    password: 'password123',
    label: 'Admin (Legal Cell)',
    subtitle: 'Case CRUD, Lawyer Assignment, Doc Approvals & CSV',
    Icon: Scale,
  },
  {
    role: 'Lawyer',
    email: 'lawyer@bsphcl.co.in',
    password: 'password123',
    label: 'Panel Lawyer',
    subtitle: 'Assigned Cases Only, Hearing Updates & PDF Orders',
    Icon: UserCheck,
  },
  {
    role: 'User',
    email: 'user@bsphcl.co.in',
    password: 'password123',
    label: 'Department User',
    subtitle: 'Read-Only Case Tracker & Submit Case Request',
    Icon: Users,
  },
];

export default function LoginPage({ onAuthenticated }) {
  const uid = useId();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [logoError, setLogoError] = useState(false);

  const performLogin = async (targetEmail, targetPassword) => {
    setLoading(true);
    setError('');
    try {
      const data = await loginRequest(targetEmail.trim(), targetPassword);
      onAuthenticated(data.token, data.user);
    } catch (err) {
      setError(extractApiError(err, 'Authentication failed. Check your credentials.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both email address and password.');
      return;
    }
    await performLogin(email, password);
  };

  const handleDemoLogin = async (account) => {
    setEmail(account.email);
    setPassword(account.password);
    await performLogin(account.email, account.password);
  };

  return (
    <div className="min-h-dvh bg-[#F8FAFC] flex flex-col">
      {/* Official Government Header Strip */}
      <header className="border-b border-[#0B1F44] bg-[#0F2A5C] px-4 py-3 text-white sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {logoError ? (
              <div
                className="flex h-10 w-10 items-center justify-center rounded border border-white/30 bg-white/10"
                aria-hidden="true"
              >
                <Scale className="h-5 w-5 text-white" />
              </div>
            ) : (
              <img
                src="/bsphcl-logo.png"
                alt="BSPHCL Crest"
                width={40}
                height={40}
                onError={() => setLogoError(true)}
                className="h-10 w-10 rounded border border-white bg-white object-contain p-0.5"
              />
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                Bihar State Power Holding Company Limited
              </p>
              <p className="text-sm font-bold tracking-tight text-white sm:text-base">
                Court Case Management System (CCMS)
              </p>
            </div>
          </div>

          <span className="hidden rounded border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-100 sm:inline-block">
            Vidyut Bhawan · Patna
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Primary Sign-In Form */}
          <section className="gov-card lg:col-span-6">
            <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-[#0F2A5C]" aria-hidden="true" />
                <h1 className="text-base font-bold text-[#0F2A5C]">
                  Authorized Portal Sign In
                </h1>
              </div>
              <p className="mt-0.5 text-xs text-slate-600">
                Role-based institutional access for Legal Cell, Panel Advocates, and Wing Officers.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded border border-red-300 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-900"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              ) : null}

              <div>
                <label htmlFor={`${uid}-email`} className="mb-1 block text-xs font-bold uppercase tracking-wide text-slate-700">
                  Official Email ID <span aria-hidden="true" className="text-red-700">*</span>
                </label>
                <input
                  id={`${uid}-email`}
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  spellCheck={false}
                  enterKeyHint="next"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@bsphcl.co.in"
                  className="ccms-input"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label htmlFor={`${uid}-password`} className="block text-xs font-bold uppercase tracking-wide text-slate-700">
                    Password <span aria-hidden="true" className="text-red-700">*</span>
                  </label>
                </div>
                <div className="relative">
                  <input
                    id={`${uid}-password`}
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    enterKeyHint="done"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="ccms-input pr-11"
                  />
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="min-h-10 w-full rounded bg-[#0F2A5C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B1F44] disabled:opacity-60"
              >
                {loading ? 'Verifying Credentials…' : 'Sign In'}
              </button>

              <p className="border-t border-[#E2E8F0] pt-3 text-[11px] text-slate-500">
                Access is strictly audited. Unauthorized attempts or deactivated accounts are logged by Vidyut Bhawan Legal Governance.
              </p>
            </form>
          </section>

          {/* Quick-Fill Demo Role Switcher */}
          <section className="gov-card flex flex-col justify-between lg:col-span-6">
            <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
              <h2 className="text-base font-bold text-[#0F2A5C]">
                Demo RBAC Accounts (Quick Sign-In)
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Select any role below to auto-fill credentials (password: <code>password123</code>) and inspect its dedicated dashboard.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 p-5 sm:grid-cols-2 lg:grid-cols-1">
              {DEMO_ACCOUNTS.map((acct) => {
                const { Icon } = acct;
                return (
                  <button
                    key={acct.role}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin(acct)}
                    className="flex items-start justify-between gap-3 rounded border border-[#E2E8F0] bg-white p-3 text-left transition hover:border-[#0F2A5C] hover:bg-slate-50 disabled:opacity-60"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F2A5C]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#0F2A5C]">{acct.label}</p>
                        <p className="font-mono text-[11px] text-slate-600">{acct.email}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{acct.subtitle}</p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded border border-[#0F2A5C]/30 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#0F2A5C]">
                      Sign In →
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white px-4 py-3 text-center text-xs text-slate-500">
        BSPHCL Legal Directorate · eCourts-Aligned Litigation Monitoring Portal
      </footer>
    </div>
  );
}
