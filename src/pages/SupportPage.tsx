import { useState } from 'react';
import { ChevronDown, ChevronUp, Mail, MessageCircle, Phone } from 'lucide-react';
import { AppPage, DEFAULT_PLATFORM_SETTINGS, PlatformSettings } from '../types';
import { getSafeMailtoHref, getSafeWhatsAppHref } from '../lib/validators';
import { AppIcon } from '../components/AppIcon';

interface SupportPageProps {
  settings?: PlatformSettings;
  onNavigate: (page: AppPage) => void;
}

const FAQS = [
  {
    q: 'Is applying for jobs on PROMAX JOBS UGANDA free?',
    a: 'Yes. Searching for jobs, creating a candidate profile, uploading your CV, and applying to vacancies is 100% free for all job seekers.',
  },
  {
    q: 'What should I do if an employer asks me for money or mobile money fees?',
    a: 'Stop all communication immediately and do not pay. Open the vacancy page and click Report to alert administrators so the account can be reviewed and removed.',
  },
  {
    q: 'How do employers get approved to post vacancies?',
    a: 'Create a standard account, complete the Employer Registration form with your organisation details and verification info, and wait for an administrator to approve your request.',
  },
  {
    q: 'Can I search for jobs in my specific district in Uganda?',
    a: 'Yes. The District selector includes all 135 official Ugandan districts grouped by region (Central, Eastern, Northern, and Western) plus Entebbe, Fort Portal, and Remote opportunities.',
  },
  {
    q: 'Why do some listings say Demonstration Vacancy?',
    a: 'Demonstration vacancies are clearly labelled sample records used only to test searching and application features. They are not genuine employment offers.',
  },
  {
    q: 'How do I invite another Ugandan company, school, NGO, or hospital?',
    a: 'Use the Invite Employer page to customize a message and share it via WhatsApp, email, or a referral registration link. Invitations are always sent by you directly.',
  },
];

export function SupportPage({
  settings = DEFAULT_PLATFORM_SETTINGS,
  onNavigate,
}: SupportPageProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const safeMailto = getSafeMailtoHref(settings.contactEmail);
  const safeWhatsApp = getSafeWhatsAppHref(settings.contactPhone);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-label="Return to Home"
          className="shrink-0 cursor-pointer transition-transform hover:scale-105"
        >
          <AppIcon name="support" className="w-11 h-11 shadow-sm" decorative />
        </button>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0a2240] tracking-tight">
            Help & Support Centre
          </h1>
          <p className="text-sm text-slate-700">
            Safety guidance, answers to common questions, and ways to reach the PROMAX JOBS UGANDA team.
          </p>
        </div>
      </div>

      {/* Fraud Safety Warning */}
      <div className="bg-amber-50 border border-amber-300 rounded-xl p-5 flex items-start gap-3.5">
        <AppIcon name="warning" className="w-9 h-9 shrink-0 mt-0.5 shadow-xs" decorative />
        <div className="space-y-1 text-sm text-amber-950">
          <h2 className="font-display font-bold">Job Seeker Safety Rule</h2>
          <p className="leading-relaxed">
            Never pay application fees, interview fees, medical booking fees, or mobile money
            deposits to secure a job. Legitimate employers will never charge candidates to apply.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* FAQ Accordion */}
        <section className="lg:col-span-7 space-y-3">
          <h2 className="font-display text-xl font-bold text-[#0a2240] mb-2">
            Frequently Asked Questions
          </h2>
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 shadow-xs">
            {FAQS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-slate-50"
                  >
                    <span className="text-sm font-bold text-[#0a2240]">{item.q}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#1565d8] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-600 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-slate-700 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Contact & Quick Actions */}
        <aside className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-xs">
            <h2 className="font-display text-lg font-bold text-[#0a2240]">Contact Support</h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              Reach out for employer verification questions, technical issues, or urgent safety concerns.
            </p>
            <div className="space-y-3 pt-1">
              {safeMailto && (
                <a
                  href={safeMailto}
                  className="flex items-center gap-2.5 text-sm font-semibold text-[#1565d8] hover:underline break-all"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>{settings.contactEmail}</span>
                </a>
              )}
              {settings.contactPhone && (
                <a
                  href={`tel:${settings.contactPhone.replace(/[^\d+]/g, '')}`}
                  className="flex items-center gap-2.5 text-sm font-semibold text-[#1565d8] hover:underline"
                >
                  <Phone className="w-4 h-4 shrink-0" />
                  <span>{settings.contactPhone}</span>
                </a>
              )}
              {safeWhatsApp && (
                <a
                  href={safeWhatsApp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Chat on WhatsApp</span>
                </a>
              )}
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#0a2240]">Quick Links</h2>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => onNavigate('browse')}
                className="w-full inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] cursor-pointer"
              >
                <AppIcon name="jobs" className="w-4 h-4" />
                Browse Jobs
              </button>
              <button
                type="button"
                onClick={() => onNavigate('auth-employer')}
                className="w-full inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#0a2240] text-white text-sm font-semibold hover:bg-[#11325c] cursor-pointer"
              >
                <AppIcon name="employer" className="w-4 h-4" />
                Employer Verification
              </button>
              <button
                type="button"
                onClick={() => onNavigate('career-advice')}
                className="w-full inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-white border border-slate-300 text-[#0a2240] text-sm font-semibold hover:border-[#1565d8] cursor-pointer"
              >
                <AppIcon name="applications" className="w-4 h-4" />
                Career Advice
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
