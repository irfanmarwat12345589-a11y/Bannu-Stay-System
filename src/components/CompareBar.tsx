import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Scale, X } from 'lucide-react';
import { useCompare } from '../contexts/CompareContext';
import { useLanguage } from '../contexts/LanguageContext';

export const CompareBar: React.FC = () => {
  const { compareHotels, removeCompare, clearCompare } = useCompare();
  const { t } = useLanguage();

  if (compareHotels.length === 0) return null;

  return (
    <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:end-6 z-40 max-w-xl bg-[#0B2545] text-white rounded-xl shadow-lg border border-white/15 p-3.5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 flex-wrap">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F7C443]">
          <Scale className="w-4 h-4" />
          <span>
            {t('nav.compare')} ({compareHotels.length}/3)
          </span>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {compareHotels.map((h) => (
            <span
              key={h.id}
              className="inline-flex items-center gap-1 bg-white/10 px-2 py-1 rounded text-xs max-w-[140px]"
            >
              <span className="truncate">{h.name}</span>
              <button
                type="button"
                onClick={() => removeCompare(h.id)}
                className="text-slate-300 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={clearCompare}
          className="text-xs text-slate-300 hover:text-white px-2 py-1"
        >
          {t('common.cancel')}
        </button>
        <Link
          to="/compare"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#F7C443] text-[#0B2545] text-xs font-bold hover:bg-[#E5B22E] transition-colors"
        >
          <span>{t('nav.compare')}</span>
          <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
        </Link>
      </div>
    </div>
  );
};
