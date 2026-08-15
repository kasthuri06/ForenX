import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date, formatStr = 'MMM dd, yyyy') {
  return format(new Date(date), formatStr);
}

export function formatDateTime(date: string | Date) {
  return format(new Date(date), 'MMM dd, yyyy HH:mm');
}

export function formatRelativeTime(date: string | Date) {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function formatConfidence(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

export function getRiskColor(risk: string): string {
  const colors: Record<string, string> = {
    low: 'text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-900/30',
    medium: 'text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900/30',
    high: 'text-orange-600 bg-orange-100 dark:text-orange-400 dark:bg-orange-900/30',
    critical: 'text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-900/30',
  };
  return colors[risk] || 'text-gray-600 bg-gray-100';
}

export function getPriorityColor(priority: string): string {
  const colors: Record<string, string> = {
    low: 'text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-900/20 border-green-200',
    medium: 'text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900/20 border-yellow-200',
    high: 'text-orange-600 bg-orange-100 dark:text-orange-400 dark:bg-orange-900/20 border-orange-200',
    critical: 'text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-900/20 border-red-200',
  };
  return colors[priority] || 'text-gray-600 bg-gray-100';
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    draft:        'text-slate-500  bg-slate-100  dark:text-slate-400  dark:bg-slate-900/20  border-slate-300',
    pending:      'text-amber-600  bg-amber-50   dark:text-amber-400  dark:bg-amber-900/20  border-amber-300',
    under_review: 'text-blue-600   bg-blue-50    dark:text-blue-400   dark:bg-blue-900/20   border-blue-300',
    approved:     'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-900/20 border-emerald-300',
    active:       'text-green-600  bg-green-50   dark:text-green-400  dark:bg-green-900/20  border-green-300',
    rejected:     'text-red-600    bg-red-50     dark:text-red-400    dark:bg-red-900/20    border-red-300',
    closed:       'text-gray-500   bg-gray-100   dark:text-gray-400   dark:bg-gray-900/20   border-gray-300',
    archived:     'text-slate-500  bg-slate-100  dark:text-slate-400  dark:bg-slate-900/20  border-slate-300',
    // Legacy
    open:         'text-blue-600   bg-blue-50    dark:text-blue-400   dark:bg-blue-900/20   border-blue-300',
    pending_review:'text-amber-600 bg-amber-50   dark:text-amber-400  dark:bg-amber-900/20  border-amber-300',
  };
  return colors[status] || 'text-gray-500 bg-gray-100 border-gray-300';
}

export function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    draft:        'Draft',
    pending:      'Pending',
    under_review: 'Under Review',
    approved:     'Approved',
    active:       'Active',
    rejected:     'Rejected',
    closed:       'Closed',
    archived:     'Archived',
    open:         'Open',
    pending_review: 'Pending Review',
  };
  return labels[status] || status;
}

export function getSeverityColor(severity: string): string {
  return getRiskColor(severity);
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + '...';
}

export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

export function getRoleLabel(role: string): string {
  const labels: Record<string, string> = {
    administrator: 'Administrator',
    investigator: 'Investigator',
    forensic_expert: 'Forensic Expert',
    readonly_reviewer: 'Read-only Reviewer',
  };
  return labels[role] || role;
}

export function getEvidenceTypeIcon(type: string): string {
  const icons: Record<string, string> = {
    pdf: '📄',
    image: '🖼️',
    text: '📝',
    csv: '📊',
    cctv: '📹',
    gps_log: '📍',
    call_log: '📞',
    mobile_metadata: '📱',
    location_history: '🗺️',
    other: '📁',
  };
  return icons[type] || '📁';
}
