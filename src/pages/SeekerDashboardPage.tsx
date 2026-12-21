import { useEffect, useState } from 'react';
import { Bell, Plus, Share2, Upload, X } from 'lucide-react';
import {
  AppNotification,
  AppPage,
  AvailabilityStatus,
  BLUEPRINT_LIMITS,
} from '../types';
import { useAuth } from '../context/AuthContext';
import {
  listSeekerApplications,
  listUserNotifications,
  markNotificationRead,
  saveSeekerProfile,
  updateOwnUserAccount,
} from '../lib/db';
import { uploadCvToStorage } from '../lib/supabase';
import { formatRelativeDate, isValidUrlOrEmpty, validateCvFile } from '../lib/validators';
import { DistrictSelect } from '../components/DistrictSelect';

interface SeekerDashboardPageProps {
  savedCount: number;
  onNavigate: (page: AppPage) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function SeekerDashboardPage({
  savedCount,
  onNavigate,
  onNotify,
}: SeekerDashboardPageProps) {
  const { user, account, isSuspended, seekerProfile, refreshAccountData } = useAuth();
  const [tab, setTab] = useState<'profile' | 'notifications'>('profile');
  const [appCount, setAppCount] = useState(0);
  const [shortlistedCount, setShortlistedCount] = useState(0);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // Profile form state
  const [fullName, setFullName] = useState('');
  const [headline, setHeadline] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('Kampala');
  const [education, setEducation] = useState('');
  const [experienceYears, setExperienceYears] = useState(0);
  const [summary, setSummary] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [skillDraft, setSkillDraft] = useState('');
  const [availability, setAvailability] = useState<AvailabilityStatus>('immediate');
  const [cvFileName, setCvFileName] = useState('');
  const [cvStorageUrl, setCvStorageUrl] = useState('');
  const [cvExternalLink, setCvExternalLink] = useState('');
  const [uploadingCv, setUploadingCv] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    setFullName(seekerProfile?.fullName || account?.displayName || user.displayName || '');
    setHeadline(seekerProfile?.headline || '');
    setPhone(seekerProfile?.phone || account?.phone || '');
    setLocation(seekerProfile?.location || account?.location || 'Kampala');
    setEducation(seekerProfile?.education || '');
    setExperienceYears(seekerProfile?.experienceYears ?? 0);
    setSummary(seekerProfile?.summary || '');
    setSkills(seekerProfile?.skills || []);
    setAvailability(seekerProfile?.availability || 'immediate');
    setCvFileName(seekerProfile?.cvFileName || '');
    setCvStorageUrl(seekerProfile?.cvStorageUrl || '');
    setCvExternalLink(seekerProfile?.cvExternalLink || '');

    if (isSuspended) {
      setAppCount(0);
      setShortlistedCount(0);
      setNotifications([]);
      return;
    }

    listSeekerApplications(user.uid)
      .then((apps) => {
        setAppCount(apps.length);
        setShortlistedCount(
          apps.filter((a) => ['shortlisted', 'interview', 'hired'].includes(a.status)).length
        );
      })
      .catch(() => {});

    listUserNotifications(user.uid)
      .then(setNotifications)
      .catch(() => {});
  }, [user, account, isSuspended, seekerProfile]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0a2240]">Job Seeker Dashboard</h1>
        <p className="mt-2 text-sm text-slate-600">Sign in to manage your profile, CV, and applications.</p>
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

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleAddSkill = () => {
    const cleaned = skillDraft.trim().slice(0, BLUEPRINT_LIMITS.skillMaxLen);
    if (!cleaned) return;
    if (skills.length >= BLUEPRINT_LIMITS.skillsMaxCount) {
      onNotify('info', `You can add up to ${BLUEPRINT_LIMITS.skillsMaxCount} skills.`);
      return;
    }
    if (!skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setSkills((prev) => [...prev, cleaned]);
    }
    setSkillDraft('');
  };

  const handleCvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (isSuspended) {
      setError('Your account is suspended and cannot upload files.');
      return;
    }
    const validationErr = validateCvFile(file);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setError('');
    setUploadingCv(true);
    try {
      const result = await uploadCvToStorage(user.uid, file);
      setCvFileName(result.fileName);
      setCvStorageUrl(result.storagePath);
      if (result.uploadedToCloud) {
        onNotify('success', 'CV uploaded securely. Click Save Profile to keep it on your profile.');
      } else if (result.notice) {
        onNotify('info', result.notice);
      }
    } finally {
      setUploadingCv(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError('');
    if (isSuspended) {
      setError('Your account is suspended and cannot update profile details.');
      return;
    }
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidUrlOrEmpty(cvExternalLink)) {
      setError('External CV link must begin with https:// or http://');
      return;
    }

    setSaving(true);
    try {
      await saveSeekerProfile(
        user.uid,
        {
          fullName,
          headline,
          phone,
          location,
          education,
          experienceYears,
          skills,
          summary,
          cvFileName,
          cvStorageUrl,
          cvExternalLink,
          availability,
        },
        Boolean(seekerProfile)
      );
      if (account) {
        await updateOwnUserAccount(user.uid, { displayName: fullName, phone, location });
      }
      await refreshAccountData();
      onNotify('success', 'Your profile and CV details have been saved.');
    } catch (err) {
      setError('Could not save profile changes. Please try again.');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleMarkRead = async (notif: AppNotification) => {
    if (notif.isRead || isSuspended) return;
    await markNotificationRead(notif.id);
    setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, isRead: true } : n)));
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0a2240] tracking-tight">
            Job Seeker Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome, {seekerProfile?.fullName || account?.displayName || user.email}. Keep your CV ready for one-click free applications.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('invite-employer')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-white border border-slate-300 text-[#0a2240] text-sm font-semibold hover:border-[#1565d8] hover:text-[#1565d8] whitespace-nowrap cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            Invite Employer
          </button>
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="px-5 py-2.5 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] whitespace-nowrap cursor-pointer"
          >
            Find Jobs
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('applications')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#1565d8] transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500">Applications</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#0a2240] tabular-nums">{appCount}</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('applications')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#1565d8] transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500">Shortlisted / Interview</p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">{shortlistedCount}</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('saved-jobs')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#1565d8] transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500">Saved Jobs</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#0a2240] tabular-nums">{savedCount}</p>
        </button>
        <button
          type="button"
          onClick={() => setTab('notifications')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#1565d8] transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-slate-500">Unread Alerts</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#1565d8] tabular-nums">{unreadCount}</p>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setTab('profile')}
          className={`px-4 py-2 rounded-md text-sm font-semibold cursor-pointer ${
            tab === 'profile' ? 'bg-white text-[#0a2240] shadow-sm' : 'text-slate-600 hover:text-[#0a2240]'
          }`}
        >
          Profile & CV
        </button>
        <button
          type="button"
          onClick={() => setTab('notifications')}
          className={`px-4 py-2 rounded-md text-sm font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
            tab === 'notifications' ? 'bg-white text-[#0a2240] shadow-sm' : 'text-slate-600 hover:text-[#0a2240]'
          }`}
        >
          <Bell className="w-4 h-4" />
          Notifications ({unreadCount})
        </button>
      </div>

      {tab === 'profile' ? (
        <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0a2240]">Candidate Profile & CV</h2>
            <p className="text-xs text-slate-500 mt-1">
              Your private details are only shared with an employer when you choose to apply for their vacancy.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">{error}</div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label htmlFor="sp-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                id="sp-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sp-headline" className="block text-xs font-semibold text-slate-700 mb-1">
                Professional Headline
              </label>
              <input
                id="sp-headline"
                type="text"
                placeholder="e.g. Civil Engineer | Site Supervision & AutoCAD"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sp-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                id="sp-phone"
                type="tel"
                placeholder="+256 7XX XXX XXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sp-location" className="block text-xs font-semibold text-slate-700 mb-1">
                Current District
              </label>
              <DistrictSelect
                id="sp-location"
                value={location}
                onChange={setLocation}
                className="w-full h-11 px-3 rounded-md border border-slate-300 text-sm bg-white"
              />
            </div>
            <div>
              <label htmlFor="sp-edu" className="block text-xs font-semibold text-slate-700 mb-1">
                Highest Education
              </label>
              <input
                id="sp-edu"
                type="text"
                placeholder="e.g. BSc Computer Science, Makerere University"
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sp-exp" className="block text-xs font-semibold text-slate-700 mb-1">
                  Years Experience
                </label>
                <input
                  id="sp-exp"
                  type="number"
                  min={0}
                  max={60}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(Number(e.target.value))}
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="sp-avail" className="block text-xs font-semibold text-slate-700 mb-1">
                  Availability
                </label>
                <select
                  id="sp-avail"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value as AvailabilityStatus)}
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="immediate">Immediate</option>
                  <option value="two_weeks">2 Weeks Notice</option>
                  <option value="one_month">1 Month Notice</option>
                  <option value="not_looking">Not actively looking</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="sp-summary" className="block text-xs font-semibold text-slate-700 mb-1">
              Professional Summary
            </label>
            <textarea
              id="sp-summary"
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Briefly describe your experience, achievements, and career goals."
              className="w-full p-3 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          {/* Skills */}
          <div>
            <label htmlFor="sp-skill-input" className="block text-xs font-semibold text-slate-700 mb-1">
              Key Skills ({skills.length}/{BLUEPRINT_LIMITS.skillsMaxCount})
            </label>
            <div className="flex gap-2">
              <input
                id="sp-skill-input"
                type="text"
                value={skillDraft}
                onChange={(e) => setSkillDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="Type a skill and press Add"
                className="flex-1 h-10 px-3 rounded-lg border border-slate-300 text-sm"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="px-4 h-10 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-semibold text-[#0a2240] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>
            {skills.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-xs font-medium text-slate-800"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => setSkills((prev) => prev.filter((s) => s !== skill))}
                      aria-label={`Remove ${skill}`}
                      className="text-slate-500 hover:text-red-700 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* CV Upload */}
          <div className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Upload CV (PDF, DOC, DOCX — max 5 MB)
              </label>
              <label className="flex items-center justify-center gap-2 border border-dashed border-slate-300 rounded-lg p-3.5 bg-slate-50 hover:border-[#1565d8] text-sm text-slate-700 cursor-pointer">
                <Upload className="w-4 h-4 text-[#1565d8]" />
                <span className="truncate">
                  {uploadingCv ? 'Uploading...' : cvFileName || 'Choose CV file'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  disabled={isSuspended}
                  onChange={handleCvUpload}
                  className="sr-only"
                />
              </label>
            </div>
            <div>
              <label htmlFor="sp-cv-link" className="block text-xs font-semibold text-slate-700 mb-1">
                Or External CV Link (Google Drive / LinkedIn)
              </label>
              <input
                id="sp-cv-link"
                type="url"
                placeholder="https://..."
                value={cvExternalLink}
                onChange={(e) => setCvExternalLink(e.target.value)}
                className="w-full h-12 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving || uploadingCv || isSuspended}
              className="px-6 py-3 rounded-lg bg-[#0a2240] text-white text-sm font-semibold hover:bg-[#11325c] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving Profile...' : 'Save Profile'}
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {notifications.length > 0 ? (
            notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => handleMarkRead(n)}
                className={`p-5 cursor-pointer transition-colors ${
                  n.isRead ? 'bg-white' : 'bg-blue-50/50 hover:bg-blue-50'
                }`}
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
            <div className="p-10 text-center text-sm text-slate-600">
              No notifications yet. Updates about your applications will appear here.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
