import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Filter, Heart, LayoutGrid, List, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useFavorites } from '../../contexts/FavoritesContext';
import { fetchAllActiveRooms, fetchPublishedHotels } from '../../services/firestoreService';
import type { Hotel, RoomType } from '../../types';
import { HotelCard } from '../../components/HotelCard';
import { HotelMap } from '../../components/HotelMap';
import { formatPKR } from '../../utils/dateUtils';

const AREAS = [
  'All Areas',
  'Circular Road',
  'Cantt Area',
  'Kohat Road',
  'Miranshah Road',
  'Lakki Gate',
  'Township',
];

const FACILITY_FILTERS = ['Wi-Fi', 'Parking', 'Air conditioning', 'Hot water', 'Restaurant', 'Backup electricity'];

export const HotelsListPage: React.FC = () => {
  const { t } = useLanguage();
  const { isFavorite } = useFavorites();
  const [searchParams, setSearchParams] = useSearchParams();

  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [rooms, setRooms] = useState<RoomType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showMap, setShowMap] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Filter states initialized from URL params
  const [keyword, setKeyword] = useState(searchParams.get('q') || '');
  const [area, setArea] = useState(searchParams.get('area') || 'All Areas');
  const [roomTypeFilter, setRoomTypeFilter] = useState(searchParams.get('roomType') || 'Any');
  const [guests, setGuests] = useState(Number(searchParams.get('guests') || 1));
  const [maxPrice, setMaxPrice] = useState<string>(searchParams.get('maxPrice') || '');
  const [acOnly, setAcOnly] = useState(searchParams.get('ac') === 'true');
  const [foodOnly, setFoodOnly] = useState(searchParams.get('food') === 'true');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(searchParams.get('saved') === 'true');
  const [selectedFacility, setSelectedFacility] = useState('');
  const [sortBy, setSortBy] = useState<'lowest_price' | 'highest_price' | 'name' | 'recent'>('recent');
  const [page, setPage] = useState(1);
  const pageSize = 9;

  useEffect(() => {
    let active = true;
    Promise.all([fetchPublishedHotels(100), fetchAllActiveRooms(200)])
      .then(([hList, rList]) => {
        if (active) {
          setHotels(hList);
          setRooms(rList);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const roomsByHotel = useMemo(() => {
    const map = new Map<string, RoomType[]>();
    for (const r of rooms) {
      const arr = map.get(r.hotelId) || [];
      arr.push(r);
      map.set(r.hotelId, arr);
    }
    return map;
  }, [rooms]);

  const filteredHotels = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    const maxP = maxPrice ? Number(maxPrice) : null;

    const result = hotels.filter((hotel) => {
      if (savedOnly && !isFavorite(hotel.id)) return false;
      if (verifiedOnly && hotel.verificationStatus !== 'verified') return false;
      if (kw) {
        const hay = `${hotel.name} ${hotel.area} ${hotel.address || ''} ${hotel.shortDescription || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      if (area && area !== 'All Areas' && hotel.area.toLowerCase() !== area.toLowerCase()) {
        return false;
      }
      if (foodOnly && !hotel.foodAvailable) return false;
      if (selectedFacility && !(hotel.facilities || []).includes(selectedFacility)) {
        return false;
      }

      const hRooms = roomsByHotel.get(hotel.id) || [];

      if (guests > 1 && hRooms.length > 0) {
        const canFit = hRooms.some((r) => r.maxAdults + r.maxChildren >= guests && r.totalRooms > 0);
        if (!canFit) return false;
      }

      if (acOnly) {
        const hasAc =
          (hotel.facilities || []).includes('Air conditioning') ||
          hRooms.some((r) => r.acStatus);
        if (!hasAc) return false;
      }

      if (roomTypeFilter && roomTypeFilter !== 'Any') {
        const rtLower = roomTypeFilter.toLowerCase();
        if (rtLower === 'ac') {
          if (!hRooms.some((r) => r.acStatus)) return false;
        } else if (rtLower === 'non-ac') {
          if (!hRooms.some((r) => !r.acStatus)) return false;
        } else {
          const hasMatch = hRooms.some((r) => r.name.toLowerCase().includes(rtLower));
          if (!hasMatch && hRooms.length > 0) return false;
        }
      }

      if (maxP && !Number.isNaN(maxP)) {
        const effectiveMin =
          hRooms.length > 0
            ? Math.min(...hRooms.map((r) => r.pricePerNight))
            : hotel.startingPrice;
        if (effectiveMin !== undefined && effectiveMin > maxP) return false;
      }

      return true;
    });

    result.sort((a, b) => {
      if (sortBy === 'lowest_price') {
        return (a.startingPrice ?? 999999) - (b.startingPrice ?? 999999);
      }
      if (sortBy === 'highest_price') {
        return (b.startingPrice ?? 0) - (a.startingPrice ?? 0);
      }
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      return 0;
    });

    return result;
  }, [hotels, roomsByHotel, keyword, area, foodOnly, verifiedOnly, savedOnly, selectedFacility, guests, acOnly, roomTypeFilter, maxPrice, sortBy, isFavorite]);

  const totalPages = Math.max(1, Math.ceil(filteredHotels.length / pageSize));
  const paginatedHotels = filteredHotels.slice((page - 1) * pageSize, page * pageSize);

  const resetFilters = () => {
    setKeyword('');
    setArea('All Areas');
    setRoomTypeFilter('Any');
    setGuests(1);
    setMaxPrice('');
    setAcOnly(false);
    setFoodOnly(false);
    setVerifiedOnly(false);
    setSavedOnly(false);
    setSelectedFacility('');
    setSearchParams({});
    setPage(1);
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
              {savedOnly ? t('nav.saved') : t('nav.allHotels')}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {filteredHotels.length} published {filteredHotels.length === 1 ? 'hotel' : 'hotels'} in Bannu
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex bg-white rounded-lg border border-slate-300 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded ${viewMode === 'grid' ? 'bg-[#0B2545] text-white' : 'text-slate-600'}`}
                title="Grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-[#0B2545] text-white' : 'text-slate-600'}`}
                title="List view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowMap((prev) => !prev)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-[#0B2545] hover:bg-slate-50"
            >
              {showMap ? 'Hide Map' : 'Show Map'}
            </button>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-[#0B2545]"
            >
              <option value="recent">{t('search.sortRecent')}</option>
              <option value="lowest_price">{t('search.sortLowest')}</option>
              <option value="highest_price">{t('search.sortHighest')}</option>
              <option value="name">{t('search.sortName')}</option>
            </select>
          </div>
        </div>

        {showMap && (
          <div className="mb-6 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <HotelMap hotels={filteredHotels} heightClass="h-[360px]" />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar Filters */}
          <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display font-bold text-[#0B2545]">
                <SlidersHorizontal className="w-4 h-4" />
                <span>{t('common.filter')}</span>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-slate-500 hover:text-[#0B2545] inline-flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('common.search')}
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => {
                    setKeyword(e.target.value);
                    setPage(1);
                  }}
                  placeholder={t('search.keywordPlaceholder')}
                  className="w-full ps-9 pe-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2545]/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('search.areaLabel')}
              </label>
              <select
                value={area}
                onChange={(e) => {
                  setArea(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t('search.roomType')}
              </label>
              <select
                value={roomTypeFilter}
                onChange={(e) => {
                  setRoomTypeFilter(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {['Any', 'Single', 'Double', 'Twin', 'Family', 'VIP', 'AC', 'Non-AC'].map((rt) => (
                  <option key={rt} value={rt}>
                    {rt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Price Presets (PKR)
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {[
                  ['', 'All'],
                  ['7000', '≤ 7,000'],
                  ['10000', '≤ 10,000'],
                  ['15000', '≤ 15,000'],
                ].map(([val, label]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setMaxPrice(val);
                      setPage(1);
                    }}
                    className={`px-2 py-1 rounded text-[11px] font-semibold border ${
                      maxPrice === val
                        ? 'bg-[#0B2545] text-white border-[#0B2545]'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    {t('search.guests')}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={guests}
                    onChange={(e) => setGuests(Math.max(1, Number(e.target.value)))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Max PKR
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="10000"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={savedOnly}
                  onChange={(e) => setSavedOnly(e.target.checked)}
                />
                <span className="inline-flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 text-rose-600" />
                  Saved Hotels Only
                </span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => setVerifiedOnly(e.target.checked)}
                />
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                  Verified Hotels Only
                </span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acOnly}
                  onChange={(e) => setAcOnly(e.target.checked)}
                />
                <span>{t('search.acOnly')}</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={foodOnly}
                  onChange={(e) => setFoodOnly(e.target.checked)}
                />
                <span>{t('search.foodOnly')}</span>
              </label>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <label className="block text-xs font-bold text-slate-700 mb-2">
                {t('hotel.facilitiesTab')}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {FACILITY_FILTERS.map((fac) => (
                  <button
                    key={fac}
                    type="button"
                    onClick={() => setSelectedFacility((prev) => (prev === fac ? '' : fac))}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                      selectedFacility === fac
                        ? 'bg-[#0B2545] text-white border-[#0B2545]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {fac}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Hotel Grid or List */}
          <div className="lg:col-span-9">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="bg-white rounded-xl border border-slate-200 h-80 animate-pulse" />
                ))}
              </div>
            ) : paginatedHotels.length > 0 ? (
              <>
                {viewMode === 'grid' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {paginatedHotels.map((hotel) => (
                      <HotelCard key={hotel.id} hotel={hotel} />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {paginatedHotels.map((hotel) => (
                      <div
                        key={hotel.id}
                        className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-4 items-stretch justify-between shadow-sm"
                      >
                        <div className="sm:w-52 h-36 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                          {hotel.coverImage ? (
                            <img
                              src={hotel.coverImage}
                              alt={hotel.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="flex-1 flex flex-col justify-between">
                          <div>
                            <div className="text-xs text-slate-500">
                              {hotel.area}, {hotel.city}
                              {hotel.isDemo ? ' · DEMO' : ''}
                            </div>
                            <h3 className="font-display text-lg font-bold text-[#0B2545]">
                              {hotel.name}
                            </h3>
                            <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                              {hotel.shortDescription || hotel.description}
                            </p>
                          </div>
                          <div className="text-xs text-slate-500 mt-2">
                            {(hotel.facilities || []).slice(0, 5).join(' · ')}
                          </div>
                        </div>
                        <div className="sm:w-44 flex flex-col justify-between sm:items-end border-t sm:border-t-0 pt-3 sm:pt-0">
                          <div className="text-base font-bold text-emerald-700 tabular-nums">
                            {hotel.startingPrice
                              ? `${formatPKR(hotel.startingPrice)} / night`
                              : t('home.priceOnRequest')}
                          </div>
                          <Link
                            to={`/hotels/${hotel.id}`}
                            className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold text-center"
                          >
                            {t('home.viewDetails')}
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-2">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPage(p)}
                        className={`w-9 h-9 rounded-lg text-sm font-semibold tabular-nums ${
                          p === page
                            ? 'bg-[#0B2545] text-white'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
                <Filter className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                <h3 className="font-display text-lg font-bold text-[#0B2545] mb-1">
                  {hotels.length === 0 ? t('home.emptyTitle') : 'No hotels match your current filters'}
                </h3>
                <p className="text-sm text-slate-600 mb-5 max-w-md mx-auto">
                  {hotels.length === 0
                    ? t('home.emptyDesc')
                    : 'Try clearing some filters or selecting another area in Bannu.'}
                </p>
                {hotels.length > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-sm font-semibold"
                  >
                    Clear All Filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
