import { Mail, MessageCircle, Phone, ShieldCheck } from 'lucide-react';
import { AppPage, DEFAULT_PLATFORM_SETTINGS, PlatformSettings } from '../types';
import { getSafeExternalUrl, getSafeMailtoHref, getSafeWhatsAppHref } from '../lib/validators';
import { AppIcon } from './AppIcon';

interface FooterProps {
  settings?: PlatformSettings;
  onNavigate: (page: AppPage) => void;
}

export function Footer({ settings = DEFAULT_PLATFORM_SETTINGS, onNavigate }: FooterProps) {
  const safeTerms = getSafeExternalUrl(settings.termsUrl);
  const safePrivacy = getSafeExternalUrl(settings.privacyUrl);
  const safeMailto = getSafeMailtoHref(settings.contactEmail);
  const safeWhatsApp = getSafeWhatsAppHref(settings.contactPhone);

  return (
    <footer className="bg-[#0a2240] text-slate-200 border-t border-[#1a447a]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-3 font-display text-xl font-extrabold tracking-tight text-white cursor-pointer group"
            >
              <AppIcon
                name="logo"
                className="w-11 h-11 shadow-md transition-transform group-hover:scale-105"
                decorative
              />
              <span>
                PROMAX JOBS <span className="text-blue-400">UGANDA</span>
              </span>
            </button>
            <p className="mt-2 text-sm font-semibold text-blue-300">
              {settings.slogan || 'Connecting Uganda to Jobs.'}
            </p>
            <p className="mt-3 text-sm text-slate-300 max-w-md leading-relaxed">
              {settings.aboutText || DEFAULT_PLATFORM_SETTINGS.aboutText}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2.5 text-xs text-slate-200">
              {safeMailto && (
                <a
                  href={safeMailto}
                  className="inline-flex items-center gap-1.5 hover:text-white underline-offset-2 hover:underline"
                >
                  <Mail className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>{settings.contactEmail}</span>
                </a>
              )}
              {settings.contactPhone && (
                <a
                  href={`tel:${settings.contactPhone.replace(/[^\d+]/g, '')}`}
                  className="inline-flex items-center gap-1.5 hover:text-white underline-offset-2 hover:underline"
                >
                  <Phone className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>{settings.contactPhone}</span>
                </a>
              )}
              {safeWhatsApp && (
                <a
                  href={safeWhatsApp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>WhatsApp Us</span>
                </a>
              )}
            </div>

            <div className="mt-4 inline-flex items-start gap-2 text-xs text-blue-100 max-w-md">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-blue-400" />
              <span>
                Safety notice: Never pay fees to apply, interview, or secure employment. Report any
                suspicious vacancy using the report option on its listing page.
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Job Seekers</h3>
            <ul className="space-y-2.5 text-sm text-slate-200">
              <li>
                <button type="button" onClick={() => onNavigate('browse')} className="hover:text-white cursor-pointer">
                  Browse All Jobs
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('career-advice')} className="hover:text-white cursor-pointer">
                  Career Advice
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('auth-seeker')} className="hover:text-white cursor-pointer">
                  Create Seeker Account
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('applications')} className="hover:text-white cursor-pointer">
                  Track Applications
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('saved-jobs')} className="hover:text-white cursor-pointer">
                  Saved Jobs
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">Employers</h3>
            <ul className="space-y-2.5 text-sm text-slate-200">
              <li>
                <button type="button" onClick={() => onNavigate('auth-employer')} className="hover:text-white cursor-pointer">
                  Employer Registration
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('invite-employer')} className="hover:text-white cursor-pointer">
                  Invite an Employer
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('employer-dashboard')} className="hover:text-white cursor-pointer">
                  Employer Dashboard
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('post-job')} className="hover:text-white cursor-pointer">
                  Post a Vacancy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('notifications')} className="hover:text-white cursor-pointer">
                  Notifications
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('messages')} className="hover:text-white cursor-pointer">
                  Messages
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('settings')} className="hover:text-white cursor-pointer">
                  Settings
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('support')} className="hover:text-white cursor-pointer">
                  Help & Support
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#1a447a] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p>© {new Date().getFullYear()} PROMAX JOBS UGANDA.</p>
            {safeTerms && (
              <a href={safeTerms} target="_blank" rel="noopener noreferrer" className="hover:text-white underline underline-offset-2">
                Terms
              </a>
            )}
            {safePrivacy && (
              <a href={safePrivacy} target="_blank" rel="noopener noreferrer" className="hover:text-white underline underline-offset-2">
                Privacy
              </a>
            )}
          </div>
          <p>
            Listings marked <strong className="text-white">[DEMO]</strong> are sample demonstration vacancies only and do not represent genuine employment offers.
          </p>
        </div>
      </div>
    </footer>
  );
}
