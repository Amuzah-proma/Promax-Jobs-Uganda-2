import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Mail,
  MapPin,
  Megaphone,
  MessageCircle,
  Phone,
  Search,
} from 'lucide-react';
import {
  Advertisement,
  AppPage,
  Category,
  DEFAULT_CATEGORIES,
  DEFAULT_PLATFORM_SETTINGS,
  GENERATED_IMAGES,
  Job,
  PlatformSettings,
} from '../types';
import { JobCard } from '../components/JobCard';
import { AdBanner } from '../components/AdBanner';
import { DistrictSelect } from '../components/DistrictSelect';
import { AppIcon, AppIconName } from '../components/AppIcon';
import { useAuth } from '../context/AuthContext';
import { getSafeMailtoHref, getSafeWhatsAppHref, timestampMillis } from '../lib/validators';

interface HomePageProps {
  jobs: Job[];
  categories: Category[];
  ads: Advertisement[];
  settings?: PlatformSettings;
  savedJobIds: Set<string>;
  loading: boolean;
  onSearch: (filters: { keyword: string; category: string; location: string }) => void;
  onSelectJob: (job: Job) => void;
  onToggleSave: (job: Job) => void;
  onNavigate: (page: AppPage) => void;
}

const KEY_DISTRICTS = [
  'Kampala',
  'Wakiso',
  'Mukono',
  'Jinja',
  'Entebbe',
  'Mbarara',
  'Gulu',
  'Mbale',
];

export function HomePage({
  jobs,
  categories,
  ads,
  settings = DEFAULT_PLATFORM_SETTINGS,
  savedJobIds,
  loading,
  onSearch,
  onSelectJob,
  onToggleSave,
  onNavigate,
}: HomePageProps) {
  const { user, account, seekerProfile, isAdmin } = useAuth();
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState('');
  const [heroImgError, setHeroImgError] = useState(false);

  const verifiedEmployers = useMemo(() => {
    const map = new Map<string, { name: string; location: string; count: number }>();
    for (const job of jobs) {
      if (!job.companyVerified || job.isDemo) continue;
      const key = job.companyName.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { name: job.companyName, location: job.location, count: 1 });
      }
    }
    return Array.from(map.values()).slice(0, 6);
  }, [jobs]);

  const recommendedJobs = useMemo(() => {
    if (jobs.length === 0) return [];
    const prefLoc = (seekerProfile?.location || account?.location || '').toLowerCase();
    const skillTokens = (seekerProfile?.skills || []).map((s) => s.toLowerCase());
    return [...jobs]
      .sort((a, b) => {
        const score = (j: Job) => {
          let s = 0;
          if (prefLoc && j.location.toLowerCase() === prefLoc) s += 3;
          const hay = `${j.title} ${j.description} ${j.requirements}`.toLowerCase();
          for (const sk of skillTokens) {
            if (sk && hay.includes(sk)) s += 2;
          }
          if (j.isFeatured) s += 1;
          return s;
        };
        return score(b) - score(a);
      })
      .slice(0, 2);
  }, [jobs, seekerProfile, account]);

  const quickNavItems: {
    label: string;
    icon: AppIconName;
    page: AppPage;
    primary?: boolean;
    hasTile?: boolean;
  }[] = [
    { label: 'Find Jobs', icon: 'jobs', page: 'browse', primary: true, hasTile: true },
    { label: 'Applications', icon: 'applications', page: 'applications', hasTile: true },
    { label: 'Employer Hub', icon: 'employer', page: 'employer-dashboard', hasTile: true },
    { label: 'Notifications', icon: 'notifications', page: 'notifications' },
    { label: 'Messages', icon: 'messages', page: 'messages', hasTile: true },
    {
      label: isAdmin ? 'Admin Panel' : 'My Profile',
      icon: isAdmin ? 'admin' : 'profile',
      page: isAdmin ? 'admin-dashboard' : 'seeker-dashboard',
      hasTile: isAdmin,
    },
    { label: 'Settings', icon: 'settings', page: 'settings', hasTile: true },
    { label: 'Help & Support', icon: 'support', page: 'support', hasTile: true },
  ];

  const workHubIcons: {
    label: string;
    hint: string;
    icon: AppIconName;
    onClick: () => void;
  }[] = [
    {
      label: 'Kampala Jobs',
      hint: 'Capital hub',
      icon: 'kampala',
      onClick: () => onSearch({ keyword: '', category: '', location: 'Kampala' }),
    },
    {
      label: 'All 135 Districts',
      hint: 'Nationwide map',
      icon: 'uganda-map',
      onClick: () => onNavigate('browse'),
    },
    {
      label: 'Work From Home',
      hint: 'Remote roles',
      icon: 'remote',
      onClick: () => onSearch({ keyword: 'remote', category: '', location: '' }),
    },
    {
      label: 'Site & Engineering',
      hint: 'Field vacancies',
      icon: 'job-site',
      onClick: () => onSearch({ keyword: '', category: 'Engineering', location: '' }),
    },
    {
      label: 'Working Hours',
      hint: 'Flexible & shifts',
      icon: 'working-hours',
      onClick: () => onNavigate('browse'),
    },
    {
      label: 'UGX Salaries',
      hint: 'Filter by pay',
      icon: 'salary',
      onClick: () => onNavigate('browse'),
    },
    {
      label: 'Job Categories',
      hint: `${categories.filter((c) => c.isActive).length || DEFAULT_CATEGORIES.length} sectors`,
      icon: 'categories',
      onClick: () => onNavigate('browse'),
    },
    {
      label: 'Career Advice',
      hint: 'CV & interviews',
      icon: 'experience',
      onClick: () => onNavigate('career-advice'),
    },
  ];

  const activeCategoryNames =
    categories.length > 0
      ? categories.filter((c) => c.isActive).map((c) => c.name)
      : DEFAULT_CATEGORIES.map((c) => c.name);

  const featuredJobs = useMemo(
    () => jobs.filter((j) => j.isFeatured).slice(0, 4),
    [jobs]
  );

  const latestJobs = useMemo(() => {
    const featuredIds = new Set(featuredJobs.map((j) => j.id));
    return [...jobs]
      .sort((a, b) => timestampMillis(b.createdAt) - timestampMillis(a.createdAt))
      .filter((j) => (featuredJobs.length > 0 ? !featuredIds.has(j.id) : true))
      .slice(0, 4);
  }, [jobs, featuredJobs]);

  const homeAd = ads.find((a) => a.placement === 'home_banner');

  const countByCategory = (name: string) =>
    jobs.filter((j) => j.category.toLowerCase() === name.toLowerCase()).length;

  const countByLocation = (loc: string) =>
    jobs.filter((j) => j.location.toLowerCase() === loc.toLowerCase()).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch({ keyword, category, location });
  };

  return (
    <div className="bg-white">
      {/* Optional Homepage Announcement */}
      {settings.homepageAnnouncement && (
        <div className="bg-[#eef4fc] border-b border-blue-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-medium text-[#0a2240]">
            <Megaphone className="w-4 h-4 text-[#1565d8] shrink-0" />
            <span>{settings.homepageAnnouncement}</span>
          </div>
        </div>
      )}

      {/* Hero Section with Kampala Office Photography */}
      <section className="relative bg-[#0a2240] overflow-hidden">
        {!heroImgError ? (
          <img
            src={GENERATED_IMAGES.heroKampala}
            alt="Ugandan professionals collaborating in a modern sunlit Kampala office"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgError(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-35"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#061428] via-[#0a2240] to-[#11325c]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#061428]/95 via-[#0a2240]/75 to-[#0a2240]/60" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3.5 mb-2">
              <button
                type="button"
                onClick={() => onNavigate('browse')}
                aria-label="Browse Promax Jobs Uganda vacancies"
                className="shrink-0 cursor-pointer transition-transform hover:scale-105"
              >
                <AppIcon name="logo" className="w-12 h-12 sm:w-14 sm:h-14 shadow-lg" decorative />
              </button>
              <p className="text-sm font-semibold text-blue-300 tracking-wide">
                {settings.slogan || 'Connecting Uganda to Jobs.'}
              </p>
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.1] headline-balance">
              Find legitimate career opportunities across all districts of Uganda.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
              PROMAX JOBS UGANDA connects job seekers with administrator-verified employers in
              Kampala, Wakiso, Mukono, Jinja, Entebbe, Mbarara, Gulu, Mbale, and all 135 districts.
              Applying for any vacancy is completely free.
            </p>
          </div>

          {/* Search Form */}
          <form
            onSubmit={handleSubmit}
            className="mt-8 bg-white rounded-xl p-3 sm:p-4 shadow-xl border border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3"
          >
            <div className="md:col-span-5 relative flex items-center">
              <Search className="w-5 h-5 text-slate-500 absolute left-3 pointer-events-none" />
              <label htmlFor="home-keyword" className="sr-only">
                Job title, skill, or keyword
              </label>
              <input
                id="home-keyword"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Job title, keyword, or skill"
                className="w-full h-12 pl-10 pr-3 rounded-md bg-slate-50 border border-slate-300 text-sm text-slate-900 placeholder:text-slate-500 focus:bg-white focus:border-[#1565d8] focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="home-category" className="sr-only">
                Category
              </label>
              <select
                id="home-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-12 px-3 rounded-md bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:bg-white focus:border-[#1565d8] focus:ring-2 focus:ring-blue-100"
              >
                <option value="">All Categories</option>
                {activeCategoryNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="home-location" className="sr-only">
                District
              </label>
              <DistrictSelect
                id="home-location"
                value={location}
                onChange={setLocation}
                includeAllOption
                allOptionLabel="All Districts"
                className="w-full h-12 px-3 rounded-md bg-slate-50 border border-slate-300 text-sm text-slate-900 focus:bg-white focus:border-[#1565d8] focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full h-12 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] transition-colors cursor-pointer whitespace-nowrap shadow-xs"
              >
                Search Jobs
              </button>
            </div>
          </form>

          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-200">
            <span className="font-semibold text-white">Popular districts:</span>
            {KEY_DISTRICTS.slice(0, 6).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => onSearch({ keyword: '', category: '', location: loc })}
                className="hover:text-white underline underline-offset-4 decoration-slate-400 hover:decoration-white cursor-pointer"
              >
                {loc}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="text-blue-300 hover:text-white font-semibold cursor-pointer"
            >
              View all 135 districts →
            </button>
          </div>
        </div>
      </section>

      {/* Platform Commitments Strip (clickable icon badges) */}
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
          <button
            type="button"
            onClick={() => onNavigate('auth-seeker')}
            className="flex items-start gap-3.5 text-left group cursor-pointer"
          >
            <AppIcon
              name="success"
              className="w-10 h-10 shrink-0 shadow-xs transition-transform group-hover:scale-105"
              decorative
            />
            <div>
              <h2 className="font-display text-sm font-bold text-[#0a2240] group-hover:text-[#1565d8]">
                Free for Job Seekers
              </h2>
              <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                Create a profile, attach your CV, and apply directly without paying application fees.
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('auth-employer')}
            className="flex items-start gap-3.5 text-left group cursor-pointer"
          >
            <AppIcon
              name="verification"
              className="w-10 h-10 shrink-0 shadow-xs transition-transform group-hover:scale-105"
              decorative
            />
            <div>
              <h2 className="font-display text-sm font-bold text-[#0a2240] group-hover:text-[#1565d8]">
                Verified Employers Only
              </h2>
              <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                Every employer registration and vacancy is reviewed by administrators before going live.
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="flex items-start gap-3.5 text-left group cursor-pointer"
          >
            <AppIcon
              name="uganda-map"
              className="w-10 h-10 shrink-0 shadow-xs transition-transform group-hover:scale-105"
              decorative
            />
            <div>
              <h2 className="font-display text-sm font-bold text-[#0a2240] group-hover:text-[#1565d8]">
                All 135 Uganda Districts
              </h2>
              <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                Filter roles across every region of Uganda — Central, Eastern, Northern, Western, or remote.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Quick Navigation Hub & Live Platform Statistics */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 border-b border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0a2240]">
              {user
                ? `Welcome back, ${seekerProfile?.fullName || account?.displayName || user.displayName}`
                : 'Quick Access'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Jump directly to jobs, applications, employer tools, messages, settings, and support.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700 tabular-nums">
            <span>
              <strong className="text-[#0a2240] font-display text-sm">{jobs.length}</strong> Published Jobs
            </span>
            <span>
              <strong className="text-[#0a2240] font-display text-sm">{activeCategoryNames.length}</strong> Categories
            </span>
            <span>
              <strong className="text-[#0a2240] font-display text-sm">135</strong> Uganda Districts
            </span>
            {user && (
              <span>
                <strong className="text-[#1565d8] font-display text-sm">{savedJobIds.size}</strong> Saved
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {quickNavItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.page)}
              className={`group flex flex-col items-center justify-center gap-2 px-3 py-4 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                item.primary
                  ? 'bg-[#0a2240] text-white border-[#0a2240] hover:bg-[#11325c] shadow-sm'
                  : 'bg-white text-[#0a2240] border-slate-200 hover:border-[#1565d8] hover:bg-[#eef4fc] shadow-xs'
              }`}
            >
              {item.hasTile ? (
                <AppIcon
                  name={item.icon}
                  className="w-10 h-10 transition-transform group-hover:scale-105"
                  decorative
                />
              ) : (
                <span
                  className={`w-10 h-10 rounded-[22%] flex items-center justify-center transition-transform group-hover:scale-105 ${
                    item.primary ? 'bg-[#1565d8] text-white' : 'bg-[#eef4fc] text-[#1565d8]'
                  }`}
                >
                  <AppIcon name={item.icon} className="w-5 h-5" decorative />
                </span>
              )}
              <span className="text-center leading-tight">{item.label}</span>
            </button>
          ))}
        </div>

        {/* Clickable Work Modes & Uganda Opportunity Hubs */}
        <div className="pt-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-sm font-bold text-[#0a2240]">
              Explore by Location & Work Style
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="text-xs font-semibold text-[#1565d8] hover:underline cursor-pointer"
            >
              Open all filters →
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            {workHubIcons.map((hub) => (
              <button
                key={hub.label}
                type="button"
                onClick={hub.onClick}
                className="group flex flex-col items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-3 hover:bg-white hover:border-[#1565d8] transition-all cursor-pointer text-center"
              >
                <AppIcon
                  name={hub.icon}
                  className="w-9 h-9 transition-transform group-hover:scale-105"
                  decorative
                />
                <span className="text-xs font-bold text-[#0a2240] leading-tight">
                  {hub.label}
                </span>
                <span className="text-[11px] text-slate-600 leading-none">{hub.hint}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Recommended Opportunities & Verified Employers */}
      {(recommendedJobs.length > 0 || verifiedEmployers.length > 0) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 space-y-8">
          {recommendedJobs.length > 0 && (
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0a2240] tracking-tight mb-4">
                {user ? 'Recommended Opportunities for You' : 'Highlighted Opportunities'}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {recommendedJobs.map((job) => (
                  <JobCard
                    key={`rec-${job.id}`}
                    job={job}
                    isSaved={savedJobIds.has(job.id)}
                    onSelect={onSelectJob}
                    onToggleSave={onToggleSave}
                  />
                ))}
              </div>
            </div>
          )}

          {verifiedEmployers.length > 0 && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
              <button
                type="button"
                onClick={() => onNavigate('auth-employer')}
                className="font-display text-lg font-bold text-[#0a2240] inline-flex items-center gap-2.5 mb-4 hover:text-[#1565d8] cursor-pointer group"
              >
                <AppIcon
                  name="verification"
                  className="w-7 h-7 transition-transform group-hover:scale-105"
                  decorative
                />
                Verified Employers Currently Hiring
              </button>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {verifiedEmployers.map((emp) => (
                  <button
                    key={emp.name}
                    type="button"
                    onClick={() => onSearch({ keyword: emp.name, category: '', location: '' })}
                    className="bg-white border border-slate-200 rounded-md p-3 text-left hover:border-[#1565d8] transition-colors cursor-pointer"
                  >
                    <p className="text-sm font-bold text-[#0a2240] truncate">{emp.name}</p>
                    <p className="text-xs text-slate-600 truncate mt-0.5">{emp.location}</p>
                    <p className="text-xs font-semibold text-[#1565d8] mt-1 tabular-nums">
                      {emp.count} open {emp.count === 1 ? 'role' : 'roles'}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Featured & Latest Vacancies */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-12">
        {featuredJobs.length > 0 && (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0a2240] tracking-tight">
                  Featured Vacancies
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Highlighted opportunities approved by platform administrators.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('browse')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1565d8] hover:text-[#0f52b6] whitespace-nowrap cursor-pointer"
              >
                Browse all jobs
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {featuredJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  isSaved={savedJobIds.has(job.id)}
                  onSelect={onSelectJob}
                  onToggleSave={onToggleSave}
                />
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0a2240] tracking-tight">
                Latest Published Jobs
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Listings marked Demonstration Vacancy are sample records for testing, not genuine job offers.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1565d8] hover:text-[#0f52b6] whitespace-nowrap cursor-pointer"
            >
              View all vacancies
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-44 rounded-xl border border-slate-200 bg-slate-50 animate-pulse" />
              ))}
            </div>
          ) : latestJobs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {latestJobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  isSaved={savedJobIds.has(job.id)}
                  onSelect={onSelectJob}
                  onToggleSave={onToggleSave}
                />
              ))}
            </div>
          ) : jobs.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 sm:p-10 text-center">
              <Briefcase className="w-8 h-8 text-slate-500 mx-auto mb-3" />
              <h3 className="font-display text-lg font-bold text-[#0a2240]">No vacancies published yet</h3>
              <p className="mt-2 text-sm text-slate-700 max-w-lg mx-auto leading-relaxed">
                Verified employers can submit vacancies for administrator approval. Register your
                business or create a job seeker profile to get started.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('auth-employer')}
                  className="px-5 py-2.5 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] cursor-pointer"
                >
                  Register as Employer
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('auth-seeker')}
                  className="px-5 py-2.5 rounded-md bg-white border border-slate-300 text-[#0a2240] text-sm font-semibold hover:border-[#0a2240] cursor-pointer"
                >
                  Job Seeker Sign In
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {homeAd && <AdBanner ad={homeAd} />}
      </section>

      {/* Employer Invitation Section */}
      <section className="bg-[#eef4fc] border-y border-blue-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1565d8]">
              Employer Recruitment & Referrals
            </p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#0a2240] tracking-tight">
              Know a Ugandan business that is hiring?
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-700 leading-relaxed">
              Share a ready-to-send WhatsApp, email, or registration link with companies, NGOs,
              schools, hospitals, hotels, supermarkets, factories, farms, and small businesses across
              Uganda. Invitations are shared directly by you — never sent automatically.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('invite-employer')}
              className="group inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] transition-colors cursor-pointer whitespace-nowrap shadow-xs"
            >
              <AppIcon name="share" className="w-6 h-6 transition-transform group-hover:scale-105" decorative />
              Invite an Employer
            </button>
            <button
              type="button"
              onClick={() => onNavigate('auth-employer')}
              className="group inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-md bg-white border border-slate-300 text-[#0a2240] text-sm font-semibold hover:border-[#0a2240] transition-colors cursor-pointer whitespace-nowrap"
            >
              <AppIcon name="office" className="w-6 h-6 transition-transform group-hover:scale-105" decorative />
              Employer Registration
            </button>
          </div>
        </div>
      </section>

      {/* Browse by Category */}
      <section className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0a2240] tracking-tight">
              Explore by Sector
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Employment categories covering public, non-profit, and private sectors in Uganda.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {activeCategoryNames.map((catName) => {
              const count = countByCategory(catName);
              return (
                <button
                  key={catName}
                  type="button"
                  onClick={() => onSearch({ keyword: '', category: catName, location: '' })}
                  className="bg-white border border-slate-200 rounded-md px-4 py-3.5 text-left hover:border-[#1565d8] transition-colors flex items-center justify-between gap-2 cursor-pointer group"
                >
                  <span className="text-sm font-semibold text-[#0a2240] group-hover:text-[#1565d8] truncate">
                    {catName}
                  </span>
                  <span className="text-xs font-mono text-slate-600 tabular-nums shrink-0">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Browse by District */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0a2240] tracking-tight">
              Jobs by Ugandan District
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Explore key employment hubs or filter across all 135 Ugandan districts on the Browse Jobs page.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1565d8] hover:text-[#0f52b6] whitespace-nowrap cursor-pointer"
          >
            All 135 districts
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {KEY_DISTRICTS.map((district) => {
            const count = countByLocation(district);
            return (
              <button
                key={district}
                type="button"
                onClick={() => onSearch({ keyword: '', category: '', location: district })}
                className="border border-slate-200 rounded-md p-4 text-left hover:border-[#1565d8] bg-white transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-bold text-[#0a2240] group-hover:text-[#1565d8]">
                    {district}
                  </span>
                  <MapPin className="w-4 h-4 text-slate-500 group-hover:text-[#1565d8]" />
                </div>
                <p className="mt-1 text-xs text-slate-600 tabular-nums">
                  {count} active {count === 1 ? 'listing' : 'listings'}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* About Us & Contact Information */}
      <section className="bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-7">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0a2240]">
              About {settings.appName || 'PROMAX JOBS UGANDA'}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-700 leading-relaxed max-w-2xl">
              {settings.aboutText || DEFAULT_PLATFORM_SETTINGS.aboutText}
            </p>
          </div>
          <div className="md:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-[#0a2240]">
              Contact & Support
            </h3>
            {getSafeMailtoHref(settings.contactEmail) && (
              <a
                href={getSafeMailtoHref(settings.contactEmail)}
                className="flex items-center gap-2.5 text-sm text-slate-700 hover:text-[#1565d8] hover:underline break-all"
              >
                <Mail className="w-4 h-4 text-[#1565d8] shrink-0" />
                <span>{settings.contactEmail}</span>
              </a>
            )}
            {settings.contactPhone && (
              <a
                href={`tel:${settings.contactPhone.replace(/[^\d+]/g, '')}`}
                className="flex items-center gap-2.5 text-sm text-slate-700 hover:text-[#1565d8] hover:underline"
              >
                <Phone className="w-4 h-4 text-[#1565d8] shrink-0" />
                <span>{settings.contactPhone}</span>
              </a>
            )}
            {getSafeWhatsAppHref(settings.contactPhone) && (
              <a
                href={getSafeWhatsAppHref(settings.contactPhone)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Chat on WhatsApp</span>
              </a>
            )}
            <p className="text-xs text-slate-600 pt-2 border-t border-slate-100">
              Never pay anyone for a job interview or application. Use the Report button on any suspicious listing.
            </p>
          </div>
        </div>
      </section>

      {/* Dual CTA Band */}
      <section className="bg-[#0a2240]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white headline-balance">
              Ready to take your next step or hire verified talent?
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl">
              Job seekers get a free account to build a CV profile, save vacancies, and track every
              application. Employers submit business details for quick verification before posting.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 md:justify-end">
            <button
              type="button"
              onClick={() => onNavigate('auth-seeker')}
              className="px-6 py-3 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] transition-colors cursor-pointer whitespace-nowrap"
            >
              Join as Job Seeker
            </button>
            <button
              type="button"
              onClick={() => onNavigate('auth-employer')}
              className="px-6 py-3 rounded-md bg-white text-[#0a2240] text-sm font-semibold hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              Register Employer
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
