import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Compass,
  Headphones,
  HelpCircle,
  MapPin,
  Search,
  Star,
  Users,
  Utensils,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { fetchPublishedHotels } from '../../services/firestoreService';
import { fetchBannuGuide, type BannuGuideResponse } from '../../services/apiService';
import type { Hotel } from '../../types';
import { HotelCard } from '../../components/HotelCard';
import { HotelMap } from '../../components/HotelMap';
import { todayISO, tomorrowISO } from '../../utils/dateUtils';

const BANNU_AREAS = [
  'Any Area',
  'Circular Road',
  'Cantt Area',
  'Kohat Road',
  'Miranshah Road',
  'Lakki Gate',
  'Township',
];

const ROOM_TYPES = ['Any', 'Single', 'Double', 'Twin', 'Family', 'VIP', 'AC', 'Non-AC'];

export const HomePage: React.FC = () => {
  const { t } = useLanguage();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [guide, setGuide] = useState<BannuGuideResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Search form state
  const [area, setArea] = useState('Any Area');
  const [checkIn, setCheckIn] = useState(todayISO());
  const [checkOut, setCheckOut] = useState(tomorrowISO());
  const [guests, setGuests] = useState('1');
  const [roomType, setRoomType] = useState('Any');

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchPublishedHotels(12).catch(() => []),
      fetchBannuGuide().catch(() => null),
    ]).then(([list, g]) => {
      if (active) {
        setHotels(list);
        setGuide(g);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (area && area !== 'Any Area') params.set('area', area);
    if (checkIn) params.set('checkIn', checkIn);
    if (checkOut) params.set('checkOut', checkOut);
    if (guests) params.set('guests', guests);
    if (roomType && roomType !== 'Any') params.set('roomType', roomType);
    navigate(`/hotels?${params.toString()}`);
  };

  const featuredHotels = hotels.slice(0, 6);

  return (
    <div className="min-h-screen bg-[#F4F7FB]">
      {/* HERO SECTION */}
      <section className="relative bg-[#081C38] text-white">
        <div className="absolute inset-0 overflow-hidden">
          <img
            src="/src/assets/images/hero_bannu_gateway_1797444287640.jpg"
            alt="Bannu Hospitality Gateway"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#081C38]/95 via-[#0B2545]/80 to-[#0B2545]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#081C38]/90 via-transparent to-[#081C38]/40" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-24 md:pt-16 md:pb-28">
          <div className="max-w-3xl">
            <p className="text-lg sm:text-xl font-semibold text-white/90 mb-1">
              {t('hero.welcome')}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.08] mb-4">
              <span className="text-[#F7C443]">{t('hero.title')}</span>
            </h1>
            <p className="text-base sm:text-lg text-slate-100 leading-relaxed mb-5 max-w-xl">
              {t('hero.subtitle')}
            </p>

            {/* Trust Highlights */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm font-medium text-slate-100 mb-6">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#F7C443]" />
                {t('hero.highlightVerified')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#F7C443]" />
                {t('hero.highlightPrices')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#F7C443]" />
                {t('hero.highlightHospitality')}
              </span>
            </div>

            {/* Quick Area Jump Links */}
            <div className="flex flex-wrap items-center gap-2 mb-6">
              <span className="text-xs text-slate-300 font-medium me-1">Popular Areas:</span>
              {['Circular Road', 'Cantt Area', 'Kohat Road', 'Township'].map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => navigate(`/hotels?area=${encodeURIComponent(a)}`)}
                  className="px-3 py-1 rounded-lg bg-white/10 hover:bg-[#F7C443] hover:text-[#0B2545] text-xs font-semibold text-white transition-colors border border-white/15 cursor-pointer"
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          {/* SEARCH PANEL */}
          <form
            onSubmit={handleSearch}
            className="bg-white text-[#0B2545] rounded-2xl shadow-xl border border-slate-200/80 p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
          >
            <div className="px-2 py-1">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 mb-1">
                <MapPin className="w-3.5 h-3.5 text-[#0B2545]" />
                {t('search.areaLabel')}
              </label>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full text-sm font-semibold text-[#0B2545] bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
              >
                {BANNU_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a === 'Any Area' ? `Bannu (${t('search.anyArea')})` : a}
                  </option>
                ))}
              </select>
            </div>

            <div className="px-2 py-1">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 mb-1">
                <Calendar className="w-3.5 h-3.5 text-[#0B2545]" />
                {t('search.checkIn')}
              </label>
              <input
                type="date"
                value={checkIn}
                min={todayISO()}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full text-sm font-medium text-[#0B2545] bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
              />
            </div>

            <div className="px-2 py-1">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 mb-1">
                <Calendar className="w-3.5 h-3.5 text-[#0B2545]" />
                {t('search.checkOut')}
              </label>
              <input
                type="date"
                value={checkOut}
                min={checkIn || todayISO()}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full text-sm font-medium text-[#0B2545] bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
              />
            </div>

            <div className="px-2 py-1">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 mb-1">
                <Users className="w-3.5 h-3.5 text-[#0B2545]" />
                {t('search.guests')}
              </label>
              <select
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
                className="w-full text-sm font-semibold text-[#0B2545] bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
              >
                <option value="1">1 {t('search.guestSingular')}</option>
                <option value="2">2 {t('search.guestPlural')}</option>
                <option value="3">3 {t('search.guestPlural')}</option>
                <option value="4">4+ {t('search.guestPlural')}</option>
              </select>
            </div>

            <div className="px-2 py-1">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 mb-1">
                <BedDouble className="w-3.5 h-3.5 text-[#0B2545]" />
                {t('search.roomType')}
              </label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
                className="w-full text-sm font-semibold text-[#0B2545] bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
              >
                {ROOM_TYPES.map((r) => (
                  <option key={r} value={r}>
                    {r === 'Any' ? t('search.anyRoomType') : r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <button
                type="submit"
                className="w-full h-[42px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#F7C443] text-[#0B2545] text-sm font-bold hover:bg-[#E5B22E] transition-colors shadow-sm cursor-pointer whitespace-nowrap"
              >
                <Search className="w-4 h-4" />
                <span>{t('search.searchBtn')}</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* FIVE SERVICE HIGHLIGHTS BAR */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 mb-10">
        <div className="bg-white rounded-2xl shadow-md border border-slate-200/70 px-4 py-4 sm:px-8 sm:py-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <Link to="/hotels" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-[#0B2545] text-white flex items-center justify-center shrink-0 group-hover:bg-[#133A68] transition-colors">
              <BedDouble className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-bold text-[#0B2545]">{t('highlights.findHotelsTitle')}</div>
              <div className="text-xs text-slate-500">{t('highlights.findHotelsDesc')}</div>
            </div>
          </Link>

          <Link to="/food" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-[#0B2545] text-white flex items-center justify-center shrink-0 group-hover:bg-[#133A68] transition-colors">
              <Utensils className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-bold text-[#0B2545]">{t('highlights.foodTitle')}</div>
              <div className="text-xs text-slate-500">{t('highlights.foodDesc')}</div>
            </div>
          </Link>

          <a href="#hotel-map" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-[#0B2545] text-white flex items-center justify-center shrink-0 group-hover:bg-[#133A68] transition-colors">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-bold text-[#0B2545]">{t('highlights.mapTitle')}</div>
              <div className="text-xs text-slate-500">{t('highlights.mapDesc')}</div>
            </div>
          </a>

          <Link to="/hotels" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-full bg-[#0B2545] text-white flex items-center justify-center shrink-0 group-hover:bg-[#133A68] transition-colors">
              <Star className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-bold text-[#0B2545]">{t('highlights.reviewsTitle')}</div>
              <div className="text-xs text-slate-500">{t('highlights.reviewsDesc')}</div>
            </div>
          </Link>

          <Link to="/contact" className="flex items-center gap-3 group col-span-2 sm:col-span-1">
            <div className="w-10 h-10 rounded-full bg-[#0B2545] text-white flex items-center justify-center shrink-0 group-hover:bg-[#133A68] transition-colors">
              <Headphones className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-bold text-[#0B2545]">{t('highlights.supportTitle')}</div>
              <div className="text-xs text-slate-500">{t('highlights.supportDesc')}</div>
            </div>
          </Link>
        </div>
      </section>

      {/* FEATURED HOTELS + HOTEL MAP SPLIT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8">
            <div className="flex items-center justify-between gap-4 mb-5">
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
                {t('home.featuredHeading')}
              </h2>
              <Link
                to="/hotels"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B2545] hover:text-[#1D4E89] whitespace-nowrap"
              >
                <span>{t('home.viewAll')}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="bg-white rounded-xl border border-slate-200 h-80 animate-pulse p-4 space-y-3"
                  >
                    <div className="h-40 bg-slate-200 rounded-lg" />
                    <div className="h-4 bg-slate-200 rounded w-3/4" />
                    <div className="h-3 bg-slate-200 rounded w-1/2" />
                    <div className="h-9 bg-slate-200 rounded-lg mt-6" />
                  </div>
                ))}
              </div>
            ) : featuredHotels.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                {featuredHotels.map((hotel) => (
                  <HotelCard key={hotel.id} hotel={hotel} />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
                <div className="w-12 h-12 rounded-xl bg-[#F4F7FB] text-[#0B2545] flex items-center justify-center mx-auto mb-3">
                  <Building2 className="w-6 h-6" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#0B2545] mb-2">
                  {t('home.emptyTitle')}
                </h3>
                <p className="text-sm text-slate-600 max-w-lg mx-auto mb-5">
                  {t('home.emptyDesc')}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {isAdmin ? (
                    <Link
                      to="/admin"
                      className="px-4 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#133A68]"
                    >
                      {t('nav.adminPanel')}
                    </Link>
                  ) : (
                    <Link
                      to="/owner/apply"
                      className="px-4 py-2.5 rounded-lg bg-[#F7C443] text-[#0B2545] text-sm font-bold hover:bg-[#E5B22E]"
                    >
                      {t('footer.registerHotel')}
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>

          <aside id="hotel-map" className="lg:col-span-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#0B2545]" />
                  <h3 className="font-display text-lg font-bold text-[#0B2545]">
                    {t('home.hotelMap')}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setMapExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B2545] hover:underline"
                >
                  <span>{mapExpanded ? t('common.close') : t('home.viewLargerMap')}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                </button>
              </div>
              <HotelMap
                hotels={hotels}
                heightClass={mapExpanded ? 'h-[480px]' : 'h-[320px]'}
              />
            </div>
          </aside>
        </div>
      </section>

      {/* EXPLORE BANNU STAY ZONES (FROM BACKEND API) */}
      {guide && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#0B2545]" />
              <h2 className="font-display text-2xl font-extrabold text-[#0B2545]">
                Explore Stays by Area in Bannu
              </h2>
            </div>
            <Link to="/about" className="text-sm font-semibold text-[#0B2545] hover:underline">
              Full City Guide →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {guide.areas.map((zone) => (
              <Link
                key={zone.name}
                to={`/hotels?area=${encodeURIComponent(zone.name)}`}
                className="bg-white rounded-xl border border-slate-200 p-5 hover:border-[#0B2545] transition-colors flex flex-col justify-between"
              >
                <div>
                  <h3 className="font-display font-bold text-[#0B2545] text-base mb-1.5">
                    {zone.name}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed mb-3">{zone.summary}</p>
                </div>
                <div className="text-[11px] text-slate-500 font-medium">
                  {zone.highlights.join(' · ')}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* PROMOTIONAL BANNER + WHY CHOOSE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 relative rounded-2xl overflow-hidden bg-[#0B2545] text-white shadow-sm min-h-[210px] flex items-center">
            <img
              src="/src/assets/images/promo_luxury_room_1797444289503.jpg"
              alt="Hotel Bedroom Suite"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#081C38]/95 via-[#0B2545]/80 to-transparent" />
            <div className="relative p-6 sm:p-8 max-w-lg">
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight mb-2">
                {t('home.promoTitle')}
              </h3>
              <p className="text-sm text-slate-200 mb-5">{t('home.promoSubtitle')}</p>
              <Link
                to="/hotels"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F7C443] text-[#0B2545] text-sm font-bold hover:bg-[#E5B22E] transition-colors"
              >
                <span>{t('home.exploreHotels')}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-7 flex flex-col justify-center">
            <h3 className="font-display text-xl font-bold text-[#0B2545] mb-4">
              {t('home.whyChooseHeading')}
            </h3>
            <ul className="space-y-3 text-sm font-medium text-slate-700">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#F7C443] shrink-0" />
                <span>{t('home.why1')}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#F7C443] shrink-0" />
                <span>{t('home.why2')}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#F7C443] shrink-0" />
                <span>{t('home.why3')}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#F7C443] shrink-0" />
                <span>{t('home.why4')}</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* FREQUENTLY ASKED QUESTIONS */}
      {guide && guide.faqs.length > 0 && (
        <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
            <div className="flex items-center gap-2 mb-5">
              <HelpCircle className="w-5 h-5 text-[#0B2545]" />
              <h2 className="font-display text-xl font-extrabold text-[#0B2545]">
                Booking & Stay Questions
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {guide.faqs.map((item, idx) => (
                <div key={item.q} className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenFaq((prev) => (prev === idx ? null : idx))}
                    className="w-full flex items-center justify-between gap-4 text-start font-semibold text-sm text-[#0B2545] py-1 cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform ${
                        openFaq === idx ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {openFaq === idx && (
                    <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                      {item.a}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
