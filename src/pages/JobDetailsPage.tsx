import { useEffect, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Flag,
  Send,
  X,
} from 'lucide-react';
import { AppPage, Job, ReportReason } from '../types';
import { useAuth } from '../context/AuthContext';
import { getApplicationForJob, submitJobApplication, submitJobReport } from '../lib/db';
import { uploadCvToStorage } from '../lib/supabase';
import {
  formatDateShort,
  formatRelativeDate,
  formatSalary,
  validateCvFile,
} from '../lib/validators';
import { StatusText } from '../components/StatusText';
import { AppIcon } from '../components/AppIcon';

interface JobDetailsPageProps {
  job: Job;
  isSaved: boolean;
  onToggleSave: (job: Job) => void;
  onBack: () => void;
  onNavigate: (page: AppPage) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function JobDetailsPage({
  job,
  isSaved,
  onToggleSave,
  onBack,
  onNavigate,
  onNotify,
}: JobDetailsPageProps) {
  const { user, isSuspended, seekerProfile } = useAuth();
  const [existingAppStatus, setExistingAppStatus] = useState<string | null>(null);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  // Application form state
  const [coverMessage, setCoverMessage] = useState('');
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvFileName, setCvFileName] = useState('');
  const [cvPath, setCvPath] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Report state
  const [reportReason, setReportReason] = useState<ReportReason>('payment_request');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reportError, setReportError] = useState('');

  useEffect(() => {
    if (user && job) {
      getApplicationForJob(job.id, user.uid).then((app) => {
        setExistingAppStatus(app ? app.status : null);
      });
    } else {
      setExistingAppStatus(null);
    }
  }, [user, job]);

  useEffect(() => {
    if (showApplyModal && user) {
      setCvFileName(seekerProfile?.cvFileName || '');
      setCvPath(seekerProfile?.cvStorageUrl || '');
      setFormError('');
    }
  }, [showApplyModal, user, seekerProfile]);

  const handleOpenApply = () => {
    if (!user) {
      onNotify('info', 'Please sign in as a job seeker to apply for free.');
      onNavigate('auth-seeker');
      return;
    }
    if (isSuspended) {
      onNotify(
        'error',
        'Your account is suspended and cannot submit job applications.'
      );
      return;
    }
    setShowApplyModal(true);
  };

  const handleOpenReport = () => {
    if (!user) {
      onNotify('info', 'Please sign in to report a suspicious vacancy.');
      onNavigate('auth-seeker');
      return;
    }
    if (isSuspended) {
      onNotify('error', 'Your account is suspended and cannot submit reports.');
      return;
    }
    setReportError('');
    setShowReportModal(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateCvFile(file);
    if (err) {
      setFormError(err);
      return;
    }
    setFormError('');
    setCvFile(file);
    setCvFileName(file.name);
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (isSuspended) {
      setFormError('Your account is suspended and cannot submit job applications.');
      return;
    }
    setFormError('');

    if (coverMessage.trim().length < 10) {
      return setFormError('Please write a short cover message (at least 10 characters).');
    }

    setSubmitting(true);
    try {
      let finalCvPath = cvPath;

      if (cvFile) {
        const uploadResult = await uploadCvToStorage(user.uid, cvFile);
        if (!uploadResult.uploadedToCloud || !uploadResult.storagePath) {
          setFormError(
            uploadResult.notice ||
              'Could not upload your CV to private storage. Please try again.'
          );
          return;
        }
        finalCvPath = uploadResult.storagePath;
        setCvFileName(uploadResult.fileName);
        setCvPath(uploadResult.storagePath);
      }

      await submitJobApplication({
        job,
        applicantId: user.uid,
        coverMessage,
        cvPath: finalCvPath,
      });

      setExistingAppStatus('submitted');
      setShowApplyModal(false);
      setCvFile(null);
      setCoverMessage('');
      onNotify('success', 'Application submitted successfully — applying is completely free.');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Could not submit application. Please check your details and try again.'
      );
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setReportError('');
    if (reportDetails.trim().length < 10) {
      return setReportError('Please share at least 10 characters explaining why this listing looks suspicious.');
    }
    setReporting(true);
    try {
      await submitJobReport({
        reporterId: user.uid,
        job,
        reason: reportReason,
        details: reportDetails,
      });
      setShowReportModal(false);
      setReportDetails('');
      onNotify('success', 'Thank you. Our administrators have received your safety report.');
    } catch (err) {
      setReportError('Could not submit report. Please ensure you are signed in with a verified email.');
      console.error(err);
    } finally {
      setReporting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#0a2240] mb-6 cursor-pointer group"
      >
        <AppIcon name="back" className="w-6 h-6 transition-transform group-hover:-translate-x-0.5" decorative />
        Back to listings
      </button>

      {job.isDemo && (
        <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <AppIcon name="warning" className="w-7 h-7 shrink-0 mt-0.5" decorative />
          <div className="text-sm text-amber-900">
            <p className="font-semibold">Demonstration Vacancy — Sample Data Only</p>
            <p className="mt-0.5 text-amber-800">
              This listing is provided strictly to test searching, saving, and application workflows on PROMAX JOBS UGANDA. It is not a genuine employment offer.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-8">
          <div className="border-b border-slate-200 pb-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 mb-2">
              <span>{job.category}</span>
              <span aria-hidden="true">·</span>
              <span>{job.location}</span>
              <span aria-hidden="true">·</span>
              <span>{job.workMode}</span>
              <span aria-hidden="true">·</span>
              <span>{job.employmentType}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0a2240] tracking-tight headline-balance">
              {job.title}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-base font-medium text-slate-700">
              <span>{job.companyName}</span>
              {job.companyVerified && !job.isDemo && (
                <button
                  type="button"
                  onClick={() => onNavigate('auth-employer')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  <AppIcon name="verification" className="w-4 h-4" decorative />
                  Verified Employer
                </button>
              )}
            </div>
          </div>

          <section>
            <h2 className="font-display text-lg font-bold text-[#0a2240] mb-3">Job Description</h2>
            <p className="text-sm sm:text-base text-slate-700 whitespace-pre-line leading-relaxed">
              {job.description}
            </p>
          </section>

          {job.responsibilities && (
            <section>
              <h2 className="font-display text-lg font-bold text-[#0a2240] mb-3">Key Responsibilities</h2>
              <p className="text-sm sm:text-base text-slate-700 whitespace-pre-line leading-relaxed">
                {job.responsibilities}
              </p>
            </section>
          )}

          {job.requirements && (
            <section>
              <h2 className="font-display text-lg font-bold text-[#0a2240] mb-3">Requirements & Qualifications</h2>
              <p className="text-sm sm:text-base text-slate-700 whitespace-pre-line leading-relaxed">
                {job.requirements}
              </p>
            </section>
          )}
        </div>

        {/* Summary & Apply Action Sidebar */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="space-y-3.5 text-sm">
              <div className="flex items-start gap-2.5">
                <AppIcon name="salary" className="w-6 h-6 mt-0.5" decorative />
                <div>
                  <p className="text-xs font-medium text-slate-500">Compensation</p>
                  <p className="font-semibold text-[#0a2240] tabular-nums mt-0.5">
                    {formatSalary(job.salaryMin, job.salaryMax, job.salaryCurrency, job.showSalary)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <AppIcon name="location" className="w-6 h-6 mt-0.5" decorative />
                <div>
                  <p className="text-xs font-medium text-slate-500">Duty Station</p>
                  <p className="font-semibold text-[#0a2240] mt-0.5">{job.location}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <AppIcon name="calendar" className="w-6 h-6 mt-0.5" decorative />
                <div>
                  <p className="text-xs font-medium text-slate-500">Application Deadline</p>
                  <p className="font-semibold text-[#0a2240] tabular-nums mt-0.5">
                    {formatDateShort(job.deadline)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <AppIcon name="working-hours" className="w-6 h-6 mt-0.5" decorative />
                <div>
                  <p className="text-xs font-medium text-slate-500">Posted</p>
                  <p className="font-semibold text-[#0a2240] mt-0.5">{formatRelativeDate(job.createdAt)}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <AppIcon name="success" className="w-6 h-6 mt-0.5" decorative />
                <div>
                  <p className="text-xs font-medium text-slate-500">Application Fee</p>
                  <p className="font-semibold text-emerald-700 mt-0.5">Free for all job seekers</p>
                </div>
              </div>
            </div>

            {existingAppStatus ? (
              <div className="bg-white border border-slate-200 rounded-lg p-3.5 text-center space-y-2">
                <p className="text-xs text-slate-600">You already applied for this role:</p>
                <StatusText status={existingAppStatus as never} />
                <button
                  type="button"
                  onClick={() => onNavigate('applications')}
                  className="block w-full text-xs font-semibold text-[#1565d8] hover:text-[#0f52b6] pt-1 cursor-pointer"
                >
                  Track Application
                </button>
              </div>
            ) : job.status === 'approved' ? (
              <button
                type="button"
                onClick={handleOpenApply}
                className="w-full py-3 rounded-lg bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Apply for Free
              </button>
            ) : (
              <div className="bg-white border border-slate-200 rounded-lg p-3 text-center">
                <StatusText status={job.status} />
              </div>
            )}

            <button
              type="button"
              onClick={() => onToggleSave(job)}
              className="w-full py-2.5 rounded-md bg-white border border-slate-300 text-sm font-semibold text-[#0a2240] hover:border-[#1565d8] hover:text-[#1565d8] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="w-4 h-4 text-[#1565d8]" />
                  Saved
                </>
              ) : (
                <>
                  <Bookmark className="w-4 h-4" />
                  Save Vacancy
                </>
              )}
            </button>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Job Vacancy on Promax Jobs Uganda: ${job.title} at ${job.companyName} (${job.location}). ${
                  typeof window !== 'undefined' ? window.location.origin : ''
                }`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-2.5 rounded-md bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors inline-flex items-center justify-center gap-2"
            >
              <AppIcon name="share" className="w-5 h-5" decorative />
              Share on WhatsApp
            </a>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <span>Never pay to apply.</span>
              <button
                type="button"
                onClick={handleOpenReport}
                className="inline-flex items-center gap-1 font-semibold text-red-700 hover:underline cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                Report
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Apply Modal */}
      {showApplyModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-xl p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <h2 id="apply-modal-title" className="font-display text-xl font-bold text-[#0a2240]">
                  Apply for Free
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  {job.title} · {job.companyName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowApplyModal(false)}
                aria-label="Close application form"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmitApplication} className="space-y-4">
              <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                Your contact details are linked automatically from your signed-in profile. Attach your
                CV (stored privately in <code className="font-mono">candidate-cvs</code>) and a
                concise cover message.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Attach CV (PDF preferred, DOC, DOCX — max 5 MB)
                </label>
                <label
                  className={`flex items-center justify-center gap-2.5 border border-dashed border-slate-300 rounded-lg p-3.5 bg-slate-50 text-sm text-slate-700 ${
                    submitting ? 'opacity-60 cursor-not-allowed' : 'hover:border-[#1565d8] cursor-pointer'
                  }`}
                >
                  <AppIcon name="upload" className="w-6 h-6" decorative />
                  <span className="truncate">{cvFileName || 'Choose CV file from device'}</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    disabled={submitting}
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              </div>

              <div>
                <label htmlFor="app-cover" className="block text-xs font-semibold text-slate-700 mb-1">
                  Cover Message / Why You Fit This Role
                </label>
                <textarea
                  id="app-cover"
                  required
                  rows={5}
                  value={coverMessage}
                  onChange={(e) => setCoverMessage(e.target.value)}
                  placeholder="Summarize your relevant experience, qualifications, and availability..."
                  className="w-full p-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-lg bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Submit Free Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-xl p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 mb-4">
              <h2 id="report-modal-title" className="font-display text-lg font-bold text-[#0a2240]">
                Report Suspicious Vacancy
              </h2>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                aria-label="Close report dialog"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {reportError && (
              <div className="mb-3 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                {reportError}
              </div>
            )}

            <form onSubmit={handleSubmitReport} className="space-y-4">
              <div>
                <label htmlFor="report-reason" className="block text-xs font-semibold text-slate-700 mb-1">
                  Reason
                </label>
                <select
                  id="report-reason"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value as ReportReason)}
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="payment_request">Asking for payment or fees</option>
                  <option value="fake_company">Impersonating a real company</option>
                  <option value="misleading_details">Misleading salary or duties</option>
                  <option value="expired_vacancy">Expired or closed vacancy</option>
                  <option value="harassment">Inappropriate or unsafe conduct</option>
                  <option value="other">Other concern</option>
                </select>
              </div>
              <div>
                <label htmlFor="report-details" className="block text-xs font-semibold text-slate-700 mb-1">
                  Details
                </label>
                <textarea
                  id="report-details"
                  rows={4}
                  required
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe what raised concern so administrators can review promptly."
                  className="w-full p-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reporting}
                  className="px-5 py-2.5 rounded-lg bg-red-700 text-white text-sm font-semibold hover:bg-red-800 disabled:opacity-60 cursor-pointer"
                >
                  {reporting ? 'Sending...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
