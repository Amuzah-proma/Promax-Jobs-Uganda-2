import { ExternalLink } from 'lucide-react';
import { Advertisement } from '../types';

export function AdBanner({ ad, compact = false }: { ad: Advertisement; compact?: boolean }) {
  const safeHref =
    ad.targetUrl && (ad.targetUrl.startsWith('https://') || ad.targetUrl.startsWith('http://'))
      ? ad.targetUrl
      : '';

  return (
    <aside
      aria-label="Sponsored notice"
      className={`bg-slate-50 border border-slate-200 rounded-xl ${
        compact ? 'p-4' : 'p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4'
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-500 mb-1">
          Sponsored · {ad.sponsorName}
        </p>
        <h3 className={`font-display font-bold text-[#0a2240] ${compact ? 'text-base' : 'text-lg'}`}>
          {ad.title}
        </h3>
        {ad.description && (
          <p className="mt-1 text-sm text-slate-600 leading-relaxed">{ad.description}</p>
        )}
      </div>
      {safeHref && (
        <a
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-white border border-slate-300 text-sm font-semibold text-[#0a2240] hover:border-[#1565d8] hover:text-[#1565d8] transition-colors whitespace-nowrap shrink-0 ${
            compact ? 'mt-3 w-full' : ''
          }`}
        >
          {ad.ctaLabel || 'Learn More'}
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      )}
    </aside>
  );
}
