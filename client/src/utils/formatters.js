export const collator = new Intl.Collator('en-IN', {
  numeric: true,
  sensitivity: 'base',
});

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDate(value, emptyFallback = '—') {
  if (!value) return emptyFallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return emptyFallback;
  return dateFormatter.format(date);
}

export function formatDateTime(value, emptyFallback = '—') {
  if (!value) return emptyFallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return emptyFallback;
  return dateTimeFormatter.format(date);
}

export function toDateInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysUntil(value) {
  if (!value) return null;
  const target = new Date(value);
  if (Number.isNaN(target.getTime())) return null;

  const now = new Date();
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetLocal = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.round((targetLocal.getTime() - todayLocal.getTime()) / (1000 * 60 * 60 * 24));
}

export function getUrgencyBadgeText(days) {
  if (days === null || days === undefined) return 'No Date';
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days}d`;
}

function escapeCsvCell(raw) {
  let value = raw === null || raw === undefined ? '' : String(raw);
  if (/^[=+\-@\t\r]/.test(value)) {
    value = `'${value}`;
  }
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportCasesToCsv(cases, filePrefix = 'bsphcl-cases-report') {
  const headers = [
    'Case Number',
    'Case Title',
    'Court / Forum',
    'Category',
    'Department',
    'Petitioner',
    'Respondent',
    'Filing Date',
    'Status',
    'Next Hearing Date',
    'Assigned Advocate',
    'Advocate Bar Reg No',
    'Hearings Count',
    'Documents Count',
  ];

  const rows = cases.map((c) => [
    c.caseNumber,
    c.title,
    c.courtName,
    c.category,
    c.department || 'Legal Cell',
    c.petitioner,
    c.respondent || 'BSPHCL',
    toDateInputValue(c.filingDate),
    c.status,
    toDateInputValue(c.nextHearingDate),
    c.lawyerName || c.lawyerId?.fullName || '',
    c.lawyerId?.barRegNo || '',
    Array.isArray(c.hearings) ? c.hearings.length : 0,
    Array.isArray(c.documents) ? c.documents.length : 0,
  ]);

  const csvLines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF' + csvLines], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = toDateInputValue(new Date()) || 'export';
  link.href = url;
  link.download = `${filePrefix}-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
