import { useState } from 'react';
import { ArrowLeft, ArrowRight, ShieldCheck } from 'lucide-react';
import {
  Advertisement,
  AppPage,
  CAREER_ADVICE_ARTICLES,
  CareerArticle,
} from '../types';
import { AdBanner } from '../components/AdBanner';

interface CareerAdvicePageProps {
  ads: Advertisement[];
  onNavigate: (page: AppPage) => void;
}

export function CareerAdvicePage({ ads, onNavigate }: CareerAdvicePageProps) {
  const [selectedArticle, setSelectedArticle] = useState<CareerArticle | null>(null);
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());

  const careerAd = ads.find((a) => a.placement === 'career_banner');

  const markFailed = (id: string) => {
    setFailedImages((prev) => new Set(prev).add(id));
  };

  if (selectedArticle) {
    return (
      <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <button
          type="button"
          onClick={() => setSelectedArticle(null)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0a2240] mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Career Advice
        </button>

        <div className="text-xs font-semibold text-slate-500 mb-2">
          <span>{selectedArticle.category}</span>
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span>{selectedArticle.readTime}</span>
        </div>

        <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#0a2240] tracking-tight headline-balance">
          {selectedArticle.title}
        </h1>

        <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
          {selectedArticle.summary}
        </p>

        <div className="mt-6 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3] sm:aspect-[16/9]">
          {!failedImages.has(selectedArticle.id) ? (
            <img
              src={selectedArticle.image}
              alt={selectedArticle.title}
              referrerPolicy="no-referrer"
              onError={() => markFailed(selectedArticle.id)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#0a2240] to-[#1565d8] flex items-center justify-center text-white font-display text-xl font-bold p-6 text-center">
              {selectedArticle.category}
            </div>
          )}
        </div>

        <div className="mt-8 space-y-7">
          {selectedArticle.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="font-display text-xl font-bold text-[#0a2240] mb-2">
                {section.heading}
              </h2>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{section.body}</p>
            </section>
          ))}
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-slate-600">Ready to apply these tips to an open opportunity?</p>
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="px-5 py-2.5 rounded-lg bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] cursor-pointer whitespace-nowrap"
          >
            Browse Jobs
          </button>
        </div>
      </article>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-2xl mb-10">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0a2240] tracking-tight headline-balance">
          Career Advice for Uganda’s Job Market
        </h1>
        <p className="mt-3 text-base text-slate-600 leading-relaxed">
          Practical guidance on writing stronger CVs, succeeding in panel interviews, hiring fairly,
          and protecting yourself from recruitment fraud.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {CAREER_ADVICE_ARTICLES.map((article) => (
          <article
            key={article.id}
            className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-[#1565d8] transition-colors flex flex-col"
          >
            <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
              {!failedImages.has(article.id) ? (
                <img
                  src={article.image}
                  alt={article.title}
                  referrerPolicy="no-referrer"
                  onError={() => markFailed(article.id)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#0a2240] to-[#1565d8] flex items-center justify-center text-white font-display font-bold p-6 text-center">
                  {article.category}
                </div>
              )}
            </div>

            <div className="p-6 flex-1 flex flex-col justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-slate-500 mb-2">
                  <span>{article.category}</span>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span>{article.readTime}</span>
                </div>
                <h2 className="font-display text-xl font-bold text-[#0a2240] leading-snug">
                  {article.title}
                </h2>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{article.summary}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedArticle(article)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1565d8] hover:text-[#0f52b6] self-start cursor-pointer"
              >
                Read guide
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-12 bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start gap-3 max-w-2xl">
          <ShieldCheck className="w-6 h-6 text-[#1565d8] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-lg font-bold text-[#0a2240]">
              Job Seeker Safety Pledge
            </h2>
            <p className="mt-1 text-sm text-slate-600 leading-relaxed">
              PROMAX JOBS UGANDA never charges candidates to view vacancies or submit applications.
              Report any employer requesting mobile money or upfront processing fees immediately.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('browse')}
          className="px-5 py-2.5 rounded-lg bg-[#0a2240] text-white text-sm font-semibold hover:bg-[#11325c] whitespace-nowrap cursor-pointer"
        >
          Find Verified Jobs
        </button>
      </div>

      {careerAd && (
        <div className="mt-8">
          <AdBanner ad={careerAd} />
        </div>
      )}
    </div>
  );
}
