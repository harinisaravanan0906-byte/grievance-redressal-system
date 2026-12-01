export const STATUSES = ['submitted', 'in_review', 'in_progress', 'resolved', 'rejected'] as const;
export type Status = (typeof STATUSES)[number];

interface StatusMeta {
  label: string;
  chip: string;
  dot: string;
  bar: string;
  description: string;
}

export const STATUS_META: Record<Status, StatusMeta> = {
  submitted: {
    label: 'Submitted',
    chip: 'bg-slate-100 text-slate-700 border border-slate-200',
    dot: 'bg-slate-400',
    bar: 'bg-slate-400',
    description: 'Received and waiting for review',
  },
  in_review: {
    label: 'In Review',
    chip: 'bg-amber-50 text-amber-800 border border-amber-200',
    dot: 'bg-amber-500',
    bar: 'bg-amber-500',
    description: 'A redressal officer is examining the complaint',
  },
  in_progress: {
    label: 'In Progress',
    chip: 'bg-blue-50 text-blue-800 border border-blue-200',
    dot: 'bg-blue-500',
    bar: 'bg-blue-500',
    description: 'Action is underway to address the grievance',
  },
  resolved: {
    label: 'Resolved',
    chip: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    dot: 'bg-emerald-500',
    bar: 'bg-emerald-500',
    description: 'The grievance has been addressed',
  },
  rejected: {
    label: 'Rejected',
    chip: 'bg-rose-50 text-rose-800 border border-rose-200',
    dot: 'bg-rose-500',
    bar: 'bg-rose-500',
    description: 'The grievance was not accepted after review',
  },
};

export function statusMeta(status: string): StatusMeta {
  return STATUS_META[status as Status] ?? STATUS_META.submitted;
}

export const CATEGORIES = [
  'Infrastructure',
  'Water Supply',
  'Sanitation',
  'Electricity',
  'Roads & Transport',
  'Staff Conduct',
  'Billing & Payments',
  'Other',
] as const;

export const PRIORITIES = ['low', 'medium', 'high'] as const;

export const PRIORITY_META: Record<string, { label: string; chip: string }> = {
  low: { label: 'Low', chip: 'bg-slate-100 text-slate-700 border border-slate-200' },
  medium: { label: 'Medium', chip: 'bg-amber-50 text-amber-800 border border-amber-200' },
  high: { label: 'High', chip: 'bg-rose-50 text-rose-800 border border-rose-200' },
};

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  const months = Math.floor(days / 30);
  return `${months} mo ago`;
}
