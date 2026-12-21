import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, MessageSquare, Plus, Send, Share2 } from 'lucide-react';
import {
  AppNotification,
  AppPage,
  Application,
  ApplicationStatus,
  Job,
  MessageThreadTarget,
} from '../types';
import { useAuth } from '../context/AuthContext';
import {
  closeJobByEmployer,
  deleteJobByEmployer,
  listEmployerApplications,
  listEmployerJobs,
  listUserNotifications,
  markNotificationRead,
  saveEmployerProfile,
  submitDraftJobForReview,
  updateApplicationByEmployer,
} from '../lib/db';
import { getCvSignedUrl } from '../lib/supabase';
import { EMPLOYER_BUSINESS_CATEGORIES } from '../data/ugandaDistricts';
import { formatDateShort, formatRelativeDate, isValidEmail, isValidUrlOrEmpty } from '../lib/validators';
import { StatusText } from '../components/StatusText';
import { DistrictSelect } from '../components/DistrictSelect';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { AppIcon } from '../components/AppIcon';

interface EmployerDashboardPageProps {
  onNavigate: (page: AppPage) => void;
  onEditJob: (job: Job) => void;
  onMessageUser?: (target: MessageThreadTarget) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function EmployerDashboardPage({
  onNavigate,
  onEditJob,
  onMessageUser,
  onNotify,
}: EmployerDashboardPageProps) {
  const { user, account, isSuspended, employerProfile, refreshAccountData } = useAuth();
  const [tab, setTab] = useState<'vacancies' | 'applicants' | 'verification' | 'notifications'>(
    employerProfile ? 'vacancies' : 'verification'
  );
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [filterJobId, setFilterJobId] = useState('');

  // Verification form
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState<string>(EMPLOYER_BUSINESS_CATEGORIES[0]);
  const [contactName, setContactName] = useState('');
  const [location, setLocation] = useState('Kampala');
  const [address, setAddress] = useState('');
  const [website, setWebsite] = useState('');
  const [businessRegNumber, setBusinessRegNumber] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [description, setDescription] = useState('');
  const [savingCompany, setSavingCompany] = useState(false);
  const [companyError, setCompanyError] = useState('');
  const [confirmCloseJob, setConfirmCloseJob] = useState<Job | null>(null);
  const [confirmDeleteJob, setConfirmDeleteJob] = useState<Job | null>(null);
  const [downloadingCvId, setDownloadingCvId] = useState<string | null>(null);

  const loadEmployerData = useCallback(async () => {
    if (!user || isSuspended) return;
    try {
      const [j, a, n] = await Promise.all([
        listEmployerJobs(user.uid).catch(() => []),
        listEmployerApplications(user.uid).catch(() => []),
        listUserNotifications(user.uid).catch(() => []),
      ]);
      setJobs(j);
      setApplications(a);
      setNotifications(n);
    } catch {
      // handled per promise
    }
  }, [user, isSuspended]);

  useEffect(() => {
    loadEmployerData();
  }, [loadEmployerData]);

  useEffect(() => {
    if (employerProfile) {
      setCompanyName(employerProfile.companyName);
      setIndustry(employerProfile.industry || EMPLOYER_BUSINESS_CATEGORIES[0]);
      setContactName(employerProfile.contactName || account?.displayName || user?.displayName || '');
      setLocation(employerProfile.location);
      setAddress(employerProfile.address);
      setWebsite(employerProfile.website);
      setBusinessRegNumber(employerProfile.businessRegNumber);
      setContactEmail(employerProfile.contactEmail);
      setContactPhone(employerProfile.contactPhone);
      setDescription(employerProfile.description);
    } else if (user) {
      setContactName(account?.displayName || user.displayName || '');
      setContactEmail(account?.email || user.email || '');
      setTab('verification');
    }
  }, [employerProfile, user, account]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0a2240]">Employer Dashboard</h1>
        <p className="mt-2 text-sm text-slate-600">Sign in to verify your business, post jobs, and shortlist candidates.</p>
        <button
          type="button"
          onClick={() => onNavigate('auth-employer')}
          className="mt-5 px-5 py-2.5 rounded-lg bg-[#1565d8] text-white text-sm font-semibold cursor-pointer"
        >
          Employer Sign In
        </button>
      </div>
    );
  }

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setCompanyError('');
    if (isSuspended) return setCompanyError('Your account is suspended and cannot update business details.');
    if (companyName.trim().length < 2) return setCompanyError('Please enter your company name.');
    if (!isValidEmail(contactEmail)) return setCompanyError('Enter a valid contact email address.');
    if (!isValidUrlOrEmpty(website)) return setCompanyError('Website must start with https:// or http://');

    setSavingCompany(true);
    try {
      await saveEmployerProfile(
        user.uid,
        {
          companyName,
          industry,
          contactName: contactName || account?.displayName || user.displayName || '',
          location,
          address,
          website,
          businessRegNumber,
          contactEmail,
          contactPhone,
          description,
        },
        employerProfile
      );
      await refreshAccountData();
      onNotify(
        'success',
        employerProfile?.verificationStatus === 'approved'
          ? 'Organization details updated.'
          : 'Verification request submitted for administrator review.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save organization details. Please try again.';
      setCompanyError(msg);
      console.error(err);
    } finally {
      setSavingCompany(false);
    }
  };

  const handleCloseJob = async (jobId: string) => {
    if (isSuspended) {
      setConfirmCloseJob(null);
      onNotify('error', 'Your account is suspended.');
      return;
    }
    try {
      await closeJobByEmployer(jobId);
      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, status: 'closed' } : j)));
      setConfirmCloseJob(null);
      onNotify('info', 'Vacancy closed.');
    } catch {
      onNotify('error', 'Could not close vacancy.');
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    if (!user) return;
    if (isSuspended) {
      setConfirmDeleteJob(null);
      onNotify('error', 'Your account is suspended.');
      return;
    }
    try {
      await deleteJobByEmployer(jobId, user.uid);
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      setConfirmDeleteJob(null);
      onNotify('success', 'Vacancy deleted permanently.');
    } catch (err) {
      setConfirmDeleteJob(null);
      onNotify(
        'error',
        err instanceof Error
          ? err.message
          : 'Could not delete vacancy. Ensure migrations_v3.sql has been applied.'
      );
    }
  };

  const handlePublishDraft = async (jobId: string) => {
    if (isSuspended) {
      onNotify('error', 'Your account is suspended.');
      return;
    }
    try {
      await submitDraftJobForReview(jobId);
      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, status: 'pending' } : j)));
      onNotify('success', 'Draft submitted for administrator review.');
    } catch {
      onNotify('error', 'Could not submit draft vacancy.');
    }
  };

  const handleUpdateApplicationStatus = async (
    app: Application,
    nextStatus: ApplicationStatus
  ) => {
    if (isSuspended) {
      onNotify('error', 'Your account is suspended.');
      return;
    }
    try {
      await updateApplicationByEmployer(app.id, nextStatus);
      setApplications((prev) =>
        prev.map((a) => (a.id === app.id ? { ...a, status: nextStatus } : a))
      );
      onNotify('success', `Candidate status updated to ${nextStatus.replace('_', ' ')}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not update application status.');
    }
  };

  const visibleApps = filterJobId
    ? applications.filter((a) => a.jobId === filterJobId)
    : applications;

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const approvedJobsCount = jobs.filter((j) => j.status === 'approved').length;
  const shortlistedCount = applications.filter((a) =>
    ['shortlisted', 'interview', 'hired'].includes(a.status)
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0a2240] tracking-tight">
            Employer Dashboard
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <span>{employerProfile?.companyName || 'Complete verification to post vacancies'}</span>
            {employerProfile && <StatusText status={employerProfile.verificationStatus} />}
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('invite-employer')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md bg-[#0a2240] text-white text-sm font-semibold hover:bg-[#11325c] whitespace-nowrap cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            Invite Employer
          </button>
          <button
            type="button"
            onClick={() => onNavigate('post-job')}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Post a Job
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-600">Total Vacancies</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#0a2240] tabular-nums">{jobs.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-600">Published Live</p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">{approvedJobsCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-600">Drafts</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-800 tabular-nums">
            {jobs.filter((j) => j.status === 'draft').length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-600">Applicants</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#0a2240] tabular-nums">{applications.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-600">Shortlisted / Hired</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#1565d8] tabular-nums">{shortlistedCount}</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 rounded-lg w-fit border border-slate-200">
        {(
          [
            ['vacancies', `Vacancies (${jobs.length})`, 'jobs'],
            ['applicants', `Applicants (${applications.length})`, 'applications'],
            ['verification', 'Business Verification', 'verification'],
            ['notifications', `Alerts (${unreadCount})`, 'notifications'],
          ] as const
        ).map(([key, label, iconName]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3.5 py-2 rounded-md text-sm font-semibold whitespace-nowrap cursor-pointer inline-flex items-center gap-2 ${
              tab === key ? 'bg-white text-[#0a2240] shadow-sm' : 'text-slate-700 hover:text-[#0a2240]'
            }`}
          >
            <AppIcon name={iconName} className={key === 'notifications' ? 'w-4 h-4 text-[#1565d8]' : 'w-5 h-5'} decorative />
            {label}
          </button>
        ))}
      </div>

      {/* TAB: VACANCIES */}
      {tab === 'vacancies' && (
        <div className="space-y-4">
          {jobs.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-sm text-slate-600">
                No vacancies posted yet. Once your organization is verified, submit your first job opening.
              </p>
              <button
                type="button"
                onClick={() =>
                  employerProfile?.verificationStatus === 'approved'
                    ? onNavigate('post-job')
                    : setTab('verification')
                }
                className="mt-4 px-5 py-2.5 rounded-lg bg-[#0a2240] text-white text-sm font-semibold cursor-pointer"
              >
                {employerProfile?.verificationStatus === 'approved'
                  ? 'Post First Vacancy'
                  : 'Complete Verification'}
              </button>
            </div>
          ) : (
            jobs.map((job) => {
              const jobApps = applications.filter((a) => a.jobId === job.id).length;
              return (
                <article
                  key={job.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3 mb-1">
                      <StatusText status={job.status} />
                      {job.isDemo && <span className="text-xs font-semibold text-amber-700">Demo</span>}
                    </div>
                    <h2 className="font-display text-lg font-bold text-[#0a2240]">{job.title}</h2>
                    <p className="text-sm text-slate-600 tabular-nums">
                      {job.category} · {job.location} · {jobApps} applicants · Deadline {formatDateShort(job.deadline)}
                    </p>
                    {job.rejectionReason && (
                      <p className="mt-1.5 text-xs text-red-700">
                        Admin note: {job.rejectionReason}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setFilterJobId(job.id);
                        setTab('applicants');
                      }}
                      className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#0a2240] cursor-pointer"
                    >
                      View Applicants ({jobApps})
                    </button>
                    {!isSuspended && job.status !== 'removed' && (
                      <button
                        type="button"
                        onClick={() => onEditJob(job)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-300 text-xs font-semibold text-[#0a2240] hover:border-[#1565d8] cursor-pointer"
                      >
                        <AppIcon name="edit" className="w-4 h-4" decorative />
                        Edit
                      </button>
                    )}
                    {!isSuspended && job.status === 'draft' && (
                      <button
                        type="button"
                        onClick={() => handlePublishDraft(job.id)}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-md bg-emerald-700 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Submit for Approval
                      </button>
                    )}
                    {!isSuspended && job.status === 'approved' && (
                      <button
                        type="button"
                        onClick={() => setConfirmCloseJob(job)}
                        className="px-3.5 py-2 rounded-md bg-amber-700 text-xs font-semibold text-white hover:bg-amber-800 cursor-pointer"
                      >
                        Close Vacancy
                      </button>
                    )}
                    {!isSuspended && job.status !== 'removed' && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteJob(job)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white border border-red-300 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <AppIcon name="delete" className="w-4 h-4" decorative />
                        Delete
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* TAB: APPLICANTS */}
      {tab === 'applicants' && (
        <div className="space-y-4">
          {jobs.length > 0 && (
            <div className="flex items-center gap-3">
              <label htmlFor="filter-app-job" className="text-xs font-semibold text-slate-700">
                Filter by vacancy:
              </label>
              <select
                id="filter-app-job"
                value={filterJobId}
                onChange={(e) => setFilterJobId(e.target.value)}
                className="h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm"
              >
                <option value="">All Vacancies</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {visibleApps.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
              No candidate applications received for this selection yet.
            </div>
          ) : (
            visibleApps.map((app) => (
              <article
                key={app.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0a2240]">
                      {app.applicantName}
                    </h2>
                    <p className="text-sm text-slate-600">
                      Applied for <strong className="text-slate-900">{app.jobTitle}</strong> · {formatRelativeDate(app.createdAt)}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {app.applicantEmail} · {app.applicantPhone} · {app.applicantLocation}
                    </p>
                  </div>
                  <StatusText status={app.status} />
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-sm text-slate-700 whitespace-pre-line">
                  {app.coverMessage || 'No cover message provided.'}
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
                  <span>Attached CV: <strong>{app.cvFileName || 'None'}</strong></span>
                  {app.cvPath && (
                    <button
                      type="button"
                      disabled={downloadingCvId === app.id}
                      onClick={async () => {
                        setDownloadingCvId(app.id);
                        try {
                          const signed = await getCvSignedUrl(app.cvPath);
                          if (signed) {
                            const link = document.createElement('a');
                            link.href = signed;
                            link.target = '_blank';
                            link.rel = 'noopener noreferrer';
                            link.click();
                          } else {
                            onNotify('error', 'Could not generate a secure download link for this CV.');
                          }
                        } catch {
                          onNotify('error', 'Could not generate a secure download link for this CV.');
                        } finally {
                          setDownloadingCvId(null);
                        }
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-[#1565d8] hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      {downloadingCvId === app.id ? 'Opening...' : 'Download CV File'}
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                  {onMessageUser && !isSuspended && (
                    <button
                      type="button"
                      onClick={() =>
                        onMessageUser({
                          applicationId: app.id,
                          jobId: app.jobId,
                          jobTitle: app.jobTitle,
                          recipientId: app.applicantId,
                          recipientName: app.applicantName,
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#eef4fc] border border-blue-200 font-semibold text-[#1565d8] hover:bg-blue-100 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Message Candidate
                    </button>
                  )}
                </div>

                {app.status !== 'withdrawn' && !isSuspended && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-600">
                      Use <strong>Message Candidate</strong> to share interview dates or feedback.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          ['under_review', 'Review'],
                          ['shortlisted', 'Shortlist'],
                          ['interview', 'Interview'],
                          ['hired', 'Hire'],
                          ['rejected', 'Decline'],
                        ] as const
                      ).map(([st, label]) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleUpdateApplicationStatus(app, st)}
                          className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                            app.status === st
                              ? 'bg-[#0a2240] text-white border-[#0a2240]'
                              : st === 'rejected'
                              ? 'bg-white text-red-700 border-red-200 hover:bg-red-50'
                              : 'bg-white text-[#0a2240] border-slate-300 hover:border-[#1565d8]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      )}

      {/* TAB: BUSINESS VERIFICATION */}
      {tab === 'verification' && (
        <form onSubmit={handleSaveCompany} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5 max-w-3xl">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0a2240]">
              Business Verification Details
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Submit accurate registration details so administrators can approve your organization for posting vacancies.
            </p>
            {employerProfile?.rejectionReason && (
              <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                <strong>Previous Review Note:</strong> {employerProfile.rejectionReason}. Updating and saving will resubmit for review.
              </div>
            )}
          </div>

          {companyError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
              {companyError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="emp-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Organization / Company Name
              </label>
              <input
                id="emp-name"
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="emp-industry" className="block text-xs font-semibold text-slate-700 mb-1">
                Business Category
              </label>
              <select
                id="emp-industry"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full h-11 px-3 rounded-md border border-slate-300 text-sm bg-white text-slate-900"
              >
                {EMPLOYER_BUSINESS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="emp-contact-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Person Full Name
              </label>
              <input
                id="emp-contact-name"
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full h-11 px-3 rounded-md border border-slate-300 text-sm text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="emp-reg" className="block text-xs font-semibold text-slate-700 mb-1">
                URSB / Business Registration Number
              </label>
              <input
                id="emp-reg"
                type="text"
                value={businessRegNumber}
                onChange={(e) => setBusinessRegNumber(e.target.value)}
                placeholder="e.g. 8002000XXXXXXX"
                className="w-full h-11 px-3 rounded-md border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="emp-loc" className="block text-xs font-semibold text-slate-700 mb-1">
                Head Office District
              </label>
              <DistrictSelect
                id="emp-loc"
                value={location}
                onChange={setLocation}
                className="w-full h-11 px-3 rounded-md border border-slate-300 text-sm bg-white text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="emp-email" className="block text-xs font-semibold text-slate-700 mb-1">
                Official Contact Email
              </label>
              <input
                id="emp-email"
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="emp-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                Contact Phone
              </label>
              <input
                id="emp-phone"
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+256 XXX XXX XXX"
                className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="emp-address" className="block text-xs font-semibold text-slate-700 mb-1">
                Physical Address
              </label>
              <input
                id="emp-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="emp-web" className="block text-xs font-semibold text-slate-700 mb-1">
                Website (optional)
              </label>
              <input
                id="emp-web"
                type="url"
                placeholder="https://..."
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="emp-desc" className="block text-xs font-semibold text-slate-700 mb-1">
              Company Overview
            </label>
            <textarea
              id="emp-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingCompany || isSuspended}
              className="px-6 py-3 rounded-lg bg-[#0a2240] text-white text-sm font-semibold hover:bg-[#11325c] disabled:opacity-60 cursor-pointer"
            >
              {savingCompany
                ? 'Submitting...'
                : employerProfile
                ? employerProfile.verificationStatus === 'rejected'
                  ? 'Resubmit for Verification'
                  : 'Update Business Details'
                : 'Submit for Verification'}
            </button>
          </div>
        </form>
      )}

      {/* TAB: NOTIFICATIONS */}
      {tab === 'notifications' && (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {notifications.length > 0 ? (
            notifications.map((n) => (
              <div
                key={n.id}
                onClick={async () => {
                  if (!n.isRead && !isSuspended) {
                    await markNotificationRead(n.id);
                    setNotifications((prev) =>
                      prev.map((x) => (x.id === n.id ? { ...x, isRead: true } : x))
                    );
                  }
                }}
                className={`p-5 cursor-pointer ${n.isRead ? 'bg-white' : 'bg-blue-50/50'}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#0a2240]">{n.title}</p>
                    <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                  </div>
                  <span className="text-xs text-slate-500 whitespace-nowrap">
                    {formatRelativeDate(n.createdAt)}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="p-10 text-center text-sm text-slate-600">No alerts yet.</div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmCloseJob)}
        title="Close this vacancy?"
        message={
          confirmCloseJob
            ? `"${confirmCloseJob.title}" will be closed and stop appearing in public job search.`
            : ''
        }
        confirmLabel="Close Vacancy"
        variant="danger"
        onConfirm={() => confirmCloseJob && handleCloseJob(confirmCloseJob.id)}
        onCancel={() => setConfirmCloseJob(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteJob)}
        title="Delete this vacancy permanently?"
        message={
          confirmDeleteJob
            ? `"${confirmDeleteJob.title}" will be permanently removed from your dashboard.`
            : ''
        }
        confirmLabel="Delete Vacancy"
        variant="danger"
        onConfirm={() => confirmDeleteJob && handleDeleteJob(confirmDeleteJob.id)}
        onCancel={() => setConfirmDeleteJob(null)}
      />
    </div>
  );
}
