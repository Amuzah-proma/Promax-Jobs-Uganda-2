import { useMemo, useState } from 'react';
import {
  Advertisement,
  Category,
  DEFAULT_CATEGORIES,
  EmploymentType,
  Job,
  WorkMode,
} from '../types';
import { JobCard } from '../components/JobCard';
import { AdBanner } from '../components/AdBanner';
import { DistrictSelect } from '../components/DistrictSelect';
import { AppIcon } from '../components/AppIcon';
import { timestampMillis } from '../lib/validators';

interface BrowseJobsPageProps {
  jobs: Job[];
  categories: Category[];
  ads: Advertisement[];
  savedJobIds: Set<string>;
  loading: boolean;
  initialKeyword?: string;
  initialCategory?: string;
  initialLocation?: string;
  onSelectJob: (job: Job) => void;
  onToggleSave: (job: Job) => void;
}

const EMPLOYMENT_TYPES: EmploymentType[] = [
  'Full-time',
  'Part-time',
  'Contract',
  'Temporary',
  'Internship',
];
const WORK_MODES: WorkMode[] = ['On-site', 'Hybrid', 'Remote'];
const SALARY_THRESHOLDS_UGX = [
  { label: 'Any Salary', value: 0 },
  { label: 'UGX 300,000+ / mo', value: 300000 },
  { label: 'UGX 500,000+ / mo', value: 500000 },
  { label: 'UGX 1,000,000+ / mo', value: 1000000 },
  { label: 'UGX 2,000,000+ / mo', value: 2000000 },
  { label: 'UGX 5,000,000+ / mo', value: 5000000 },
];

export function BrowseJobsPage({
  jobs,
  categories,
  ads,
  savedJobIds,
  loading,
  initialKeyword = '',
  initialCategory = '',
  initialLocation = '',
  onSelectJob,
  onToggleSave,
}: BrowseJobsPageProps) {
  const [keyword, setKeyword] = useState(initialKeyword);
  const [category, setCategory] = useState(initialCategory);
  const [location, setLocation] = useState(initialLocation);
  const [employmentType, setEmploymentType] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [minSalaryUgx, setMinSalaryUgx] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'salary'>('featured');
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const activeCategoryNames =
    categories.length > 0
      ? categories.filter((c) => c.isActive).map((c) => c.name)
      : DEFAULT_CATEGORIES.map((c) => c.name);

  const sidebarAd = ads.find((a) => a.placement === 'browse_sidebar');

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return jobs
      .filter((job) => {
        if (category && job.category.toLowerCase() !== category.toLowerCase()) return false;
        if (location && job.location.toLowerCase() !== location.toLowerCase()) return false;
        if (employmentType && job.employmentType !== employmentType) return false;
        if (workMode && job.workMode !== workMode) return false;
        if (minSalaryUgx > 0) {
          // Compare disclosed UGX salaries (skip jobs that don't disclose salary)
          if (!job.showSalary || job.salaryCurrency !== 'UGX') return false;
          const topOffer = Math.max(job.salaryMax || 0, job.salaryMin || 0);
          if (topOffer < minSalaryUgx) return false;
        }
        if (q) {
          const hay = `${job.title} ${job.companyName} ${job.category} ${job.location} ${job.description}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'salary') return (b.salaryMax || 0) - (a.salaryMax || 0);
        if (sortBy === 'newest') return timestampMillis(b.createdAt) - timestampMillis(a.createdAt);
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        return timestampMillis(b.createdAt) - timestampMillis(a.createdAt);
      });
  }, [jobs, keyword, category, location, employmentType, workMode, minSalaryUgx, sortBy]);

  const resetFilters = () => {
    setKeyword('');
    setCategory('');
    setLocation('');
    setEmploymentType('');
    setWorkMode('');
    setMinSalaryUgx(0);
    setSortBy('featured');
  };

  const hasFilters = Boolean(
    keyword || category || location || employmentType || workMode || minSalaryUgx > 0
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0a2240] tracking-tight">
            Browse Jobs in Uganda
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 tabular-nums">
            Showing {filtered.length} approved {filtered.length === 1 ? 'vacancy' : 'vacancies'}
            {hasFilters ? ' matching your filters' : ' across Uganda'}.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2 rounded-md border border-slate-300 bg-white text-sm font-medium text-[#0a2240] cursor-pointer hover:border-[#1565d8]"
          >
            <AppIcon name="filter" className="w-5 h-5" decorative />
            Filters
          </button>

          <div className="inline-flex items-center gap-2">
            <AppIcon name="sort" className="w-6 h-6 hidden sm:block" decorative />
            <label htmlFor="sort-jobs" className="sr-only">
              Sort jobs
            </label>
            <select
              id="sort-jobs"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'featured' | 'newest' | 'salary')}
              className="h-10 px-3 rounded-md border border-slate-300 bg-white text-sm text-slate-800 focus:border-[#1565d8]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="salary">Sort: Highest Salary</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Filter Sidebar */}
        <aside
          className={`lg:col-span-3 space-y-6 ${
            showMobileFilters ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-[#0a2240] inline-flex items-center gap-2">
                <AppIcon name="filter" className="w-5 h-5" decorative />
                Filter Vacancies
              </h2>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1565d8] hover:text-[#0f52b6] cursor-pointer"
                >
                  <AppIcon name="refresh" className="w-4 h-4" decorative />
                  Clear
                </button>
              )}
            </div>

            <div>
              <label htmlFor="browse-keyword" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Keyword
              </label>
              <div className="relative flex items-center">
                <AppIcon name="search" className="w-4 h-4 text-slate-500 absolute left-3 pointer-events-none" />
                <input
                  id="browse-keyword"
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Title, skill, company"
                  className="w-full h-10 pl-9 pr-3 rounded-md bg-white border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="browse-category" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Category
              </label>
              <select
                id="browse-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
              >
                <option value="">All Categories</option>
                {activeCategoryNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="browse-location" className="block text-xs font-semibold text-slate-700 mb-1.5">
                District / Town (All 135 Districts)
              </label>
              <DistrictSelect
                id="browse-location"
                value={location}
                onChange={setLocation}
                includeAllOption
                allOptionLabel="All Uganda"
                className="w-full h-10 px-3 rounded-md bg-white border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
              />
            </div>

            <div>
              <label htmlFor="browse-type" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Employment Type
              </label>
              <select
                id="browse-type"
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
              >
                <option value="">Any Type</option>
                {EMPLOYMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="browse-mode" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Work Mode
              </label>
              <select
                id="browse-mode"
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                className="w-full h-10 px-3 rounded-md bg-white border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
              >
                <option value="">Any Mode</option>
                {WORK_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="browse-salary" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
                <AppIcon name="salary" className="w-4 h-4" decorative />
                Minimum Monthly Salary (UGX)
              </label>
              <select
                id="browse-salary"
                value={minSalaryUgx}
                onChange={(e) => setMinSalaryUgx(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-md bg-white border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
              >
                {SALARY_THRESHOLDS_UGX.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {sidebarAd && <AdBanner ad={sidebarAd} compact />}
        </aside>

        {/* Job Results */}
        <div className="lg:col-span-9 space-y-4">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-44 rounded-xl border border-slate-200 bg-slate-50 animate-pulse" />
              ))}
            </div>
          ) : filtered.length > 0 ? (
            filtered.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                isSaved={savedJobIds.has(job.id)}
                onSelect={onSelectJob}
                onToggleSave={onToggleSave}
              />
            ))
          ) : (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-10 text-center">
              <h2 className="font-display text-lg font-bold text-[#0a2240]">
                No matching vacancies found
              </h2>
              <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                Try broadening your keyword, choosing a different Ugandan district, or clearing active filters.
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-5 px-5 py-2.5 rounded-lg bg-[#0a2240] text-white text-sm font-semibold hover:bg-[#11325c] cursor-pointer"
                >
                  Reset All Filters
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
