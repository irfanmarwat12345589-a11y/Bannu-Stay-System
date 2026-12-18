import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  Heart,
  MapPin,
  Scale,
  ShieldCheck,
  Star,
  Utensils,
} from 'lucide-react';
import type { Hotel } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useCompare } from '../contexts/CompareContext';
import { useFavorites } from '../contexts/FavoritesContext';
import { formatPKR } from '../utils/dateUtils';

interface HotelCardProps {
  hotel: Hotel;
}

export const HotelCard: React.FC<HotelCardProps> = ({ hotel }) => {
  const { t } = useLanguage();
  const { isInCompare, toggleCompare } = useCompare();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [imgFailed, setImgFailed] = useState(false);
  const [limitMsg, setLimitMsg] = useState(false);
  const compared = isInCompare(hotel.id);
  const saved = isFavorite(hotel.id);

  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    const res = toggleCompare(hotel);
    if (res.limitReached) {
      setLimitMsg(true);
      setTimeout(() => setLimitMsg(false), 2200);
    }
  };

  return (
    <article className="bg-white rounded-xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col overflow-hidden group">
      {/* Cover Image with Zero-Broken-Image fallback */}
      <div className="relative aspect-[4/3] bg-gradient-to-br from-[#0B2545] to-[#1D4E89] overflow-hidden">
        {hotel.coverImage && !imgFailed ? (
          <img
            src={hotel.coverImage}
            alt={hotel.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-white/80 p-4 text-center">
            <Building2 className="w-10 h-10 mb-2 text-[#F7C443]" />
            <span className="text-sm font-semibold line-clamp-1">{hotel.name}</span>
          </div>
        )}

        {/* Top Corner Single Status Label (Demo or Verified) */}
        {hotel.isDemo ? (
          <span className="absolute top-3 start-3 px-2.5 py-1 rounded-md bg-amber-500 text-[#0B2545] text-[11px] font-bold tracking-wide shadow-sm">
            {t('home.demoLabel')}
          </span>
        ) : hotel.verificationStatus === 'verified' ? (
          <span className="absolute top-3 start-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0B2545]/90 text-[#F7C443] text-[11px] font-semibold shadow-sm">
            <ShieldCheck className="w-3.5 h-3.5" />
            {t('home.verifiedLabel')}
          </span>
        ) : null}

        {/* Top End Actions: Save Heart + Compare */}
        <div className="absolute top-3 end-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              toggleFavorite(hotel.id);
            }}
            title={saved ? 'Remove from Saved' : 'Save Hotel'}
            className={`p-1.5 rounded-lg transition-colors shadow-sm ${
              saved
                ? 'bg-rose-600 text-white'
                : 'bg-[#0B2545]/80 text-white hover:bg-[#0B2545]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-white' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleCompare}
            title={t('home.compareAdd')}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors shadow-sm ${
              compared
                ? 'bg-[#F7C443] text-[#0B2545]'
                : 'bg-[#0B2545]/80 text-white hover:bg-[#0B2545]'
            }`}
          >
            {compared ? <Check className="w-3.5 h-3.5" /> : <Scale className="w-3.5 h-3.5" />}
            <span>{compared ? t('home.compareAdded') : t('home.compareAdd')}</span>
          </button>
        </div>

        {limitMsg && (
          <div className="absolute bottom-2 inset-x-3 bg-[#0B2545]/95 text-white text-[11px] px-2.5 py-1.5 rounded-md text-center">
            Max 3 hotels can be compared at once.
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h3 className="font-display text-base sm:text-lg font-bold text-[#0B2545] leading-snug line-clamp-1">
            {hotel.name}
          </h3>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-600 mb-2.5">
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate">
            {hotel.area}, {hotel.city}
          </span>
        </div>

        {/* Rating (only when verified reviews exist) */}
        <div className="flex items-center gap-2 text-xs mb-3 min-h-[20px]">
          {hotel.reviewCount && hotel.reviewCount > 0 && hotel.ratingAverage ? (
            <div className="inline-flex items-center gap-1 font-semibold text-[#0B2545] tabular-nums">
              <Star className="w-3.5 h-3.5 fill-[#F7C443] text-[#F7C443]" />
              <span>{hotel.ratingAverage.toFixed(1)}</span>
              <span className="text-slate-500 font-normal">({hotel.reviewCount})</span>
            </div>
          ) : (
            <span className="text-slate-500">{t('home.noReviewsYet')}</span>
          )}
          {hotel.foodAvailable && (
            <>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-slate-600">
                <Utensils className="w-3 h-3 text-[#0B2545]" />
                {t('nav.foodDining')}
              </span>
            </>
          )}
        </div>

        {/* Starting Price */}
        <div className="mb-3">
          {hotel.startingPrice && hotel.startingPrice > 0 ? (
            <div className="flex items-baseline gap-1 tabular-nums">
              <span className="text-base sm:text-lg font-bold text-emerald-700">
                {formatPKR(hotel.startingPrice)}
              </span>
              <span className="text-xs text-slate-500">{t('home.perNight')}</span>
            </div>
          ) : (
            <span className="text-sm font-medium text-slate-600">{t('home.priceOnRequest')}</span>
          )}
        </div>

        {/* Clean Unboxed Facilities */}
        {hotel.facilities && hotel.facilities.length > 0 && (
          <p className="text-xs text-slate-500 mb-4 line-clamp-1">
            {hotel.facilities.slice(0, 4).join(' · ')}
          </p>
        )}

        <div className="mt-auto">
          <Link
            to={`/hotels/${hotel.id}`}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#133A68] transition-colors"
          >
            <span>{t('home.viewDetails')}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </Link>
        </div>
      </div>
    </article>
  );
};
