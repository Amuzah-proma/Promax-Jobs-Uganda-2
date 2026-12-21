import { useEffect, useState } from 'react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import {
  AppPage,
  Category,
  DEFAULT_CATEGORIES,
  EmploymentType,
  Job,
  SalaryCurrency,
  WorkMode,
} from '../types';
import { useAuth } from '../context/AuthContext';
import { createJobVacancy, updateJobByEmployer } from '../lib/db';
import { DistrictSelect } from '../components/DistrictSelect';

interface PostJobPageProps {
  categories: Category[];
  editingJob: Job | null;
  onDone: (page: AppPage) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function PostJobPage({ categories, editingJob, onDone, onNotify }: PostJobPageProps) {
  const { user, isSuspended, employerProfile, isAdmin } = useAuth();
  const activeCategories =
    categories.length > 0
      ? categories.filter((c) => c.isActive).map((c) => c.name)
      : DEFAULT_CATEGORIES.map((c) => c.name);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(activeCategories[0] || 'IT');
  const [location, setLocation] = useState('Kampala');
  const [workMode, setWorkMode] = useState<WorkMode>('On-site');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('Full-time');
  const [salaryMin, setSalaryMin] = useState(0);
  const [salaryMax, setSalaryMax] = useState(0);
  const [salaryCurrency, setSalaryCurrency] = useState<SalaryCurrency>('UGX');
  const [showSalary, setShowSalary] = useState(true);
  const [deadline, setDeadline] = useState('');
  const [description, setDescription] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [requirements, setRequirements] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (editingJob) {
      setTitle(editingJob.title);
      setCategory(editingJob.category);
      setLocation(editingJob.location);
      setWorkMode(editingJob.workMode);
      setEmploymentType(editingJob.employmentType);
      setSalaryMin(editingJob.salaryMin);
      setSalaryMax(editingJob.salaryMax);
      setSalaryCurrency(editingJob.salaryCurrency);
      setShowSalary(editingJob.showSalary);
      setDeadline(editingJob.deadline);
      setDescription(editingJob.description);
      setResponsibilities(editingJob.responsibilities);
      setRequirements(editingJob.requirements);
    }
  }, [editingJob]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0a2240]">Post a Job Vacancy</h1>
        <p className="mt-2 text-sm text-slate-600">
          Please register or sign in with an employer account to submit a vacancy for review.
        </p>
        <button
          type="button"
          onClick={() => onDone('auth-employer')}
          className="mt-5 px-5 py-2.5 rounded-lg bg-[#1565d8] text-white text-sm font-semibold cursor-pointer"
        >
          Employer Sign In
        </button>
      </div>
    );
  }

  if (isSuspended) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-red-700 mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#0a2240]">Account Suspended</h1>
          <p className="text-sm text-slate-700 leading-relaxed max-w-lg mx-auto">
            Your account is currently suspended and cannot create or edit job vacancies. Please
            contact support if you believe this is an error.
          </p>
          <button
            type="button"
            onClick={() => onDone('support')}
            className="px-6 py-2.5 rounded-lg bg-[#0a2240] text-white text-sm font-semibold hover:bg-[#11325c] cursor-pointer"
          >
            Contact Support
          </button>
        </div>
      </div>
    );
  }

  const canPostAsEmployer = !isSuspended && (employerProfile?.verificationStatus === 'approved' || isAdmin);

  if (!canPostAsEmployer) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-amber-700 mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#0a2240]">
            Employer Verification Required
          </h1>
          <p className="text-sm text-slate-700 leading-relaxed max-w-lg mx-auto">
            To protect Ugandan job seekers from fraudulent listings, only administrator-verified
            employers may submit job vacancies. Please complete and submit your organization details
            in the Employer Dashboard.
          </p>
          <p className="text-xs font-semibold text-amber-900">
            Current status: {employerProfile ? employerProfile.verificationStatus.toUpperCase() : 'NOT SUBMITTED'}
          </p>
          <button
            type="button"
            onClick={() => onDone('employer-dashboard')}
            className="px-6 py-2.5 rounded-lg bg-[#0a2240] text-white text-sm font-semibold hover:bg-[#11325c] cursor-pointer"
          >
            Go to Employer Dashboard
          </button>
        </div>
      </div>
    );
  }

  const handleSaveJob = async (saveAsDraft: boolean) => {
    setError('');
    if (isSuspended) return setError('Your account is suspended and cannot save job vacancies.');
    if (title.trim().length < 3) return setError('Job title must be at least 3 characters.');
    if (description.trim().length < 20)
      return setError('Job description must be at least 20 characters.');
    if (salaryMax > 0 && salaryMin > salaryMax)
      return setError('Maximum salary must be greater than or equal to minimum salary.');

    setSubmitting(true);
    try {
      const payload = {
        title,
        category,
        location,
        workMode,
        employmentType,
        salaryMin,
        salaryMax,
        salaryCurrency,
        showSalary,
        description,
        responsibilities,
        requirements,
        deadline,
      };
      if (editingJob) {
        await updateJobByEmployer(editingJob.id, payload, editingJob.status, saveAsDraft);
        onNotify(
          'success',
          saveAsDraft
            ? 'Vacancy saved as draft.'
            : 'Vacancy updated and submitted for administrator approval.'
        );
      } else {
        const effectiveEmployer = employerProfile || {
          ownerId: user.uid,
          companyName: 'PROMAX Admin Demo Employer',
          industry: 'Multi-Sector',
          location: 'Kampala',
          address: '',
          website: '',
          businessRegNumber: '',
          contactEmail: user.email || '',
          contactPhone: '',
          description: '',
          verificationStatus: 'approved' as const,
          rejectionReason: '',
          isDemo: isAdmin,
          createdAt: null,
          updatedAt: null,
        };
        await createJobVacancy(
          effectiveEmployer,
          payload,
          isAdmin && !employerProfile && !saveAsDraft,
          saveAsDraft
        );
        onNotify(
          'success',
          saveAsDraft
            ? 'Vacancy saved to drafts. Publish it whenever you are ready.'
            : isAdmin && !employerProfile
            ? 'Demonstration vacancy created and published.'
            : 'Vacancy submitted! An administrator will review it before it appears publicly.'
        );
      }
      onDone(isAdmin && !employerProfile ? 'admin-dashboard' : 'employer-dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setError(
        msg ||
          'Could not save vacancy. Ensure your employer account is approved and drafts are enabled in Supabase.'
      );
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleSaveJob(false);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={() => onDone(isAdmin && !employerProfile ? 'admin-dashboard' : 'employer-dashboard')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0a2240] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </button>

      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-[#0a2240] tracking-tight">
          {editingJob ? 'Edit Job Vacancy' : 'Post a Job Vacancy'}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          {isAdmin && !employerProfile
            ? 'Posts created without an employer profile are marked as Demonstration Vacancies.'
            : 'All submitted vacancies are reviewed by administrators before appearing in public search.'}
        </p>
      </div>

      {error && (
        <div className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
        <div>
          <label htmlFor="job-title" className="block text-xs font-semibold text-slate-700 mb-1">
            Job Title
          </label>
          <input
            id="job-title"
            type="text"
            required
            placeholder="e.g. Senior Accountant"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="job-category" className="block text-xs font-semibold text-slate-700 mb-1">
              Category
            </label>
            <select
              id="job-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {activeCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="job-location" className="block text-xs font-semibold text-slate-700 mb-1">
              District / Duty Station
            </label>
            <DistrictSelect
              id="job-location"
              value={location}
              onChange={setLocation}
              className="w-full h-11 px-3 rounded-md border border-slate-300 text-sm bg-white text-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="job-type" className="block text-xs font-semibold text-slate-700 mb-1">
              Employment Type
            </label>
            <select
              id="job-type"
              value={employmentType}
              onChange={(e) => setEmploymentType(e.target.value as EmploymentType)}
              className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Contract">Contract</option>
              <option value="Temporary">Temporary</option>
              <option value="Internship">Internship</option>
            </select>
          </div>
          <div>
            <label htmlFor="job-mode" className="block text-xs font-semibold text-slate-700 mb-1">
              Work Mode
            </label>
            <select
              id="job-mode"
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value as WorkMode)}
              className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="On-site">On-site</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Remote">Remote</option>
            </select>
          </div>
          <div>
            <label htmlFor="job-deadline" className="block text-xs font-semibold text-slate-700 mb-1">
              Application Deadline
            </label>
            <input
              id="job-deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Monthly Salary Range (optional)</span>
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showSalary}
                onChange={(e) => setShowSalary(e.target.checked)}
                className="rounded border-slate-300"
              />
              Display salary publicly
            </label>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <select
              aria-label="Currency"
              value={salaryCurrency}
              onChange={(e) => setSalaryCurrency(e.target.value as SalaryCurrency)}
              className="h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="UGX">UGX</option>
              <option value="USD">USD</option>
            </select>
            <input
              type="number"
              min={0}
              placeholder="Min"
              value={salaryMin || ''}
              onChange={(e) => setSalaryMin(Number(e.target.value))}
              className="h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white tabular-nums"
            />
            <input
              type="number"
              min={0}
              placeholder="Max"
              value={salaryMax || ''}
              onChange={(e) => setSalaryMax(Number(e.target.value))}
              className="h-10 px-3 rounded-lg border border-slate-300 text-sm bg-white tabular-nums"
            />
          </div>
        </div>

        <div>
          <label htmlFor="job-desc" className="block text-xs font-semibold text-slate-700 mb-1">
            Job Description
          </label>
          <textarea
            id="job-desc"
            required
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the role, team, and mission clearly."
            className="w-full p-3 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label htmlFor="job-resp" className="block text-xs font-semibold text-slate-700 mb-1">
            Key Responsibilities
          </label>
          <textarea
            id="job-resp"
            rows={4}
            value={responsibilities}
            onChange={(e) => setResponsibilities(e.target.value)}
            placeholder="List primary day-to-day duties."
            className="w-full p-3 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label htmlFor="job-req" className="block text-xs font-semibold text-slate-700 mb-1">
            Requirements & Qualifications
          </label>
          <textarea
            id="job-req"
            rows={4}
            value={requirements}
            onChange={(e) => setRequirements(e.target.value)}
            placeholder="Academic qualifications, experience, licenses, or skills required."
            className="w-full p-3 rounded-lg border border-slate-300 text-sm"
          />
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => onDone(isAdmin && !employerProfile ? 'admin-dashboard' : 'employer-dashboard')}
            className="px-5 py-2.5 rounded-md bg-white border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSaveJob(true)}
            className="px-5 py-2.5 rounded-md bg-[#0a2240] text-white text-sm font-semibold hover:bg-[#11325c] disabled:opacity-60 cursor-pointer"
          >
            Save Draft
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] disabled:opacity-60 cursor-pointer"
          >
            {submitting
              ? 'Saving...'
              : editingJob
              ? 'Update & Submit'
              : 'Submit for Approval'}
          </button>
        </div>
      </form>
    </div>
  );
}
