import { CheckCircle2, Clock, PauseCircle, XCircle, Building2, Scale, Zap } from 'lucide-react';

// Muted enterprise pills: Green = Disposed/Approved/Active, Amber = Pending, Red = Stayed/Urgent/Rejected
const STATUS_CONFIG = {
  Disposed: {
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    Icon: CheckCircle2,
  },
  Approved: {
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    Icon: CheckCircle2,
  },
  Active: {
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    Icon: CheckCircle2,
  },
  Pending: {
    classes: 'bg-amber-50 text-amber-900 border-amber-300',
    Icon: Clock,
  },
  'Pending Review': {
    classes: 'bg-amber-50 text-amber-900 border-amber-300',
    Icon: Clock,
  },
  Normal: {
    classes: 'bg-slate-50 text-slate-700 border-slate-300',
    Icon: Clock,
  },
  Stayed: {
    classes: 'bg-red-50 text-red-800 border-red-300',
    Icon: PauseCircle,
  },
  Urgent: {
    classes: 'bg-red-50 text-red-800 border-red-300',
    Icon: PauseCircle,
  },
  Rejected: {
    classes: 'bg-red-50 text-red-800 border-red-300',
    Icon: XCircle,
  },
  Inactive: {
    classes: 'bg-red-50 text-red-800 border-red-300',
    Icon: XCircle,
  },
};

export function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || {
    classes: 'bg-slate-100 text-slate-800 border-slate-300',
    Icon: Clock,
  };
  const { Icon } = config;
  return (
    <span
      className={`ccms-status-badge inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold ${config.classes}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function RoleBadge({ role, inverted = false }) {
  const map = inverted
    ? {
        'Super Admin': 'border-amber-300/60 bg-amber-400/20 text-amber-100',
        Admin: 'border-sky-300/60 bg-sky-400/20 text-sky-100',
        Lawyer: 'border-emerald-300/60 bg-emerald-400/20 text-emerald-100',
        User: 'border-slate-300/60 bg-white/15 text-slate-100',
      }
    : {
        'Super Admin': 'border-amber-300 bg-amber-50 text-amber-900',
        Admin: 'border-[#0F2A5C]/30 bg-blue-50 text-[#0F2A5C]',
        Lawyer: 'border-emerald-300 bg-emerald-50 text-emerald-900',
        User: 'border-slate-300 bg-slate-100 text-slate-800',
      };

  return (
    <span
      className={`ccms-status-badge inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
        map[role] || 'border-slate-300 bg-slate-100 text-slate-800'
      }`}
    >
      {role}
    </span>
  );
}

export function CourtBadge({ courtName }) {
  const Icon =
    courtName === 'Patna High Court' ? Scale : courtName === 'CGRF' ? Zap : Building2;
  return (
    <span className="ccms-status-badge inline-flex items-center gap-1 rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-[#0F2A5C]">
      <Icon className="h-3 w-3 shrink-0 text-[#0F2A5C]" aria-hidden="true" />
      <span>{courtName}</span>
    </span>
  );
}

export function CategoryBadge({ category }) {
  return (
    <span className="inline-flex items-center rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700">
      {category}
    </span>
  );
}
