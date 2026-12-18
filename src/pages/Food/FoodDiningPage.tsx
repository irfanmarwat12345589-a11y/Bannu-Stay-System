import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Utensils } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { fetchAllAvailableFoodMenus } from '../../services/firestoreService';
import { fetchBannuGuide, type BannuGuideResponse } from '../../services/apiService';
import type { FoodCategory, FoodMenuItem, FoodPricingType } from '../../types';
import { formatPKR } from '../../utils/dateUtils';

const CATEGORIES: ('all' | FoodCategory)[] = [
  'all',
  'breakfast',
  'lunch',
  'dinner',
  'restaurant',
  'room_service',
  'takeaway',
];

export const FoodDiningPage: React.FC = () => {
  const { t } = useLanguage();
  const [items, setItems] = useState<FoodMenuItem[]>([]);
  const [guide, setGuide] = useState<BannuGuideResponse | null>(null);
  const [category, setCategory] = useState<'all' | FoodCategory>('all');
  const [pricingFilter, setPricingFilter] = useState<'all' | FoodPricingType>('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetchAllAvailableFoodMenus(100).catch(() => []),
      fetchBannuGuide().catch(() => null),
    ]).then(([res, g]) => {
      setItems(res);
      setGuide(g);
      setLoading(false);
    });
  }, []);

  const filtered = items.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (pricingFilter !== 'all' && item.pricingType !== pricingFilter) return false;
    if (query.trim()) {
      const hay = `${item.name} ${item.hotelName || ''} ${item.description || ''}`.toLowerCase();
      if (!hay.includes(query.trim().toLowerCase())) return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F4F7FB]">
      <section className="relative bg-[#0B2545] text-white py-14">
        <img
          src="/src/assets/images/dining_pakistani_feast_1797444288638.jpg"
          alt="Bannu Traditional Dining"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold mb-2">
            {t('nav.foodDining')}
          </h1>
          <p className="text-slate-200 max-w-2xl text-sm sm:text-base">
            Explore hotel restaurants, breakfast options, room service, and traditional Bannu dishes across participating properties.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Search & Filter Bar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  category === cat
                    ? 'bg-[#0B2545] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search dish or hotel..."
                className="ps-9 pe-3 py-2 rounded-lg border border-slate-300 text-xs"
              />
            </div>
            <select
              value={pricingFilter}
              onChange={(e) => setPricingFilter(e.target.value as 'all' | FoodPricingType)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-semibold"
            >
              <option value="all">All Pricing Types</option>
              <option value="included">Included in Stay</option>
              <option value="paid">Charged Separately</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl h-44 animate-pulse border border-slate-200" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
            <Utensils className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h2 className="font-display text-lg font-bold text-[#0B2545] mb-1">
              No matching food menu items found
            </h2>
            <p className="text-sm text-slate-600">
              Hotel owners and administrators can add hotel dining menus from their dashboards.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col"
              >
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-40 object-cover"
                  />
                )}
                <div className="p-5 flex flex-col flex-1">
                  <div className="text-xs text-slate-500 mb-1 capitalize">
                    {item.category.replace('_', ' ')}
                    {item.hotelName ? ` · ${item.hotelName}` : ''}
                    {item.isDemo ? ' · DEMO' : ''}
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0B2545] mb-1">
                    {item.name}
                  </h3>
                  {item.description && (
                    <p className="text-xs text-slate-600 mb-3 flex-1">{item.description}</p>
                  )}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <span className="text-sm font-bold text-emerald-700 tabular-nums">
                      {item.pricingType === 'included'
                        ? t('hotel.foodIncluded')
                        : item.pricingType === 'unavailable'
                        ? t('hotel.foodUnavailable')
                        : formatPKR(item.price)}
                    </span>
                    <Link
                      to={`/hotels/${item.hotelId}`}
                      className="text-xs font-semibold text-[#0B2545] hover:underline"
                    >
                      View Hotel →
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bannu Culinary Heritage */}
        {guide && (
          <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-xl font-extrabold text-[#0B2545]">
              Bannu Culinary Heritage
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {guide.culinarySpecialties.map((dish) => (
                <div key={dish.name} className="p-4 rounded-xl bg-[#F4F7FB] border border-slate-200">
                  <h3 className="font-bold text-sm text-[#0B2545] mb-1">{dish.name}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{dish.note}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
