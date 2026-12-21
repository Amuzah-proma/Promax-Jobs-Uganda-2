import { Bookmark, BookmarkCheck, CheckCircle2, ChevronRight } from 'lucide-react';
import { Job } from '../types';
import { formatDateShort, formatRelativeDate, formatSalary } from '../lib/validators';

interface JobCardProps {
  job: Job;
  isSaved: boolean;
  onSelect: (job: Job) => void;
  onToggleSave: (job: Job) => void;
}

export function JobCard({ job, isSaved, onSelect, onToggleSave }: JobCardProps) {
  return (
    <article
      className="group bg-white border border-slate-200 rounded-xl p-5 hover:border-[#1565d8] transition-colors flex flex-col justify-between gap-4"
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            {(job.isDemo || job.isFeatured) && (
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold mb-1.5">
                {job.isDemo && (
                  <span className="text-amber-700">Demonstration Vacancy</span>
                )}
                {job.isDemo && job.isFeatured && (
                  <span aria-hidden="true" className="text-slate-300">·</span>
                )}
                {job.isFeatured && (
                  <span className="text-[#1565d8]">Featured</span>
                )}
              </div>
            )}
            <button
              type="button"
              onClick={() => onSelect(job)}
              className="text-left block w-full cursor-pointer"
            >
              <h3 className="font-display text-lg font-bold text-[#0a2240] group-hover:text-[#1565d8] transition-colors leading-snug">
                {job.title}
              </h3>
            </button>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-slate-700 font-medium">
              <span>{job.companyName}</span>
              {job.companyVerified && !job.isDemo && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verified
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToggleSave(job)}
            aria-label={isSaved ? 'Remove from saved jobs' : 'Save job'}
            className={`w-10 h-10 rounded-lg inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              isSaved
                ? 'bg-blue-50 text-[#1565d8] hover:bg-blue-100'
                : 'text-slate-400 hover:text-[#0a2240] hover:bg-slate-100'
            }`}
          >
            {isSaved ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
          <span>{job.category}</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>{job.location}</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>{job.workMode}</span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span>{job.employmentType}</span>
        </div>

        <p className="mt-3 text-sm text-slate-600 line-clamp-2 leading-relaxed">
          {job.description}
        </p>
      </div>

      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-600 tabular-nums">
          <span className="font-semibold text-slate-900">
            {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency, job.showSalary)}
          </span>
          <span className="mx-1.5 text-slate-300">·</span>
          <span>Deadline {formatDateShort(job.deadline)}</span>
          <span className="hidden sm:inline mx-1.5 text-slate-300">·</span>
          <span className="hidden sm:inline">{formatRelativeDate(job.createdAt)}</span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(job)}
          className="inline-flex items-center gap-1 text-sm font-semibold text-[#1565d8] hover:text-[#0f52b6] whitespace-nowrap cursor-pointer"
        >
          View Details
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </article>
  );
}
