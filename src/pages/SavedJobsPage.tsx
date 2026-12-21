import { Bookmark, ChevronRight, Trash2 } from 'lucide-react';
import { AppPage, SavedJob } from '../types';
import { useAuth } from '../context/AuthContext';
import { formatRelativeDate } from '../lib/validators';

interface SavedJobsPageProps {
  savedJobs: SavedJob[];
  onOpenSavedJob: (jobId: string) => void;
  onRemoveSaved: (jobId: string) => void;
  onNavigate: (page: AppPage) => void;
}

export function SavedJobsPage({
  savedJobs,
  onOpenSavedJob,
  onRemoveSaved,
  onNavigate,
}: SavedJobsPageProps) {
  const { user } = useAuth();

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0a2240]">Saved Jobs</h1>
        <p className="mt-2 text-sm text-slate-600">Sign in to access your bookmarked vacancies.</p>
        <button
          type="button"
          onClick={() => onNavigate('auth-seeker')}
          className="mt-5 px-5 py-2.5 rounded-lg bg-[#1565d8] text-white text-sm font-semibold cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0a2240] tracking-tight">
            Saved Jobs
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 tabular-nums">
            {savedJobs.length} bookmarked {savedJobs.length === 1 ? 'vacancy' : 'vacancies'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('browse')}
          className="px-5 py-2.5 rounded-lg bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] whitespace-nowrap cursor-pointer"
        >
          Browse Jobs
        </button>
      </div>

      {savedJobs.length === 0 ? (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-10 text-center">
          <Bookmark className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h2 className="font-display text-lg font-bold text-[#0a2240]">No saved vacancies yet</h2>
          <p className="mt-2 text-sm text-slate-600">
            Tap the bookmark icon on any vacancy to save it for later review.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[#0a2240] text-white text-sm font-semibold cursor-pointer"
          >
            Explore Vacancies
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {savedJobs.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0">
                {item.isDemo && (
                  <p className="text-xs font-semibold text-amber-700 mb-1">Demonstration Vacancy</p>
                )}
                <button
                  type="button"
                  onClick={() => onOpenSavedJob(item.jobId)}
                  className="text-left font-display text-lg font-bold text-[#0a2240] hover:text-[#1565d8] cursor-pointer"
                >
                  {item.jobTitle}
                </button>
                <p className="mt-1 text-sm text-slate-600">
                  {item.companyName} · {item.category} · {item.location} · {item.employmentType}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Saved {formatRelativeDate(item.createdAt)}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onRemoveSaved(item.jobId)}
                  aria-label="Remove saved job"
                  className="p-2.5 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700 hover:border-red-200 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSavedJob(item.jobId)}
                  className="inline-flex items-center gap-1 px-4 py-2.5 rounded-lg bg-[#0a2240] text-white text-sm font-semibold hover:bg-[#11325c] whitespace-nowrap cursor-pointer"
                >
                  View Job
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
