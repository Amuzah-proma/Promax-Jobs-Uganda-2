import { CheckCircle2, Clock, Eye, ShieldAlert, Star, XCircle } from 'lucide-react';
import { ApplicationStatus, EmployerVerificationStatus, JobStatus, ReportStatus } from '../types';

type AnyStatus = ApplicationStatus | EmployerVerificationStatus | JobStatus | ReportStatus;

const STATUS_META: Record<
  AnyStatus,
  { label: string; colorClass: string; Icon: typeof CheckCircle2 }
> = {
  draft: { label: 'Draft', colorClass: 'text-slate-700', Icon: Clock },
  approved: { label: 'Approved', colorClass: 'text-emerald-700', Icon: CheckCircle2 },
  verified: { label: 'Verified', colorClass: 'text-emerald-700', Icon: CheckCircle2 },
  pending: { label: 'Pending Verification', colorClass: 'text-amber-700', Icon: Clock },
  rejected: { label: 'Rejected', colorClass: 'text-red-700', Icon: XCircle },
  closed: { label: 'Closed', colorClass: 'text-slate-700', Icon: XCircle },
  removed: { label: 'Removed', colorClass: 'text-red-700', Icon: ShieldAlert },
  suspended: { label: 'Suspended', colorClass: 'text-red-700', Icon: ShieldAlert },
  submitted: { label: 'Submitted', colorClass: 'text-blue-700', Icon: Clock },
  under_review: { label: 'Under Review', colorClass: 'text-amber-700', Icon: Eye },
  shortlisted: { label: 'Shortlisted', colorClass: 'text-emerald-700', Icon: Star },
  interview: { label: 'Interview', colorClass: 'text-[#1565d8]', Icon: CheckCircle2 },
  hired: { label: 'Hired', colorClass: 'text-emerald-800', Icon: CheckCircle2 },
  withdrawn: { label: 'Withdrawn', colorClass: 'text-slate-600', Icon: XCircle },
  open: { label: 'Open', colorClass: 'text-red-700', Icon: ShieldAlert },
  investigating: { label: 'Investigating', colorClass: 'text-amber-700', Icon: Eye },
  resolved: { label: 'Resolved', colorClass: 'text-emerald-700', Icon: CheckCircle2 },
  dismissed: { label: 'Dismissed', colorClass: 'text-slate-600', Icon: XCircle },
} as Record<AnyStatus, { label: string; colorClass: string; Icon: typeof CheckCircle2 }>;

export function StatusText({ status, className = '' }: { status: AnyStatus; className?: string }) {
  const meta = STATUS_META[status] || {
    label: status.replace(/_/g, ' '),
    colorClass: 'text-slate-700',
    Icon: Clock,
  };
  const { Icon } = meta;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${meta.colorClass} ${className}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      {meta.label}
    </span>
  );
}
