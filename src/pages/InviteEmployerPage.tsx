import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  Copy,
  Mail,
  MessageCircle,
  Share2,
} from 'lucide-react';
import { AppPage, EmployerInvitation } from '../types';
import { listEmployerInvitations } from '../lib/db';
import { useAuth } from '../context/AuthContext';

interface InviteEmployerPageProps {
  onNavigate: (page: AppPage) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const TARGET_SECTORS = [
  'Companies',
  'NGOs',
  'Schools',
  'Universities',
  'Hospitals',
  'Hotels',
  'Restaurants',
  'Supermarkets',
  'Factories',
  'Farms',
  'Construction Companies',
  'Recruitment Agencies',
  'Small & Medium Businesses',
];

const DEFAULT_TEMPLATES = [
  {
    id: 'general',
    title: 'General Business Invitation',
    targetSector: 'All Businesses',
    referralCode: 'general-ug',
    message:
      'Hello! Are you hiring in Uganda? Join Promax Jobs Uganda — Connecting Uganda to Jobs. Employer registration and basic job posting are currently free. Register your business to reach qualified candidates across all 135 districts.',
  },
  {
    id: 'schools-hospitals',
    title: 'Schools, Universities & Hospitals',
    targetSector: 'Education & Healthcare',
    referralCode: 'edu-health',
    message:
      'Greetings! Invite your school, university, clinic, or hospital to recruit verified teachers, nurses, doctors, and support staff on Promax Jobs Uganda. Free registration for legitimate Ugandan institutions.',
  },
  {
    id: 'ngos',
    title: 'NGOs & Development Partners',
    targetSector: 'NGOs',
    referralCode: 'ngo-partners',
    message:
      'Hello team! Promax Jobs Uganda makes it simple for NGOs to advertise field, M&E, finance, and program vacancies across Kampala, Gulu, Mbarara, Mbale, Arua, and every district in Uganda.',
  },
  {
    id: 'sme-trade',
    title: 'Hotels, Factories, Farms & SMEs',
    targetSector: 'SMEs & Hospitality',
    referralCode: 'sme-uganda',
    message:
      'Hiring staff for your hotel, restaurant, supermarket, factory, farm, or growing business? Register free on Promax Jobs Uganda and start receiving direct applications without middlemen.',
  },
];

export function InviteEmployerPage({ onNavigate, onNotify }: InviteEmployerPageProps) {
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState<EmployerInvitation[]>([]);
  const [selectedId, setSelectedId] = useState('general');
  const [referralCode, setReferralCode] = useState('general-ug');
  const [messageText, setMessageText] = useState(DEFAULT_TEMPLATES[0].message);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    listEmployerInvitations()
      .then((rows) => {
        if (rows.length > 0) setCampaigns(rows.filter((c) => c.isActive));
      })
      .catch(() => {});
  }, []);

  const templates = useMemo(() => {
    if (campaigns.length > 0) {
      return [
        ...campaigns.map((c) => ({
          id: c.id,
          title: c.title,
          targetSector: c.targetSector,
          referralCode: c.referralCode,
          message: c.message,
        })),
        ...DEFAULT_TEMPLATES,
      ];
    }
    return DEFAULT_TEMPLATES;
  }, [campaigns]);

  const registrationLink = useMemo(() => {
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    const params = new URLSearchParams({ page: 'register-employer' });
    const cleanRef = referralCode.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (cleanRef) params.set('ref', cleanRef);
    return `${base}/?${params.toString()}`;
  }, [referralCode]);

  const fullShareText = `${messageText.trim()}\n\nRegister here: ${registrationLink}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(fullShareText)}`;
  const emailUrl = `mailto:?subject=${encodeURIComponent(
    'Invite Your Organisation to Promax Jobs Uganda'
  )}&body=${encodeURIComponent(fullShareText)}`;

  const handleSelectTemplate = (tpl: (typeof templates)[number]) => {
    setSelectedId(tpl.id);
    setMessageText(tpl.message);
    setReferralCode(tpl.referralCode || (user ? user.uid.slice(0, 8) : 'general-ug'));
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(registrationLink);
      setCopied(true);
      onNotify('success', 'Employer registration link copied.');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      onNotify('info', 'Could not access clipboard. Select and copy the link manually.');
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(fullShareText);
      onNotify('success', 'Full invitation message copied.');
    } catch {
      onNotify('info', 'Select the message text to copy it manually.');
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'Promax Jobs Uganda — Employer Registration',
          text: messageText.trim(),
          url: registrationLink,
        });
      } catch {
        // User cancelled native share sheet
      }
    } else {
      handleCopyMessage();
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">
      <section className="bg-[#0a2240] text-white rounded-xl p-6 sm:p-10 space-y-4">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight headline-balance">
          Invite an Employer to Promax Jobs Uganda
        </h1>
        <p className="text-sm sm:text-base text-slate-200 max-w-3xl leading-relaxed">
          Help grow legitimate job opportunities across Uganda by inviting businesses, NGOs, schools,
          hospitals, hotels, factories, farms, and recruitment agencies to register and post their
          vacancies. Invitations are shared directly by you — we never send spam or pretend messages
          were sent automatically.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4" />
            Share on WhatsApp
          </a>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] transition-colors cursor-pointer whitespace-nowrap"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Link Copied' : 'Copy Registration Link'}
          </button>
          <a
            href={emailUrl}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-white text-[#0a2240] text-sm font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap"
          >
            <Mail className="w-4 h-4" />
            Email Invitation
          </a>
          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-[#11325c] border border-blue-400/50 text-white text-sm font-semibold hover:bg-[#1a447a] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" />
            Share via Device
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Template Selector + Editor */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0a2240]">
              Choose & Customise Your Invitation Message
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Select a ready-made template or edit the text below before sharing on WhatsApp, SMS,
              or email.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {templates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleSelectTemplate(tpl)}
                className={`p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                  selectedId === tpl.id
                    ? 'border-[#1565d8] bg-blue-50'
                    : 'border-slate-200 bg-white hover:border-slate-400'
                }`}
              >
                <p className="font-display text-sm font-bold text-[#0a2240]">{tpl.title}</p>
                <p className="mt-0.5 text-xs text-slate-600">{tpl.targetSector}</p>
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="invite-ref" className="block text-xs font-semibold text-slate-800 mb-1.5">
              Referral Code (attached to the link for tracking in employer_requests)
            </label>
            <input
              id="invite-ref"
              type="text"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value)}
              placeholder="e.g. kampala-hotels"
              className="w-full sm:max-w-xs h-10 px-3 rounded-md border border-slate-300 font-mono text-sm text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="invite-message" className="block text-xs font-semibold text-slate-800 mb-1.5">
              Invitation Message
            </label>
            <textarea
              id="invite-message"
              rows={5}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="w-full p-3 rounded-md border border-slate-300 text-sm text-slate-900 leading-relaxed"
            />
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
            <p className="text-xs font-semibold text-slate-700">Direct Registration Link</p>
            <p className="text-xs sm:text-sm font-mono text-[#0a2240] break-all">
              {registrationLink}
            </p>
            <div className="pt-2 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleCopyMessage}
                className="px-4 py-2 rounded-md bg-[#0a2240] text-white text-xs font-semibold hover:bg-[#11325c] cursor-pointer"
              >
                Copy Full Message + Link
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Open WhatsApp
              </a>
            </div>
          </div>

          <p className="text-xs text-slate-600">
            Important: Clicking Share opens WhatsApp, your email app, or your phone’s share menu so
            you can review and send the invitation personally. No automated messages are sent.
          </p>
        </div>

        {/* Target Employers List */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#1565d8]" />
              <h2 className="font-display text-base font-bold text-[#0a2240]">
                Target Organisations
              </h2>
            </div>
            <ul className="grid grid-cols-1 gap-2 text-sm text-slate-800">
              {TARGET_SECTORS.map((sector) => (
                <li key={sector} className="pb-1.5 border-b border-slate-200 last:border-b-0">
                  {sector}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="font-display text-base font-bold text-[#0a2240]">
              Ready to Register Your Own Business?
            </h2>
            <p className="text-sm text-slate-700">
              Submit your employer verification request directly and reach candidates nationwide.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('auth-employer')}
              className="w-full py-2.5 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] cursor-pointer"
            >
              Register as Employer
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
