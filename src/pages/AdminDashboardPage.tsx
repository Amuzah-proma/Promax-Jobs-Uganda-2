import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Copy,
  Database,
  FileText,
  Megaphone,
  MessageCircle,
  Search,
  Settings,
  ShieldAlert,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  AdminActivityLog,
  Advertisement,
  AdPlacement,
  AppPage,
  Application,
  Category,
  DEFAULT_PLATFORM_SETTINGS,
  Employer,
  EmployerInvitation,
  Job,
  PaymentRecord,
  PlanTier,
  PlatformSettings,
  ReportRecord,
  SubscriptionRecord,
  UserAccount,
} from '../types';
import { useAuth } from '../context/AuthContext';
import {
  adminCreateAdvertisement,
  adminCreatePayment,
  adminCreateSubscription,
  adminDeleteAdvertisement,
  adminDeleteCategory,
  adminDeleteEmployerInvitation,
  adminDeleteJob,
  adminSaveCategory,
  adminSaveEmployerInvitation,
  adminToggleAdvertisement,
  adminUpdateEmployerVerification,
  adminUpdateJob,
  adminUpdateReport,
  adminUpdateUser,
  getPlatformSettings,
  listAdminActivityLogs,
  listAllAdvertisementsAdmin,
  listAllApplicationsAdmin,
  listAllEmployersAdmin,
  listAllJobsAdmin,
  listAllPaymentsAdmin,
  listAllReportsAdmin,
  listAllSubscriptionsAdmin,
  listAllUsersAdmin,
  listCategories,
  listEmployerInvitations,
  savePlatformSettings,
  seedDefaultCategoriesByAdmin,
  seedDemoVacanciesByAdmin,
} from '../lib/db';
import { ALL_UGANDA_DISTRICTS } from '../data/ugandaDistricts';
import {
  formatRelativeDate,
  getSafeMailtoHref,
  getSafeWhatsAppHref,
  timestampMillis,
} from '../lib/validators';
import { StatusText } from '../components/StatusText';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { AppIcon, AppIconName } from '../components/AppIcon';

interface AdminDashboardPageProps {
  onDataChanged: () => Promise<void>;
  onNavigate: (page: AppPage) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

type AdminTab =
  | 'overview'
  | 'employers'
  | 'jobs'
  | 'users'
  | 'applications'
  | 'recruitment'
  | 'analytics'
  | 'reports'
  | 'settings'
  | 'logs'
  | 'monetisation';

const DAY_MS = 24 * 60 * 60 * 1000;

function countRecent<T extends { createdAt: string | null }>(items: T[], days: number): number {
  const cutoff = Date.now() - days * DAY_MS;
  return items.filter((item) => timestampMillis(item.createdAt) >= cutoff).length;
}

export function AdminDashboardPage({
  onDataChanged,
  onNavigate,
  onNotify,
}: AdminDashboardPageProps) {
  const { user, isAdmin } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const [users, setUsers] = useState<UserAccount[]>([]);
  const [employers, setEmployers] = useState<Employer[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [logs, setLogs] = useState<AdminActivityLog[]>([]);
  const [invitations, setInvitations] = useState<EmployerInvitation[]>([]);
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);

  // Filters & search
  const [empFilter, setEmpFilter] = useState('all');
  const [jobSearch, setJobSearch] = useState('');
  const [jobStatusFilter, setJobStatusFilter] = useState('all');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [appStatusFilter, setAppStatusFilter] = useState('all');

  // Notes drafts
  const [jobRejectNotes, setJobRejectNotes] = useState<Record<string, string>>({});
  const [empRejectNotes, setEmpRejectNotes] = useState<Record<string, string>>({});

  // Confirm dialog state
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    variant: 'danger' | 'primary';
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Category form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Invitation campaign form
  const [campTitle, setCampTitle] = useState('');
  const [campSector, setCampSector] = useState('All Businesses');
  const [campCode, setCampCode] = useState('');
  const [campMessage, setCampMessage] = useState(
    'Hello! Join Promax Jobs Uganda — Connecting Uganda to Jobs. Employer registration and basic job posting are currently free across all 135 districts.'
  );

  // Ad form
  const [adTitle, setAdTitle] = useState('');
  const [adSponsor, setAdSponsor] = useState('');
  const [adDesc, setAdDesc] = useState('');
  const [adCta, setAdCta] = useState('Learn More');
  const [adUrl, setAdUrl] = useState('');
  const [adPlacement, setAdPlacement] = useState<AdPlacement>('home_banner');

  // Monetisation forms (future-ready ledger)
  const [subEmployerId, setSubEmployerId] = useState('');
  const [subTier, setSubTier] = useState<PlanTier>('free_pilot');
  const [subMaxJobs, setSubMaxJobs] = useState(10);
  const [subExpires, setSubExpires] = useState('2027-12-31');
  const [payUserId, setPayUserId] = useState('');
  const [payPlan, setPayPlan] = useState('Pilot Free Credit');
  const [payRef, setPayRef] = useState('');

  const loadAll = useCallback(async () => {
    if (!user || !isAdmin) return;
    setLoading(true);
    try {
      const [u, e, j, a, c, r, ad, p, s, l, inv, cfg] = await Promise.all([
        listAllUsersAdmin().catch(() => []),
        listAllEmployersAdmin().catch(() => []),
        listAllJobsAdmin().catch(() => []),
        listAllApplicationsAdmin().catch(() => []),
        listCategories().catch(() => []),
        listAllReportsAdmin().catch(() => []),
        listAllAdvertisementsAdmin().catch(() => []),
        listAllPaymentsAdmin().catch(() => []),
        listAllSubscriptionsAdmin().catch(() => []),
        listAdminActivityLogs().catch(() => []),
        listEmployerInvitations().catch(() => []),
        getPlatformSettings().catch(() => DEFAULT_PLATFORM_SETTINGS),
      ]);
      setUsers(u);
      setEmployers(e);
      setJobs(j);
      setApplications(a);
      setCategories(c);
      setReports(r);
      setAds(ad);
      setPayments(p);
      setSubscriptions(s);
      setLogs(l);
      setInvitations(inv);
      setSettings(cfg);
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const runConfirmAction = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setConfirmBusy(false);
    }
  };

  // Analytics derived strictly from real database rows
  const analytics = useMemo(() => {
    const catMap = new Map<string, number>();
    const locMap = new Map<string, number>();
    for (const j of jobs) {
      catMap.set(j.category, (catMap.get(j.category) || 0) + 1);
      locMap.set(j.location, (locMap.get(j.location) || 0) + 1);
    }
    const topCategories = [...catMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    const topLocations = [...locMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    return {
      usersToday: countRecent(users, 1),
      usersWeek: countRecent(users, 7),
      usersMonth: countRecent(users, 30),
      employersMonth: countRecent(employers, 30),
      jobsWeek: countRecent(jobs, 7),
      jobsMonth: countRecent(jobs, 30),
      appsWeek: countRecent(applications, 7),
      appsMonth: countRecent(applications, 30),
      topCategories,
      topLocations,
    };
  }, [users, employers, jobs, applications]);

  if (!user || !isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-red-700 mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#0a2240]">
            Administrator Access Required
          </h1>
          <p className="text-sm text-slate-800">
            This control centre is strictly protected by Supabase role-based access rules. Public
            administrator registration is disabled.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="mt-2 px-5 py-2.5 rounded-md bg-[#0a2240] text-white text-sm font-semibold cursor-pointer"
          >
            Return Home
          </button>
        </div>
      </div>
    );
  }

  const seekersCount = users.filter((u) => u.role === 'job_seeker').length;
  const approvedEmployers = employers.filter((e) => e.verificationStatus === 'approved');
  const pendingEmployers = employers.filter((e) => e.verificationStatus === 'pending');
  const publishedJobs = jobs.filter((j) => j.status === 'approved');
  const closedJobs = jobs.filter((j) => j.status === 'closed');
  const pendingJobs = jobs.filter((j) => j.status === 'pending');
  const openReports = reports.filter((r) => r.status === 'open' || r.status === 'investigating');

  const filteredEmployers = employers.filter((e) =>
    empFilter === 'all' ? true : e.verificationStatus === empFilter
  );
  const filteredJobs = jobs.filter((j) => {
    if (jobStatusFilter !== 'all' && j.status !== jobStatusFilter) return false;
    if (jobSearch.trim()) {
      const q = jobSearch.trim().toLowerCase();
      if (!`${j.title} ${j.companyName} ${j.category} ${j.location}`.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });
  const filteredUsers = users.filter((u) => {
    if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
    if (userSearch.trim()) {
      const q = userSearch.trim().toLowerCase();
      if (!`${u.displayName} ${u.email}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });
  const filteredApps = applications.filter((a) =>
    appStatusFilter === 'all' ? true : a.status === appStatusFilter
  );

  const appStats = [
    { label: 'Submitted', count: applications.filter((a) => a.status === 'submitted').length },
    { label: 'Under Review', count: applications.filter((a) => a.status === 'under_review').length },
    { label: 'Shortlisted', count: applications.filter((a) => a.status === 'shortlisted').length },
    { label: 'Interview', count: applications.filter((a) => a.status === 'interview').length },
    { label: 'Hired', count: applications.filter((a) => a.status === 'hired').length },
    { label: 'Rejected', count: applications.filter((a) => a.status === 'rejected').length },
  ];
  const maxStat = Math.max(1, ...appStats.map((s) => s.count));

  const tabs: Array<{ key: AdminTab; label: string; icon: AppIconName }> = [
    { key: 'overview', label: 'Overview', icon: 'admin' },
    { key: 'employers', label: `Employers (${pendingEmployers.length})`, icon: 'verification' },
    { key: 'jobs', label: `Jobs (${pendingJobs.length})`, icon: 'jobs' },
    { key: 'users', label: `Users (${users.length})`, icon: 'admin-users' },
    { key: 'applications', label: `Applications (${applications.length})`, icon: 'applications' },
    { key: 'recruitment', label: 'Recruitment', icon: 'share' },
    { key: 'analytics', label: 'Analytics', icon: 'admin-analytics' },
    { key: 'reports', label: `Reports (${openReports.length})`, icon: 'admin-reports' },
    { key: 'settings', label: 'Settings', icon: 'settings' },
    { key: 'logs', label: 'Activity Log', icon: 'admin-security' },
    { key: 'monetisation', label: 'Ads & Plans', icon: 'admin-cms' },
  ];

  const handleSeedCategories = async () => {
    setSeeding(true);
    try {
      const count = await seedDefaultCategoriesByAdmin();
      await loadAll();
      await onDataChanged();
      onNotify('success', `Saved ${count} default Ugandan job categories.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to seed categories.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSeedDemoJobs = async () => {
    setSeeding(true);
    try {
      const count = await seedDemoVacanciesByAdmin();
      await loadAll();
      await onDataChanged();
      onNotify('success', `Loaded ${count} clearly labelled demonstration vacancies.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load demonstration vacancies.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await savePlatformSettings(settings, user.email);
      await loadAll();
      await onDataChanged();
      onNotify('success', 'Platform settings saved to Supabase.');
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error
          ? err.message
          : 'Could not save settings. Run supabase/migrations_v2.sql first.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const baseOrigin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-start gap-3.5">
          <button
            type="button"
            onClick={() => setTab('overview')}
            aria-label="Admin Overview"
            className="shrink-0 cursor-pointer transition-transform hover:scale-105"
          >
            <AppIcon name="admin" className="w-12 h-12 shadow-sm" decorative />
          </button>
          <div>
            <h1 className="font-display text-3xl font-bold text-[#0a2240] tracking-tight">
              Administrator Control Centre
            </h1>
            <p className="mt-1 text-sm text-slate-700">
              Secure moderation, employer verification via RPC, recruitment campaigns, real analytics,
              and platform configuration.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('invite-employer')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#0a2240] text-white text-sm font-semibold hover:bg-[#11325c] cursor-pointer whitespace-nowrap"
          >
            <AppIcon name="share" className="w-5 h-5" decorative />
            Share Employer Invite
          </button>
          <button
            type="button"
            onClick={() => onNavigate('post-job')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] cursor-pointer whitespace-nowrap"
          >
            <AppIcon name="jobs" className="w-5 h-5" decorative />
            Post Demo Vacancy
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 rounded-lg border border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-md text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              tab === t.key
                ? 'bg-[#0a2240] text-white shadow-sm'
                : 'text-slate-800 hover:bg-white'
            }`}
          >
            <AppIcon name={t.icon} className="w-5 h-5" decorative />
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-24 rounded-lg bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* A. OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Registered Users', value: users.length, cls: 'text-[#0a2240]' },
                  { label: 'Job Seekers', value: seekersCount, cls: 'text-[#0a2240]' },
                  { label: 'Approved Employers', value: approvedEmployers.length, cls: 'text-emerald-700' },
                  { label: 'Pending Employer Requests', value: pendingEmployers.length, cls: 'text-amber-700' },
                  { label: 'Published Jobs', value: publishedJobs.length, cls: 'text-emerald-700' },
                  { label: 'Total Applications', value: applications.length, cls: 'text-[#1565d8]' },
                  { label: 'Closed Jobs', value: closedJobs.length, cls: 'text-slate-800' },
                  { label: 'Open Abuse Reports', value: openReports.length, cls: 'text-red-700' },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white border border-slate-200 rounded-lg p-5">
                    <p className="text-xs font-semibold text-slate-600">{kpi.label}</p>
                    <p className={`mt-1.5 font-display text-2xl font-bold tabular-nums ${kpi.cls}`}>
                      {kpi.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="bg-white border border-slate-200 rounded-lg p-6">
                  <h2 className="font-display text-lg font-bold text-[#0a2240] mb-4">
                    Application Pipeline (Real Records)
                  </h2>
                  <div className="space-y-3">
                    {appStats.map((item) => (
                      <div key={item.label} className="grid grid-cols-12 items-center gap-3">
                        <span className="col-span-4 text-xs font-semibold text-slate-800">
                          {item.label}
                        </span>
                        <div className="col-span-6 h-3 bg-slate-100 rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-[#1565d8]"
                            style={{ width: `${Math.round((item.count / maxStat) * 100)}%` }}
                          />
                        </div>
                        <span className="col-span-2 text-right text-xs font-mono font-bold text-[#0a2240] tabular-nums">
                          {item.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bg-white border border-slate-200 rounded-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-display text-lg font-bold text-[#0a2240]">
                      Recent Activities
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('logs')}
                      className="text-xs font-semibold text-[#1565d8] hover:underline cursor-pointer"
                    >
                      View full log
                    </button>
                  </div>
                  {logs.length === 0 ? (
                    <p className="text-sm text-slate-600">
                      No activity entries recorded yet. Admin actions are logged automatically once
                      <code className="mx-1 font-mono text-xs">supabase/migrations_v2.sql</code> is
                      applied.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 text-sm">
                      {logs.slice(0, 6).map((entry) => (
                        <div key={entry.id} className="py-2.5 flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0a2240] truncate">{entry.action}</p>
                            <p className="text-xs text-slate-600 truncate">{entry.details}</p>
                          </div>
                          <span className="text-xs text-slate-600 whitespace-nowrap shrink-0">
                            {formatRelativeDate(entry.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              <section className="bg-slate-50 border border-slate-200 rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Database className="w-5 h-5 text-[#1565d8] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="font-display text-base font-bold text-[#0a2240]">
                      Reference Taxonomy & Labelled Demo Data
                    </h2>
                    <p className="mt-1 text-sm text-slate-700 max-w-2xl">
                      Populate the 17 job categories or load 8 clearly marked{' '}
                      <strong>[DEMO]</strong> demonstration vacancies for testing workflows.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2.5 shrink-0">
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeedCategories}
                    className="px-4 py-2.5 rounded-md bg-white border border-slate-300 text-sm font-semibold text-[#0a2240] hover:border-[#1565d8] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    Seed 17 Categories
                  </button>
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeedDemoJobs}
                    className="px-4 py-2.5 rounded-md bg-[#0a2240] text-white text-sm font-semibold hover:bg-[#11325c] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    Load 8 Demo Vacancies
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* B. EMPLOYER MANAGEMENT */}
          {tab === 'employers' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'pending', 'approved', 'rejected', 'suspended'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setEmpFilter(st)}
                    className={`px-3.5 py-2 rounded-md text-xs font-semibold capitalize cursor-pointer border ${
                      empFilter === st
                        ? 'bg-[#0a2240] text-white border-[#0a2240]'
                        : 'bg-white text-slate-800 border-slate-300 hover:border-[#1565d8]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {filteredEmployers.length === 0 ? (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-700">
                  No employer applications match this filter.
                </div>
              ) : (
                filteredEmployers.map((emp) => {
                  const key = emp.requestId || emp.ownerId;
                  const empJobs = jobs.filter((j) => j.employerId === emp.ownerId);
                  return (
                    <article
                      key={key}
                      className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-3">
                            <StatusText status={emp.verificationStatus} />
                            {emp.referralCode && (
                              <span className="text-xs font-mono text-[#1565d8]">
                                Ref: {emp.referralCode}
                              </span>
                            )}
                            <span className="text-xs text-slate-600 tabular-nums">
                              {empJobs.length} {empJobs.length === 1 ? 'vacancy' : 'vacancies'}
                            </span>
                          </div>
                          <h3 className="font-display text-lg font-bold text-[#0a2240]">
                            {emp.companyName}
                          </h3>
                          <p className="text-sm text-slate-700">
                            {emp.industry} · {emp.location} · Contact: {emp.contactName || '—'} · Reg:{' '}
                            {emp.businessRegNumber || 'Not provided'}
                          </p>
                          <p className="text-xs text-slate-600">
                            {emp.contactEmail} {emp.contactPhone ? `· ${emp.contactPhone}` : ''}{' '}
                            {emp.address ? `· ${emp.address}` : ''}{' '}
                            {emp.website ? `· ${emp.website}` : ''}
                          </p>
                          {emp.description && (
                            <p className="pt-1 text-sm text-slate-800">{emp.description}</p>
                          )}
                          {emp.rejectionReason && (
                            <p className="text-xs font-medium text-red-700">
                              Previous note: {emp.rejectionReason}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: `Approve ${emp.companyName}?`,
                                message:
                                  'This runs the secure review_employer_request RPC to grant verified employer access.',
                                confirmLabel: 'Approve Employer',
                                variant: 'primary',
                                onConfirm: async () => {
                                  await adminUpdateEmployerVerification(
                                    emp.ownerId,
                                    'approved',
                                    empRejectNotes[key] || '',
                                    emp.requestId,
                                    user.email
                                  );
                                  await loadAll();
                                  onNotify('success', `${emp.companyName} approved via secure RPC.`);
                                },
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: `Suspend ${emp.companyName}?`,
                                message: 'Suspended employers will not be able to submit new vacancies.',
                                confirmLabel: 'Suspend',
                                variant: 'danger',
                                onConfirm: async () => {
                                  await adminUpdateEmployerVerification(
                                    emp.ownerId,
                                    'suspended',
                                    empRejectNotes[key] || 'Suspended by administrator.',
                                    emp.requestId,
                                    user.email
                                  );
                                  await loadAll();
                                  onNotify('info', `${emp.companyName} suspended.`);
                                },
                              })
                            }
                            className="px-4 py-2 rounded-md bg-white border border-red-300 text-red-700 text-xs font-semibold hover:bg-red-50 cursor-pointer"
                          >
                            Suspend
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-slate-100">
                        <input
                          type="text"
                          placeholder="Review note / rejection reason..."
                          value={empRejectNotes[key] || ''}
                          onChange={(e) =>
                            setEmpRejectNotes((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          className="flex-1 h-10 px-3 rounded-md border border-slate-300 text-xs text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: `Reject ${emp.companyName}?`,
                              message:
                                'This calls the secure review_employer_request RPC with your review note.',
                              confirmLabel: 'Reject Request',
                              variant: 'danger',
                              onConfirm: async () => {
                                await adminUpdateEmployerVerification(
                                  emp.ownerId,
                                  'rejected',
                                  empRejectNotes[key] || 'Please provide valid verification details.',
                                  emp.requestId,
                                  user.email
                                );
                                await loadAll();
                                onNotify('info', `${emp.companyName} rejected with note.`);
                              },
                            })
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-red-700 text-white text-xs font-semibold hover:bg-red-800 cursor-pointer whitespace-nowrap"
                        >
                          <XCircle className="w-4 h-4" />
                          Reject via RPC
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* C. JOB MANAGEMENT */}
          {tab === 'jobs' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search title, company, category, or district..."
                    value={jobSearch}
                    onChange={(e) => setJobSearch(e.target.value)}
                    className="w-full h-10 pl-9 pr-3 rounded-md border border-slate-300 bg-white text-sm"
                  />
                </div>
                <select
                  value={jobStatusFilter}
                  onChange={(e) => setJobStatusFilter(e.target.value)}
                  className="h-10 px-3 rounded-md border border-slate-300 bg-white text-sm"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Published</option>
                  <option value="draft">Draft</option>
                  <option value="closed">Closed</option>
                  <option value="rejected">Rejected</option>
                  <option value="removed">Removed</option>
                </select>
              </div>

              {filteredJobs.length === 0 ? (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-700">
                  No vacancies match your search.
                </div>
              ) : (
                filteredJobs.map((job) => (
                  <article key={job.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-3 mb-1">
                          <StatusText status={job.status} />
                          {job.isFeatured && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1565d8]">
                              <Star className="w-3.5 h-3.5" />
                              Featured
                            </span>
                          )}
                          {job.isDemo && (
                            <span className="text-xs font-semibold text-amber-800">Demo Data</span>
                          )}
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#0a2240]">{job.title}</h3>
                        <p className="text-sm text-slate-700">
                          {job.companyName} · {job.category} · {job.location} ·{' '}
                          {formatRelativeDate(job.createdAt)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateJob(job, { isFeatured: !job.isFeatured }, user.email);
                            await loadAll();
                            await onDataChanged();
                            onNotify('success', job.isFeatured ? 'Removed from featured.' : 'Marked as featured.');
                          }}
                          className="px-3.5 py-2 rounded-md bg-white border border-slate-300 text-xs font-semibold text-[#0a2240] hover:border-[#1565d8] cursor-pointer"
                        >
                          {job.isFeatured ? 'Unfeature' : 'Feature'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateJob(job, { status: 'approved', rejectionReason: '' }, user.email);
                            await loadAll();
                            await onDataChanged();
                            onNotify('success', 'Vacancy approved and live.');
                          }}
                          className="px-3.5 py-2 rounded-md bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateJob(job, { status: 'closed' }, user.email);
                            await loadAll();
                            await onDataChanged();
                            onNotify('info', 'Vacancy closed.');
                          }}
                          className="px-3.5 py-2 rounded-md bg-[#0a2240] text-white text-xs font-semibold hover:bg-[#11325c] cursor-pointer"
                        >
                          Close
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: `Remove "${job.title}"?`,
                              message: 'This hides the vacancy from public listings for fraud or policy review.',
                              confirmLabel: 'Remove Vacancy',
                              variant: 'danger',
                              onConfirm: async () => {
                                await adminUpdateJob(
                                  job,
                                  {
                                    status: 'removed',
                                    rejectionReason: jobRejectNotes[job.id] || 'Removed by administrator.',
                                  },
                                  user.email
                                );
                                await loadAll();
                                await onDataChanged();
                                onNotify('info', 'Vacancy removed.');
                              },
                            })
                          }
                          className="px-3.5 py-2 rounded-md bg-red-700 text-white text-xs font-semibold hover:bg-red-800 cursor-pointer"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          aria-label="Delete job permanently"
                          onClick={() =>
                            setConfirmState({
                              title: `Delete "${job.title}" permanently?`,
                              message: 'This removes the job record and linked applications permanently.',
                              confirmLabel: 'Delete Permanently',
                              variant: 'danger',
                              onConfirm: async () => {
                                await adminDeleteJob(job.id, job.title, user.email);
                                await loadAll();
                                await onDataChanged();
                                onNotify('info', 'Vacancy deleted permanently.');
                              },
                            })
                          }
                          className="p-2 rounded-md border border-slate-300 text-slate-700 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100">
                      <input
                        type="text"
                        placeholder="Optional rejection / moderation reason..."
                        value={jobRejectNotes[job.id] || ''}
                        onChange={(e) =>
                          setJobRejectNotes((prev) => ({ ...prev, [job.id]: e.target.value }))
                        }
                        className="flex-1 h-9 px-3 rounded-md border border-slate-300 text-xs"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await adminUpdateJob(
                            job,
                            {
                              status: 'rejected',
                              rejectionReason: jobRejectNotes[job.id] || 'Please review vacancy details.',
                            },
                            user.email
                          );
                          await loadAll();
                          await onDataChanged();
                          onNotify('info', 'Vacancy rejected with note.');
                        }}
                        className="px-4 py-2 rounded-md border border-red-300 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer whitespace-nowrap"
                      >
                        Reject with Note
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {/* D. USER MANAGEMENT */}
          {tab === 'users' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search user name or email..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="w-full h-10 pl-9 pr-3 rounded-md border border-slate-300 bg-white text-sm"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="h-10 px-3 rounded-md border border-slate-300 bg-white text-sm"
                >
                  <option value="all">All Roles</option>
                  <option value="job_seeker">Job Seeker</option>
                  <option value="employer">Approved Employer</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">District</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredUsers.map((u) => (
                      <tr key={u.uid} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-semibold text-[#0a2240]">{u.displayName}</td>
                        <td className="px-4 py-3 text-slate-700">{u.email}</td>
                        <td className="px-4 py-3 text-slate-700">{u.location || '—'}</td>
                        <td className="px-4 py-3 font-medium text-slate-800">
                          {u.role === 'job_seeker'
                            ? 'Job Seeker'
                            : u.role === 'employer'
                            ? 'Employer'
                            : 'Administrator'}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`text-xs font-semibold ${
                              u.isSuspended ? 'text-red-700' : 'text-emerald-700'
                            }`}
                          >
                            {u.isSuspended ? 'Suspended' : 'Active'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {u.uid === user.uid ? (
                            <span className="text-xs text-slate-600">Current Admin</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  title: `${u.isSuspended ? 'Reactivate' : 'Suspend'} ${u.displayName}?`,
                                  message:
                                    'Account status updates are executed securely for administrators only.',
                                  confirmLabel: u.isSuspended ? 'Reactivate' : 'Suspend Account',
                                  variant: u.isSuspended ? 'primary' : 'danger',
                                  onConfirm: async () => {
                                    await adminUpdateUser(
                                      u.uid,
                                      { isSuspended: !u.isSuspended },
                                      user.email
                                    );
                                    await loadAll();
                                    onNotify(
                                      'info',
                                      u.isSuspended ? 'User reactivated.' : 'User suspended.'
                                    );
                                  },
                                })
                              }
                              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                                u.isSuspended
                                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                                  : 'bg-red-700 text-white hover:bg-red-800'
                              }`}
                            >
                              {u.isSuspended ? 'Reactivate' : 'Suspend'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* E. APPLICATION MANAGEMENT */}
          {tab === 'applications' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={appStatusFilter}
                  onChange={(e) => setAppStatusFilter(e.target.value)}
                  className="h-10 px-3 rounded-md border border-slate-300 bg-white text-sm"
                >
                  <option value="all">All Application Statuses</option>
                  <option value="submitted">Submitted</option>
                  <option value="under_review">Under Review</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="interview">Interview</option>
                  <option value="hired">Hired</option>
                  <option value="rejected">Rejected</option>
                  <option value="withdrawn">Withdrawn</option>
                </select>
                <span className="text-xs font-semibold text-slate-700 tabular-nums">
                  {filteredApps.length} applications shown
                </span>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                    <tr>
                      <th className="px-4 py-3">Applicant</th>
                      <th className="px-4 py-3">Vacancy</th>
                      <th className="px-4 py-3">Employer</th>
                      <th className="px-4 py-3">District</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Submitted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredApps.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-600">
                          No applications found for this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredApps.map((a) => (
                        <tr key={a.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-semibold text-[#0a2240]">{a.applicantName}</td>
                          <td className="px-4 py-3 text-slate-800">{a.jobTitle}</td>
                          <td className="px-4 py-3 text-slate-700">{a.companyName}</td>
                          <td className="px-4 py-3 text-slate-700">{a.applicantLocation}</td>
                          <td className="px-4 py-3">
                            <StatusText status={a.status} />
                          </td>
                          <td className="px-4 py-3 text-right text-xs text-slate-600 tabular-nums">
                            {formatRelativeDate(a.createdAt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* F. EMPLOYER RECRUITMENT & CAMPAIGNS */}
          {tab === 'recruitment' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await adminSaveEmployerInvitation(
                      {
                        title: campTitle,
                        targetSector: campSector,
                        referralCode: campCode,
                        message: campMessage,
                        isActive: true,
                      },
                      user.email
                    );
                    setCampTitle('');
                    setCampCode('');
                    await loadAll();
                    onNotify('success', 'Employer recruitment campaign saved.');
                  } catch (err) {
                    onNotify(
                      'error',
                      err instanceof Error
                        ? err.message
                        : 'Could not save campaign. Run supabase/migrations_v2.sql first.'
                    );
                  }
                }}
                className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-[#1565d8]" />
                  <h2 className="font-display text-lg font-bold text-[#0a2240]">
                    Create Employer Invitation Campaign
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    required
                    placeholder="Campaign Title (e.g. Kampala Schools Drive)"
                    value={campTitle}
                    onChange={(e) => setCampTitle(e.target.value)}
                    className="h-10 px-3 rounded-md border border-slate-300 text-sm"
                  />
                  <input
                    required
                    placeholder="Target Sector (e.g. Schools & NGOs)"
                    value={campSector}
                    onChange={(e) => setCampSector(e.target.value)}
                    className="h-10 px-3 rounded-md border border-slate-300 text-sm"
                  />
                  <input
                    required
                    placeholder="Referral Code (e.g. schools-2026)"
                    value={campCode}
                    onChange={(e) => setCampCode(e.target.value)}
                    className="h-10 px-3 rounded-md border border-slate-300 font-mono text-sm"
                  />
                </div>
                <textarea
                  required
                  rows={3}
                  value={campMessage}
                  onChange={(e) => setCampMessage(e.target.value)}
                  className="w-full p-3 rounded-md border border-slate-300 text-sm"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] cursor-pointer"
                >
                  Save Campaign
                </button>
              </form>

              <div className="space-y-3">
                {invitations.length === 0 ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-700">
                    No saved recruitment campaigns yet. Create one above to track employer referrals.
                  </div>
                ) : (
                  invitations.map((camp) => {
                    const refUrl = `${baseOrigin}/?page=register-employer&ref=${encodeURIComponent(
                      camp.referralCode
                    )}`;
                    const refCount = employers.filter(
                      (e) => (e.referralCode || '').toLowerCase() === camp.referralCode.toLowerCase()
                    ).length;
                    const waUrl = `https://wa.me/?text=${encodeURIComponent(
                      `${camp.message}\n\nRegister here: ${refUrl}`
                    )}`;
                    return (
                      <div
                        key={camp.id}
                        className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <h3 className="font-display text-base font-bold text-[#0a2240]">
                            {camp.title}
                          </h3>
                          <p className="text-xs text-slate-700 tabular-nums">
                            {camp.targetSector} · Ref:{' '}
                            <span className="font-mono font-semibold">{camp.referralCode}</span> ·{' '}
                            <strong>{refCount}</strong> employer registrations
                          </p>
                          <p className="text-sm text-slate-800">{camp.message}</p>
                        </div>
                        <div className="flex flex-wrap gap-2 shrink-0">
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            WhatsApp
                          </a>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(refUrl);
                                onNotify('success', 'Referral link copied.');
                              } catch {
                                onNotify('info', refUrl);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0a2240] text-white text-xs font-semibold cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            Copy Link
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: `Delete campaign "${camp.title}"?`,
                                message: 'Existing employer registrations will keep their referral code.',
                                confirmLabel: 'Delete',
                                variant: 'danger',
                                onConfirm: async () => {
                                  await adminDeleteEmployerInvitation(camp.id, camp.title, user.email);
                                  await loadAll();
                                  onNotify('info', 'Campaign deleted.');
                                },
                              })
                            }
                            className="p-2 rounded-md border border-slate-300 text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* G. REPORTS & ANALYTICS */}
          {tab === 'analytics' && (
            <div className="space-y-6">
              <div className="flex items-center gap-2 text-[#0a2240]">
                <BarChart3 className="w-5 h-5 text-[#1565d8]" />
                <h2 className="font-display text-xl font-bold">
                  Platform Growth & Market Analytics (Live Database)
                </h2>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Registrations (24h)', value: analytics.usersToday },
                  { label: 'Registrations (7d)', value: analytics.usersWeek },
                  { label: 'Registrations (30d)', value: analytics.usersMonth },
                  { label: 'Employer Requests (30d)', value: analytics.employersMonth },
                  { label: 'Jobs Posted (7d)', value: analytics.jobsWeek },
                  { label: 'Jobs Posted (30d)', value: analytics.jobsMonth },
                  { label: 'Applications (7d)', value: analytics.appsWeek },
                  { label: 'Applications (30d)', value: analytics.appsMonth },
                ].map((m) => (
                  <div key={m.label} className="bg-white border border-slate-200 rounded-lg p-5">
                    <p className="text-xs font-semibold text-slate-600">{m.label}</p>
                    <p className="mt-1 font-display text-2xl font-bold text-[#0a2240] tabular-nums">
                      {m.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
                  <h3 className="font-display text-base font-bold text-[#0a2240]">
                    Most Popular Job Categories
                  </h3>
                  {analytics.topCategories.length === 0 ? (
                    <p className="text-sm text-slate-600">No job data available yet.</p>
                  ) : (
                    analytics.topCategories.map(([cat, count]) => (
                      <div key={cat} className="grid grid-cols-12 items-center gap-3 text-xs">
                        <span className="col-span-5 font-semibold text-slate-800 truncate">{cat}</span>
                        <div className="col-span-5 h-3 bg-slate-100 rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-[#1565d8]"
                            style={{
                              width: `${Math.round(
                                (count / Math.max(1, analytics.topCategories[0][1])) * 100
                              )}%`,
                            }}
                          />
                        </div>
                        <span className="col-span-2 text-right font-mono font-bold tabular-nums">
                          {count}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
                  <h3 className="font-display text-base font-bold text-[#0a2240]">
                    Most Active Ugandan Districts
                  </h3>
                  {analytics.topLocations.length === 0 ? (
                    <p className="text-sm text-slate-600">No district data available yet.</p>
                  ) : (
                    analytics.topLocations.map(([loc, count]) => (
                      <div key={loc} className="grid grid-cols-12 items-center gap-3 text-xs">
                        <span className="col-span-5 font-semibold text-slate-800 truncate">{loc}</span>
                        <div className="col-span-5 h-3 bg-slate-100 rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-[#0a2240]"
                            style={{
                              width: `${Math.round(
                                (count / Math.max(1, analytics.topLocations[0][1])) * 100
                              )}%`,
                            }}
                          />
                        </div>
                        <span className="col-span-2 text-right font-mono font-bold tabular-nums">
                          {count}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* REPORTS (FRAUD & ABUSE) */}
          {tab === 'reports' && (
            <div className="space-y-4">
              {reports.length === 0 ? (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-700">
                  No fraud or abuse reports submitted.
                </div>
              ) : (
                reports.map((rep) => (
                  <article key={rep.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div>
                        <StatusText status={rep.status} />
                        <h3 className="mt-1 font-display text-base font-bold text-[#0a2240]">
                          {rep.jobTitle}
                        </h3>
                        <p className="text-xs font-semibold text-red-700">
                          Reason: {rep.reason.replace(/_/g, ' ')} · {formatRelativeDate(rep.createdAt)}
                        </p>
                        <p className="mt-2 text-sm text-slate-800">{rep.details}</p>
                      </div>
                      <div className="flex flex-wrap gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateReport(rep.id, 'investigating', 'Under review.');
                            await loadAll();
                            onNotify('info', 'Report marked investigating.');
                          }}
                          className="px-3.5 py-2 rounded-md border border-slate-300 text-xs font-semibold text-[#0a2240] cursor-pointer"
                        >
                          Investigate
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateReport(rep.id, 'resolved', 'Action taken.');
                            await loadAll();
                            onNotify('success', 'Report resolved.');
                          }}
                          className="px-3.5 py-2 rounded-md bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          Resolve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateReport(rep.id, 'dismissed', 'Reviewed and cleared.');
                            await loadAll();
                            onNotify('info', 'Report dismissed.');
                          }}
                          className="px-3.5 py-2 rounded-md bg-slate-200 text-xs font-semibold text-slate-800 cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {/* H. PLATFORM SETTINGS & CATEGORIES */}
          {tab === 'settings' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSaveSettings}
                className="bg-white border border-slate-200 rounded-lg p-6 space-y-5"
              >
                <div className="flex items-center gap-2">
                  <Settings className="w-5 h-5 text-[#1565d8]" />
                  <h2 className="font-display text-lg font-bold text-[#0a2240]">
                    Platform Settings (Stored in Supabase)
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">App Name</label>
                    <input
                      value={settings.appName}
                      onChange={(e) => setSettings({ ...settings, appName: e.target.value })}
                      className="w-full h-10 px-3 rounded-md border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">Slogan</label>
                    <input
                      value={settings.slogan}
                      onChange={(e) => setSettings({ ...settings, slogan: e.target.value })}
                      className="w-full h-10 px-3 rounded-md border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Official Contact Email
                    </label>
                    <input
                      type="email"
                      value={settings.contactEmail}
                      onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                      placeholder="amuzahpromax@gmail.com"
                      className="w-full h-10 px-3 rounded-md border border-slate-300 text-sm"
                    />
                    {getSafeMailtoHref(settings.contactEmail) && (
                      <p className="mt-1 text-[11px] text-slate-600">
                        Link:{' '}
                        <a
                          href={getSafeMailtoHref(settings.contactEmail)}
                          className="text-[#1565d8] hover:underline font-mono"
                        >
                          {getSafeMailtoHref(settings.contactEmail)}
                        </a>
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">
                      Contact Phone / WhatsApp Number
                    </label>
                    <input
                      value={settings.contactPhone}
                      onChange={(e) => setSettings({ ...settings, contactPhone: e.target.value })}
                      placeholder="+256 743 938 194"
                      className="w-full h-10 px-3 rounded-md border border-slate-300 text-sm"
                    />
                    {getSafeWhatsAppHref(settings.contactPhone) && (
                      <p className="mt-1 text-[11px] text-slate-600">
                        WhatsApp:{' '}
                        <a
                          href={getSafeWhatsAppHref(settings.contactPhone)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-700 hover:underline font-mono"
                        >
                          {getSafeWhatsAppHref(settings.contactPhone)}
                        </a>
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">Terms URL (optional)</label>
                    <input
                      type="url"
                      value={settings.termsUrl}
                      onChange={(e) => setSettings({ ...settings, termsUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full h-10 px-3 rounded-md border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 mb-1">Privacy URL (optional)</label>
                    <input
                      type="url"
                      value={settings.privacyUrl}
                      onChange={(e) => setSettings({ ...settings, privacyUrl: e.target.value })}
                      placeholder="https://..."
                      className="w-full h-10 px-3 rounded-md border border-slate-300 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">Homepage Announcement (leave blank to hide)</label>
                  <input
                    value={settings.homepageAnnouncement}
                    onChange={(e) => setSettings({ ...settings, homepageAnnouncement: e.target.value })}
                    placeholder="e.g. Free employer registration is open nationwide!"
                    className="w-full h-10 px-3 rounded-md border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">Maintenance Announcement (amber banner when set)</label>
                  <input
                    value={settings.maintenanceAnnouncement}
                    onChange={(e) => setSettings({ ...settings, maintenanceAnnouncement: e.target.value })}
                    placeholder="e.g. Scheduled update Sunday 2:00 AM EAT"
                    className="w-full h-10 px-3 rounded-md border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">About Us Copy</label>
                  <textarea
                    rows={3}
                    value={settings.aboutText}
                    onChange={(e) => setSettings({ ...settings, aboutText: e.target.value })}
                    className="w-full p-3 rounded-md border border-slate-300 text-sm"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <p className="text-xs text-slate-600">
                    Supported Uganda districts built in: <strong>{ALL_UGANDA_DISTRICTS.length}</strong> locations
                  </p>
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="px-6 py-2.5 rounded-md bg-[#0a2240] text-white text-sm font-semibold hover:bg-[#11325c] disabled:opacity-60 cursor-pointer"
                  >
                    {savingSettings ? 'Saving...' : 'Save Settings'}
                  </button>
                </div>
              </form>

              {/* Categories management */}
              <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#0a2240]">
                  Manage Job Categories ({categories.length})
                </h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (catName.trim().length < 2) return;
                    await adminSaveCategory({
                      name: catName,
                      description: catDesc,
                      isActive: true,
                      order: categories.length + 1,
                    });
                    setCatName('');
                    setCatDesc('');
                    await loadAll();
                    await onDataChanged();
                    onNotify('success', 'Category added.');
                  }}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3"
                >
                  <input
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Category name"
                    className="md:col-span-4 h-10 px-3 rounded-md border border-slate-300 text-sm"
                  />
                  <input
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    placeholder="Short category summary"
                    className="md:col-span-6 h-10 px-3 rounded-md border border-slate-300 text-sm"
                  />
                  <button
                    type="submit"
                    className="md:col-span-2 h-10 rounded-md bg-[#1565d8] text-white text-sm font-semibold cursor-pointer"
                  >
                    Add
                  </button>
                </form>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="border border-slate-200 rounded-md p-3.5 flex items-start justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-sm text-[#0a2240]">{cat.name}</p>
                        <p className="text-xs text-slate-600 mt-0.5">{cat.description}</p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Delete ${cat.name}`}
                        onClick={async () => {
                          await adminDeleteCategory(cat.id);
                          await loadAll();
                          await onDataChanged();
                          onNotify('info', `Deleted ${cat.name}.`);
                        }}
                        className="text-slate-500 hover:text-red-700 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* I. ACTIVITY LOG */}
          {tab === 'logs' && (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
                <Activity className="w-5 h-5 text-[#1565d8]" />
                <h2 className="font-display text-lg font-bold text-[#0a2240]">
                  Protected Administrator Activity Log
                </h2>
              </div>
              {logs.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-700">
                  No administrative log entries recorded yet. Ensure{' '}
                  <code className="font-mono text-xs">supabase/migrations_v2.sql</code> has been run
                  in your Supabase SQL Editor.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {logs.map((entry) => (
                    <div key={entry.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#0a2240]">{entry.action}</p>
                        <p className="text-xs text-slate-600">
                          {entry.actorEmail || 'Administrator'} · {entry.targetType} · {entry.details}
                        </p>
                      </div>
                      <span className="text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatRelativeDate(entry.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* J. MONETISATION & ADS */}
          {tab === 'monetisation' && (
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-5 flex items-start gap-3">
                <FileText className="w-5 h-5 text-[#1565d8] shrink-0 mt-0.5" />
                <div className="text-sm text-[#0a2240] space-y-1">
                  <p className="font-bold">Free Launch Pilot Active — Payments Not Enabled</p>
                  <p className="text-slate-800">
                    Employer registration and basic job posting are free during launch. Future
                    packages (Featured Job Ads, Sponsored Listings, Employer Subscriptions,
                    Recruitment Promotion Packages) remain inactive until a real payment provider
                    (e.g. Mobile Money / Flutterwave / Pesapal) and server-side webhook verification
                    are configured. No payments are ever simulated.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-[#0a2240]">
                    Employer Plans (Manual Allocation)
                  </h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await adminCreateSubscription({
                        employerId: subEmployerId.trim(),
                        planTier: subTier,
                        status: 'active',
                        maxActiveJobs: subMaxJobs,
                        expiresAt: subExpires,
                      });
                      setSubEmployerId('');
                      await loadAll();
                      onNotify('success', 'Employer plan saved.');
                    }}
                    className="grid grid-cols-2 gap-2.5"
                  >
                    <input
                      required
                      placeholder="Employer User UID"
                      value={subEmployerId}
                      onChange={(e) => setSubEmployerId(e.target.value)}
                      className="col-span-2 h-10 px-3 rounded-md border border-slate-300 text-sm"
                    />
                    <select
                      value={subTier}
                      onChange={(e) => setSubTier(e.target.value as PlanTier)}
                      className="h-10 px-3 rounded-md border border-slate-300 text-sm bg-white"
                    >
                      <option value="free_pilot">Free Pilot</option>
                      <option value="standard">Standard (Planned)</option>
                      <option value="enterprise">Enterprise (Planned)</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={subMaxJobs}
                      onChange={(e) => setSubMaxJobs(Number(e.target.value))}
                      className="h-10 px-3 rounded-md border border-slate-300 text-sm tabular-nums"
                    />
                    <input
                      type="date"
                      value={subExpires}
                      onChange={(e) => setSubExpires(e.target.value)}
                      className="col-span-2 h-10 px-3 rounded-md border border-slate-300 text-sm"
                    />
                    <button
                      type="submit"
                      className="col-span-2 h-10 rounded-md bg-[#0a2240] text-white text-sm font-semibold cursor-pointer"
                    >
                      Assign Plan
                    </button>
                  </form>
                  <div className="divide-y divide-slate-100 text-xs">
                    {subscriptions.map((s) => (
                      <div key={s.id} className="py-2 flex justify-between gap-2">
                        <span className="font-mono text-slate-700 truncate">{s.employerId}</span>
                        <span className="font-semibold text-[#0a2240] capitalize">
                          {s.planTier.replace('_', ' ')} ({s.maxActiveJobs} jobs)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-[#0a2240]">
                    Fee Waiver / Future Billing Ledger
                  </h2>
                  <p className="text-xs text-slate-600">
                    Logs free pilot waivers only (UGX 0). Real charge verification requires a
                    backend payment webhook.
                  </p>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await adminCreatePayment({
                        userId: payUserId.trim(),
                        planName: payPlan,
                        amount: 0,
                        currency: 'UGX',
                        status: 'waived',
                        reference: payRef || `WAIVER-${Date.now()}`,
                        notes: 'Free launch pilot waiver',
                      });
                      setPayUserId('');
                      setPayRef('');
                      await loadAll();
                      onNotify('success', 'Free pilot waiver logged.');
                    }}
                    className="grid grid-cols-2 gap-2.5"
                  >
                    <input
                      required
                      placeholder="Employer User UID"
                      value={payUserId}
                      onChange={(e) => setPayUserId(e.target.value)}
                      className="col-span-2 h-10 px-3 rounded-md border border-slate-300 text-sm"
                    />
                    <input
                      value={payPlan}
                      onChange={(e) => setPayPlan(e.target.value)}
                      placeholder="Package Name"
                      className="h-10 px-3 rounded-md border border-slate-300 text-sm"
                    />
                    <input
                      value={payRef}
                      onChange={(e) => setPayRef(e.target.value)}
                      placeholder="Reference (optional)"
                      className="h-10 px-3 rounded-md border border-slate-300 text-sm"
                    />
                    <button
                      type="submit"
                      className="col-span-2 h-10 rounded-md bg-[#1565d8] text-white text-sm font-semibold cursor-pointer"
                    >
                      Log Free Waiver (UGX 0)
                    </button>
                  </form>
                  <div className="divide-y divide-slate-100 text-xs">
                    {payments.map((p) => (
                      <div key={p.id} className="py-2 flex justify-between gap-2">
                        <span className="text-slate-800 truncate">{p.planName}</span>
                        <span className="font-mono font-semibold text-slate-700 capitalize">
                          {p.status} · {p.currency} {p.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Advertisements manager */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await adminCreateAdvertisement({
                    title: adTitle,
                    sponsorName: adSponsor,
                    description: adDesc,
                    ctaLabel: adCta,
                    targetUrl: adUrl,
                    placement: adPlacement,
                    isActive: true,
                  });
                  setAdTitle('');
                  setAdSponsor('');
                  setAdDesc('');
                  setAdUrl('');
                  await loadAll();
                  await onDataChanged();
                  onNotify('success', 'Advertisement slot created.');
                }}
                className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
              >
                <h2 className="font-display text-lg font-bold text-[#0a2240]">
                  Advertising Placements ({ads.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <input required placeholder="Headline" value={adTitle} onChange={(e) => setAdTitle(e.target.value)} className="h-10 px-3 rounded-md border border-slate-300 text-sm" />
                  <input required placeholder="Sponsor Name" value={adSponsor} onChange={(e) => setAdSponsor(e.target.value)} className="h-10 px-3 rounded-md border border-slate-300 text-sm" />
                  <select value={adPlacement} onChange={(e) => setAdPlacement(e.target.value as AdPlacement)} className="h-10 px-3 rounded-md border border-slate-300 text-sm bg-white">
                    <option value="home_banner">Homepage Banner</option>
                    <option value="browse_sidebar">Browse Jobs Sidebar</option>
                    <option value="career_banner">Career Advice Banner</option>
                  </select>
                  <input placeholder="Target URL (https://...)" value={adUrl} onChange={(e) => setAdUrl(e.target.value)} className="h-10 px-3 rounded-md border border-slate-300 text-sm" />
                  <input placeholder="Button Label" value={adCta} onChange={(e) => setAdCta(e.target.value)} className="h-10 px-3 rounded-md border border-slate-300 text-sm" />
                  <input placeholder="Short Description" value={adDesc} onChange={(e) => setAdDesc(e.target.value)} className="h-10 px-3 rounded-md border border-slate-300 text-sm" />
                </div>
                <button type="submit" className="px-5 py-2.5 rounded-md bg-[#0a2240] text-white text-sm font-semibold cursor-pointer">
                  Publish Ad Slot
                </button>
                <div className="divide-y divide-slate-100 pt-2">
                  {ads.map((ad) => (
                    <div key={ad.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                      <div>
                        <p className="font-semibold text-[#0a2240]">{ad.title}</p>
                        <p className="text-xs text-slate-600">{ad.sponsorName} · {ad.placement.replace(/_/g, ' ')}</p>
                      </div>
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminToggleAdvertisement(ad.id, !ad.isActive);
                            await loadAll();
                            await onDataChanged();
                          }}
                          className="text-xs font-semibold text-[#1565d8] hover:underline cursor-pointer"
                        >
                          {ad.isActive ? 'Pause' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminDeleteAdvertisement(ad.id);
                            await loadAll();
                            await onDataChanged();
                          }}
                          className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </form>
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        variant={confirmState?.variant || 'danger'}
        busy={confirmBusy}
        onConfirm={runConfirmAction}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
