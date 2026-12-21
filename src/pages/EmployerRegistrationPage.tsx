import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Share2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { AppPage } from '../types';
import { useAuth } from '../context/AuthContext';
import { saveEmployerProfile } from '../lib/db';
import { EMPLOYER_BUSINESS_CATEGORIES } from '../data/ugandaDistricts';
import { DistrictSelect } from '../components/DistrictSelect';
import { isValidEmail, isValidUrlOrEmpty } from '../lib/validators';

interface EmployerRegistrationPageProps {
  referralCode?: string;
  onNavigate: (page: AppPage) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function EmployerRegistrationPage({
  referralCode = '',
  onNavigate,
  onNotify,
}: EmployerRegistrationPageProps) {
  const { user, account, isSuspended, employerProfile, refreshAccountData, configError } = useAuth();

  const [companyName, setCompanyName] = useState('');
  const [businessCategory, setBusinessCategory] = useState<string>(EMPLOYER_BUSINESS_CATEGORIES[0]);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [location, setLocation] = useState('Kampala');
  const [address, setAddress] = useState('');
  const [website, setWebsite] = useState('');
  const [businessRegNumber, setBusinessRegNumber] = useState('');
  const [description, setDescription] = useState('');
  const [refInput, setRefInput] = useState(referralCode);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (referralCode) setRefInput(referralCode);
  }, [referralCode]);

  useEffect(() => {
    if (employerProfile) {
      setCompanyName(employerProfile.companyName);
      setBusinessCategory(employerProfile.industry || EMPLOYER_BUSINESS_CATEGORIES[0]);
      setContactName(employerProfile.contactName || account?.displayName || user?.displayName || '');
      setContactPhone(employerProfile.contactPhone || account?.phone || '');
      setContactEmail(employerProfile.contactEmail || account?.email || user?.email || '');
      setLocation(employerProfile.location || 'Kampala');
      setAddress(employerProfile.address || '');
      setWebsite(employerProfile.website || '');
      setBusinessRegNumber(employerProfile.businessRegNumber || '');
      setDescription(employerProfile.description || '');
      if (employerProfile.referralCode) setRefInput(employerProfile.referralCode);
    } else if (user) {
      setContactName(account?.displayName || user.displayName || '');
      setContactEmail(account?.email || user.email || '');
      setContactPhone(account?.phone || '');
      if (account?.location) setLocation(account.location);
    }
  }, [employerProfile, user, account]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError('');

    if (isSuspended) {
      setFormError('Your account is suspended and cannot submit employer verification requests.');
      return;
    }
    if (configError) {
      setFormError(configError);
      return;
    }
    if (companyName.trim().length < 2) {
      return setFormError('Please enter your business or organisation name.');
    }
    if (contactName.trim().length < 2) {
      return setFormError('Please enter the contact person’s full name.');
    }
    if (contactPhone.trim().length < 6) {
      return setFormError('Please provide a reachable phone number.');
    }
    if (!isValidEmail(contactEmail)) {
      return setFormError('Please enter a valid official email address.');
    }
    if (!isValidUrlOrEmpty(website)) {
      return setFormError('Website URL must start with https:// or http://');
    }
    if (description.trim().length < 15) {
      return setFormError('Please write a brief description of your organisation (at least 15 characters).');
    }

    setSubmitting(true);
    try {
      await saveEmployerProfile(
        user.uid,
        {
          companyName,
          industry: businessCategory,
          contactName,
          location,
          address,
          website,
          businessRegNumber,
          contactEmail,
          contactPhone,
          description,
          referralCode: refInput.trim(),
        },
        employerProfile
      );
      await refreshAccountData();
      onNotify(
        'success',
        employerProfile?.verificationStatus === 'rejected'
          ? 'Your updated employer request has been resubmitted for verification.'
          : 'Employer registration request submitted! Status is now Pending verification.'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not submit employer registration.';
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const status = employerProfile?.verificationStatus;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">
      {/* Header Banner */}
      <section className="bg-[#0a2240] text-white rounded-xl p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight headline-balance">
            Register Your Organisation on Promax Jobs Uganda
          </h1>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
            Reach qualified Ugandan candidates across all 135 districts. Employer registration and
            basic job posting start completely free while we build Uganda’s most trusted hiring
            marketplace.
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-blue-200 pt-1">
            <span>Companies & SMEs</span>
            <span aria-hidden="true">·</span>
            <span>NGOs</span>
            <span aria-hidden="true">·</span>
            <span>Schools & Universities</span>
            <span aria-hidden="true">·</span>
            <span>Hospitals</span>
            <span aria-hidden="true">·</span>
            <span>Hotels, Factories & Farms</span>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 shrink-0">
          {!user ? (
            <button
              type="button"
              onClick={() => onNavigate('auth-employer')}
              className="px-5 py-3 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] transition-colors cursor-pointer whitespace-nowrap"
            >
              Sign In / Create Account
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('employer-dashboard')}
              className="px-5 py-3 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] transition-colors cursor-pointer whitespace-nowrap"
            >
              Employer Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('invite-employer')}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-white text-[#0a2240] text-sm font-semibold hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" />
            Invite an Employer
          </button>
        </div>
      </section>

      {referralCode && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-sm text-[#0a2240]">
          You arrived via employer referral code <strong className="font-mono">{referralCode}</strong>.
          It will be saved with your registration request.
        </div>
      )}

      {/* Existing Application Status Card */}
      {user && employerProfile && (
        <section
          className={`rounded-xl border p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            status === 'approved'
              ? 'bg-emerald-50 border-emerald-200'
              : status === 'rejected' || status === 'suspended'
              ? 'bg-red-50 border-red-200'
              : 'bg-amber-50 border-amber-200'
          }`}
        >
          <div className="flex items-start gap-3">
            {status === 'approved' ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
            ) : status === 'rejected' || status === 'suspended' ? (
              <XCircle className="w-6 h-6 text-red-700 shrink-0 mt-0.5" />
            ) : (
              <Clock className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
            )}
            <div>
              <h2 className="font-display text-lg font-bold text-[#0a2240]">
                Application Status:{' '}
                {status === 'approved'
                  ? 'Approved'
                  : status === 'rejected'
                  ? 'Rejected'
                  : status === 'suspended'
                  ? 'Suspended'
                  : 'Pending verification'}
              </h2>
              <p className="mt-1 text-sm text-slate-800">
                {employerProfile.companyName} · {employerProfile.industry} · {employerProfile.location}
              </p>
              {employerProfile.rejectionReason && (
                <p className="mt-1.5 text-sm font-medium text-red-800">
                  Review note: {employerProfile.rejectionReason}
                </p>
              )}
              {status === 'pending' && (
                <p className="mt-1.5 text-xs text-amber-900">
                  Duplicate applications are blocked while your request is under review. You can
                  update your submitted details below if needed.
                </p>
              )}
            </div>
          </div>
          {status === 'approved' && (
            <button
              type="button"
              onClick={() => onNavigate('post-job')}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-md bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 cursor-pointer shrink-0 whitespace-nowrap"
            >
              Post a Job
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Form or Auth Prompt */}
        <div className="lg:col-span-8">
          {!user ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-5">
              <Building2 className="w-8 h-8 text-[#1565d8]" />
              <h2 className="font-display text-2xl font-bold text-[#0a2240]">
                Step 1: Sign In or Create an Account
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed max-w-xl">
                To keep Ugandan job seekers safe and prevent duplicate or fraudulent listings, every
                employer starts by creating a standard account with email and password, then
                submitting business details for administrator verification.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('auth-employer')}
                  className="px-6 py-3 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] cursor-pointer"
                >
                  Continue to Sign In / Register
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
            >
              <div>
                <h2 className="font-display text-xl font-bold text-[#0a2240]">
                  Business & Verification Details
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  All new employer requests start as <strong>Pending verification</strong>. Only
                  administrator-approved employers can publish vacancies.
                </p>
              </div>

              {configError && (
                <div className="p-3.5 rounded-md bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-sm text-amber-900">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
                  <span>{configError}</span>
                </div>
              )}

              {formError && (
                <div className="p-3.5 rounded-md bg-red-50 border border-red-200 text-sm text-red-800">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="er-company" className="block text-xs font-semibold text-slate-800 mb-1.5">
                    Business or Organisation Name *
                  </label>
                  <input
                    id="er-company"
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Nile Valley Hardware Ltd"
                    className="w-full h-11 px-3 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
                  />
                </div>

                <div>
                  <label htmlFor="er-category" className="block text-xs font-semibold text-slate-800 mb-1.5">
                    Business Category *
                  </label>
                  <select
                    id="er-category"
                    value={businessCategory}
                    onChange={(e) => setBusinessCategory(e.target.value)}
                    className="w-full h-11 px-3 rounded-md border border-slate-300 bg-white text-sm text-slate-900 focus:border-[#1565d8]"
                  >
                    {EMPLOYER_BUSINESS_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="er-district" className="block text-xs font-semibold text-slate-800 mb-1.5">
                    District / Main Location *
                  </label>
                  <DistrictSelect
                    id="er-district"
                    value={location}
                    onChange={setLocation}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="er-contact-name" className="block text-xs font-semibold text-slate-800 mb-1.5">
                    Contact Person’s Full Name *
                  </label>
                  <input
                    id="er-contact-name"
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="e.g. Sarah Nakato"
                    className="w-full h-11 px-3 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
                  />
                </div>

                <div>
                  <label htmlFor="er-phone" className="block text-xs font-semibold text-slate-800 mb-1.5">
                    Phone Number *
                  </label>
                  <input
                    id="er-phone"
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+256 7XX XXX XXX"
                    className="w-full h-11 px-3 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
                  />
                </div>

                <div>
                  <label htmlFor="er-email" className="block text-xs font-semibold text-slate-800 mb-1.5">
                    Official Email Address *
                  </label>
                  <input
                    id="er-email"
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="hr@yourcompany.co.ug"
                    className="w-full h-11 px-3 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
                  />
                </div>

                <div>
                  <label htmlFor="er-address" className="block text-xs font-semibold text-slate-800 mb-1.5">
                    Physical Address / Town *
                  </label>
                  <input
                    id="er-address"
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. Plot 14, Jinja Road, Kampala"
                    className="w-full h-11 px-3 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
                  />
                </div>

                <div>
                  <label htmlFor="er-website" className="block text-xs font-semibold text-slate-800 mb-1.5">
                    Website (optional)
                  </label>
                  <input
                    id="er-website"
                    type="url"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://yourorganisation.co.ug"
                    className="w-full h-11 px-3 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
                  />
                </div>

                <div>
                  <label htmlFor="er-verification" className="block text-xs font-semibold text-slate-800 mb-1.5">
                    Verification Information (URSB / TIN / License No.)
                  </label>
                  <input
                    id="er-verification"
                    type="text"
                    value={businessRegNumber}
                    onChange={(e) => setBusinessRegNumber(e.target.value)}
                    placeholder="e.g. URSB 8002000XXXXXXX or NGO Permit"
                    className="w-full h-11 px-3 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="er-desc" className="block text-xs font-semibold text-slate-800 mb-1.5">
                  Business Description *
                </label>
                <textarea
                  id="er-desc"
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your organisation, services, and typical hiring needs."
                  className="w-full p-3 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
                />
              </div>

              <div className="max-w-xs">
                <label htmlFor="er-ref" className="block text-xs font-semibold text-slate-800 mb-1.5">
                  Invitation / Referral Code (optional)
                </label>
                <input
                  id="er-ref"
                  type="text"
                  value={refInput}
                  onChange={(e) => setRefInput(e.target.value)}
                  placeholder="e.g. kampala-smes"
                  className="w-full h-10 px-3 rounded-md border border-slate-300 text-sm font-mono text-slate-900"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onNavigate('employer-dashboard')}
                  className="px-5 py-2.5 rounded-md bg-white border border-slate-300 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  Back to Dashboard
                </button>
                <button
                  type="submit"
                  disabled={submitting || isSuspended || status === 'approved' || status === 'suspended'}
                  className="px-6 py-2.5 rounded-md bg-[#0a2240] text-white text-sm font-semibold hover:bg-[#11325c] disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? 'Submitting...'
                    : status === 'rejected'
                    ? 'Resubmit Request'
                    : status === 'pending'
                    ? 'Update Pending Request'
                    : status === 'approved'
                    ? 'Already Approved'
                    : 'Submit Registration Request'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Verification Guidelines Sidebar */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#0a2240]">
              <ShieldCheck className="w-5 h-5 text-[#1565d8]" />
              <h2 className="font-display text-base font-bold">How Approval Works</h2>
            </div>
            <ol className="space-y-3 text-sm text-slate-700 list-decimal list-inside leading-relaxed">
              <li>Submit accurate business and contact details.</li>
              <li>Your request starts as <strong>Pending verification</strong>.</li>
              <li>An authorised administrator reviews and approves or rejects it securely.</li>
              <li>Once approved, you can draft, submit, and publish vacancies and shortlist applicants.</li>
            </ol>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#0a2240]">
              Know Another Business Hiring?
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              Share a ready-made invitation via WhatsApp or email with schools, hospitals, NGOs,
              hotels, factories, farms, or SMEs in your district.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('invite-employer')}
              className="w-full py-2.5 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] cursor-pointer"
            >
              Open Employer Invitation Tools
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
