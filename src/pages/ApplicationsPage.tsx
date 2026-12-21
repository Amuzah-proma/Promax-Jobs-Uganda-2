import { useEffect, useState } from 'react';
import { Briefcase, ExternalLink, MessageSquare } from 'lucide-react';
import { AppPage, Application, MessageThreadTarget } from '../types';
import { useAuth } from '../context/AuthContext';
import { listSeekerApplications, withdrawApplicationBySeeker } from '../lib/db';
import { getCvSignedUrl } from '../lib/supabase';
import { formatRelativeDate } from '../lib/validators';
import { StatusText } from '../components/StatusText';

interface ApplicationsPageProps {
  onMessageUser?: (target: MessageThreadTarget) => void;
  onNavigate: (page: AppPage) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const PROGRESS_STEPS = ['submitted', 'under_review', 'shortlisted', 'interview'] as const;

export function ApplicationsPage({ onMessageUser, onNavigate, onNotify }: ApplicationsPageProps) {
  const { user, isSuspended } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmWithdrawId, setConfirmWithdrawId] = useState<string | null>(null);
  const [downloadingCvId, setDownloadingCvId] = useState<string | null>(null);

  useEffect(() => {
    if (!user || isSuspended) {
      setApplications([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    listSeekerApplications(user.uid)
      .then(setApplications)
      .catch(() => onNotify('error', 'Could not load your applications.'))
      .finally(() => setLoading(false));
  }, [user, isSuspended, onNotify]);

  const handleWithdraw = async (id: string) => {
    if (isSuspended) {
      onNotify('error', 'Your account is suspended.');
      return;
    }
    try {
      await withdrawApplicationBySeeker(id);
      setApplications((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: 'withdrawn' } : a))
      );
      setConfirmWithdrawId(null);
      onNotify('info', 'Application withdrawn.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not withdraw this application.');
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0a2240]">Application Tracking</h1>
        <p className="mt-2 text-sm text-slate-600">Sign in to view and track your submitted applications.</p>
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
            Application Tracking
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 tabular-nums">
            {applications.length} submitted {applications.length === 1 ? 'application' : 'applications'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('browse')}
          className="px-5 py-2.5 rounded-lg bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] whitespace-nowrap cursor-pointer"
        >
          Browse More Jobs
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 rounded-xl border border-slate-200 bg-slate-50 animate-pulse" />
          ))}
        </div>
      ) : applications.length === 0 ? (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-10 text-center">
          <Briefcase className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h2 className="font-display text-lg font-bold text-[#0a2240]">No applications yet</h2>
          <p className="mt-2 text-sm text-slate-600">
            Find an approved vacancy and apply for free to start tracking progress here.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[#0a2240] text-white text-sm font-semibold cursor-pointer"
          >
            Explore Jobs
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {applications.map((app) => {
            const currentIdx = PROGRESS_STEPS.indexOf(app.status as never);
            const canWithdraw = ['submitted', 'under_review', 'shortlisted', 'interview'].includes(
              app.status
            );
            return (
              <article
                key={app.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0a2240]">{app.jobTitle}</h2>
                    <p className="text-sm text-slate-600">
                      {app.companyName} · Applied {formatRelativeDate(app.createdAt)}
                    </p>
                  </div>
                  <StatusText status={app.status} />
                </div>

                {/* Progress Bar for active applications */}
                {app.status !== 'withdrawn' && app.status !== 'rejected' && (
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {PROGRESS_STEPS.map((step, i) => {
                      const active =
                        app.status === 'hired' || (currentIdx !== -1 && i <= currentIdx);
                      return (
                        <div key={step} className="space-y-1">
                          <div
                            className={`h-1.5 rounded-full ${
                              active ? 'bg-[#1565d8]' : 'bg-slate-200'
                            }`}
                          />
                          <p className={`text-[10px] sm:text-[11px] leading-tight font-medium capitalize ${active ? 'text-[#0a2240]' : 'text-slate-400'}`}>
                            {step.replace('_', ' ')}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {app.coverMessage && (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 whitespace-pre-line">
                    <span className="font-semibold text-[#0a2240]">Cover Message: </span>
                    {app.coverMessage}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                  <div className="flex flex-wrap items-center gap-3">
                    <span>CV: {app.cvFileName || 'Not attached'}</span>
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
                              onNotify('error', 'Could not generate a secure download link for your CV.');
                            }
                          } catch {
                            onNotify('error', 'Could not generate a secure download link for your CV.');
                          } finally {
                            setDownloadingCvId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1 text-[#1565d8] font-semibold hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        {downloadingCvId === app.id ? 'Opening...' : 'Download CV'}
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {onMessageUser && app.employerId && !isSuspended && (
                      <button
                        type="button"
                        onClick={() =>
                          onMessageUser({
                            applicationId: app.id,
                            jobId: app.jobId,
                            jobTitle: app.jobTitle,
                            recipientId: app.employerId,
                            recipientName: app.companyName || 'Employer',
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#eef4fc] border border-blue-200 font-semibold text-[#1565d8] hover:bg-blue-100 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Message Employer
                      </button>
                    )}

                    {canWithdraw && !isSuspended && (
                    confirmWithdrawId === app.id ? (
                      <div className="flex items-center gap-2">
                        <span className="text-slate-600">Confirm withdrawal?</span>
                        <button
                          type="button"
                          onClick={() => handleWithdraw(app.id)}
                          className="font-semibold text-red-700 hover:underline cursor-pointer"
                        >
                          Yes, withdraw
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmWithdrawId(null)}
                          className="text-slate-500 hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmWithdrawId(app.id)}
                        className="font-semibold text-red-700 hover:underline cursor-pointer"
                      >
                        Withdraw Application
                      </button>
                    )
                  )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
