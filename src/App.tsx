import { useCallback, useEffect, useMemo, useState } from 'react';
import { Wrench } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { Toast, ToastMessage, ToastType } from './components/Toast';
import { HomePage } from './pages/HomePage';
import { BrowseJobsPage } from './pages/BrowseJobsPage';
import { JobDetailsPage } from './pages/JobDetailsPage';
import { AuthPage } from './pages/AuthPage';
import { SeekerDashboardPage } from './pages/SeekerDashboardPage';
import { EmployerDashboardPage } from './pages/EmployerDashboardPage';
import { EmployerRegistrationPage } from './pages/EmployerRegistrationPage';
import { InviteEmployerPage } from './pages/InviteEmployerPage';
import { PostJobPage } from './pages/PostJobPage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { SavedJobsPage } from './pages/SavedJobsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { MessagesPage } from './pages/MessagesPage';
import { SettingsPage } from './pages/SettingsPage';
import { SupportPage } from './pages/SupportPage';
import { CareerAdvicePage } from './pages/CareerAdvicePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import {
  getJobById,
  getPlatformSettings,
  listActiveAdvertisements,
  listApprovedJobs,
  listCategories,
  listSavedJobs,
  removeSavedJob,
  saveJobForUser,
} from './lib/db';
import {
  Advertisement,
  AppPage,
  Category,
  DEFAULT_PLATFORM_SETTINGS,
  Job,
  MessageThreadTarget,
  PlatformSettings,
  SavedJob,
} from './types';

const REF_STORAGE_KEY = 'promax_employer_ref';

function parseInitialParams(): { initialPage: AppPage; initialRef: string } {
  if (typeof window === 'undefined') {
    return { initialPage: 'home', initialRef: '' };
  }
  const params = new URLSearchParams(window.location.search);
  const rawRef = (params.get('ref') || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  let storedRef = '';
  try {
    storedRef = window.sessionStorage.getItem(REF_STORAGE_KEY) || '';
    if (rawRef) {
      window.sessionStorage.setItem(REF_STORAGE_KEY, rawRef);
    }
  } catch {
    // ignore storage errors
  }

  const rawPage = (params.get('page') || '').trim().toLowerCase();
  const pageMap: Record<string, AppPage> = {
    home: 'home',
    browse: 'browse',
    'auth-seeker': 'auth-seeker',
    'auth-employer': 'auth-employer',
    'register-employer': 'auth-employer',
    'invite-employer': 'invite-employer',
    invite: 'invite-employer',
    'career-advice': 'career-advice',
    'post-job': 'post-job',
    'employer-dashboard': 'employer-dashboard',
    'seeker-dashboard': 'seeker-dashboard',
    applications: 'applications',
    'saved-jobs': 'saved-jobs',
    notifications: 'notifications',
    messages: 'messages',
    settings: 'settings',
    support: 'support',
  };

  return {
    initialPage: pageMap[rawPage] || 'home',
    initialRef: rawRef || storedRef,
  };
}

function AppShell() {
  const {
    user,
    isSuspended,
    authReady,
    isRecoveryMode,
    passwordResetSuccess,
    authLinkState,
    pendingOAuthRedirect,
    clearPendingOAuthRedirect,
    configError,
  } = useAuth();
  const [{ initialPage, initialRef }] = useState(() => parseInitialParams());
  const [page, setPage] = useState<AppPage>(initialPage);
  const [referralCode] = useState<string>(initialRef);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [messageTarget, setMessageTarget] = useState<MessageThreadTarget | null>(null);
  const [searchFilters, setSearchFilters] = useState({ keyword: '', category: '', location: '' });
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((type: ToastType, text: string) => {
    const id = Date.now();
    setToast({ id, type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4500);
  }, []);

  const loadPublicData = useCallback(async () => {
    setLoadingJobs(true);
    try {
      const [approvedJobs, cats, activeAds, settings] = await Promise.all([
        listApprovedJobs(100).catch(() => []),
        listCategories().catch(() => []),
        listActiveAdvertisements().catch(() => []),
        getPlatformSettings().catch(() => DEFAULT_PLATFORM_SETTINGS),
      ]);
      setJobs(approvedJobs);
      setCategories(cats);
      setAds(activeAds);
      setPlatformSettings(settings);
    } finally {
      setLoadingJobs(false);
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    if (
      isRecoveryMode ||
      passwordResetSuccess ||
      authLinkState.status === 'verifying' ||
      authLinkState.status === 'verified' ||
      authLinkState.status === 'error'
    ) {
      setPage('auth-seeker');
    }
  }, [isRecoveryMode, passwordResetSuccess, authLinkState.status]);

  useEffect(() => {
    if (!authReady || !pendingOAuthRedirect) return;
    if (pendingOAuthRedirect.isSuspended) {
      notify('error', 'Your account is suspended. Please contact support for assistance.');
      setPage('support');
    } else {
      notify('success', 'Signed in with Google successfully.');
      if (pendingOAuthRedirect.role === 'admin') {
        setPage('admin-dashboard');
      } else if (pendingOAuthRedirect.role === 'employer') {
        setPage('employer-dashboard');
      } else {
        setPage('seeker-dashboard');
      }
    }
    clearPendingOAuthRedirect();
  }, [authReady, pendingOAuthRedirect, clearPendingOAuthRedirect, notify]);

  useEffect(() => {
    if (!authReady || !user || isSuspended) {
      setSavedJobs([]);
      return;
    }
    listSavedJobs(user.uid)
      .then(setSavedJobs)
      .catch(() => setSavedJobs([]));
  }, [authReady, user, isSuspended]);

  const savedJobIds = useMemo(() => new Set(savedJobs.map((s) => s.jobId)), [savedJobs]);

  const navigate = useCallback((nextPage: AppPage) => {
    if (nextPage !== 'post-job') setEditingJob(null);
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSearch = (filters: { keyword: string; category: string; location: string }) => {
    setSearchFilters(filters);
    navigate('browse');
  };

  const handleSelectJob = (job: Job) => {
    setSelectedJob(job);
    navigate('job-detail');
  };

  const handleOpenSavedJob = async (jobId: string) => {
    const inMemory = jobs.find((j) => j.id === jobId);
    if (inMemory) {
      handleSelectJob(inMemory);
      return;
    }
    try {
      const loaded = await getJobById(jobId);
      if (loaded) {
        handleSelectJob(loaded);
      } else {
        notify('info', 'This vacancy is no longer available.');
      }
    } catch {
      notify('error', 'Could not open this vacancy.');
    }
  };

  const handleToggleSave = async (job: Job) => {
    if (!user) {
      notify('info', 'Please sign in to save jobs.');
      navigate('auth-seeker');
      return;
    }
    if (isSuspended) {
      notify('error', 'Your account is suspended and cannot save jobs.');
      return;
    }
    try {
      if (savedJobIds.has(job.id)) {
        await removeSavedJob(user.uid, job.id);
        setSavedJobs((prev) => prev.filter((s) => s.jobId !== job.id));
        notify('info', 'Removed from saved jobs.');
      } else {
        await saveJobForUser(user.uid, job);
        const refreshed = await listSavedJobs(user.uid);
        setSavedJobs(refreshed);
        notify('success', 'Saved to your bookmarked jobs.');
      }
    } catch {
      notify('error', 'Could not update saved jobs.');
    }
  };

  const handleRemoveSaved = async (jobId: string) => {
    if (!user) return;
    if (isSuspended) {
      notify('error', 'Your account is suspended and cannot modify saved jobs.');
      return;
    }
    try {
      await removeSavedJob(user.uid, jobId);
      setSavedJobs((prev) => prev.filter((s) => s.jobId !== jobId));
      notify('info', 'Removed from saved jobs.');
    } catch {
      notify('error', 'Could not remove saved job.');
    }
  };

  const handleEditJob = (job: Job) => {
    setEditingJob(job);
    setPage('post-job');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMessageUser = useCallback((target: MessageThreadTarget) => {
    setMessageTarget(target);
    setPage('messages');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="font-display text-lg font-extrabold text-[#0a2240] tracking-tight">
            PROMAX JOBS <span className="text-[#1565d8]">UGANDA</span>
          </p>
          <p className="text-sm text-slate-600">Loading platform...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Navbar currentPage={page} onNavigate={navigate} />

      {platformSettings.maintenanceAnnouncement && (
        <div className="bg-amber-50 border-b border-amber-300 px-4 py-2.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-medium text-amber-950">
          <Wrench className="w-4 h-4 text-amber-700 shrink-0" />
          <span>{platformSettings.maintenanceAnnouncement}</span>
        </div>
      )}

      {configError && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs font-medium text-amber-900">
          {configError}
        </div>
      )}

      {user && isSuspended && (
        <div className="bg-red-50 border-b border-red-300 px-4 py-3 text-center text-xs sm:text-sm font-semibold text-red-900">
          Your account has been suspended by an administrator. Job applications, job posting,
          messaging, and profile changes are disabled. Contact support if you believe this is an error.
        </div>
      )}

      <main className="flex-1">
        {page === 'home' && (
          <HomePage
            jobs={jobs}
            categories={categories}
            ads={ads}
            settings={platformSettings}
            savedJobIds={savedJobIds}
            loading={loadingJobs}
            onSearch={handleSearch}
            onSelectJob={handleSelectJob}
            onToggleSave={handleToggleSave}
            onNavigate={navigate}
          />
        )}

        {page === 'browse' && (
          <BrowseJobsPage
            key={`${searchFilters.keyword}-${searchFilters.category}-${searchFilters.location}`}
            jobs={jobs}
            categories={categories}
            ads={ads}
            savedJobIds={savedJobIds}
            loading={loadingJobs}
            initialKeyword={searchFilters.keyword}
            initialCategory={searchFilters.category}
            initialLocation={searchFilters.location}
            onSelectJob={handleSelectJob}
            onToggleSave={handleToggleSave}
          />
        )}

        {page === 'job-detail' && selectedJob && (
          <JobDetailsPage
            job={selectedJob}
            isSaved={savedJobIds.has(selectedJob.id)}
            onToggleSave={handleToggleSave}
            onBack={() => navigate('browse')}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}

        {page === 'auth-seeker' && (
          <AuthPage initialRole="job_seeker" onNavigate={navigate} onNotify={notify} />
        )}

        {page === 'auth-employer' &&
          (user ? (
            <EmployerRegistrationPage
              referralCode={referralCode}
              onNavigate={navigate}
              onNotify={notify}
            />
          ) : (
            <AuthPage initialRole="employer" onNavigate={navigate} onNotify={notify} />
          ))}

        {page === 'invite-employer' && (
          <InviteEmployerPage onNavigate={navigate} onNotify={notify} />
        )}

        {page === 'seeker-dashboard' && (
          <SeekerDashboardPage
            savedCount={savedJobs.length}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}

        {page === 'employer-dashboard' && (
          <EmployerDashboardPage
            onNavigate={navigate}
            onEditJob={handleEditJob}
            onMessageUser={handleMessageUser}
            onNotify={notify}
          />
        )}

        {page === 'post-job' && (
          <PostJobPage
            categories={categories}
            editingJob={editingJob}
            onDone={navigate}
            onNotify={notify}
          />
        )}

        {page === 'applications' && (
          <ApplicationsPage
            onMessageUser={handleMessageUser}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}

        {page === 'saved-jobs' && (
          <SavedJobsPage
            savedJobs={savedJobs}
            onOpenSavedJob={handleOpenSavedJob}
            onRemoveSaved={handleRemoveSaved}
            onNavigate={navigate}
          />
        )}

        {page === 'notifications' && (
          <NotificationsPage onNavigate={navigate} onNotify={notify} />
        )}

        {page === 'messages' && (
          <MessagesPage
            initialTarget={messageTarget}
            onClearTarget={() => setMessageTarget(null)}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}

        {page === 'settings' && (
          <SettingsPage onNavigate={navigate} onNotify={notify} />
        )}

        {page === 'support' && (
          <SupportPage settings={platformSettings} onNavigate={navigate} />
        )}

        {page === 'career-advice' && (
          <CareerAdvicePage ads={ads} onNavigate={navigate} />
        )}

        {page === 'admin-dashboard' && (
          <AdminDashboardPage
            onDataChanged={loadPublicData}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}
      </main>

      <Footer settings={platformSettings} onNavigate={navigate} />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
