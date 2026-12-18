import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BedDouble,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Scale,
  Share2,
  ShieldCheck,
  Star,
  Utensils,
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { useCompare } from '../../contexts/CompareContext';
import { useFavorites } from '../../contexts/FavoritesContext';
import {
  fetchHotelById,
  fetchHotelFacilities,
  fetchHotelFoodMenus,
  fetchHotelReviews,
  fetchHotelRooms,
  fetchRoomInventoryRange,
  submitBookingRequest,
} from '../../services/firestoreService';
import { validateBookingQuote } from '../../services/apiService';
import type {
  DailyInventory,
  FacilityItem,
  FoodMenuItem,
  Hotel,
  Review,
  RoomType,
} from '../../types';
import {
  calculateNights,
  formatPKR,
  formatTelHref,
  formatTimestamp,
  formatWhatsAppHref,
  isValidPhone,
  todayISO,
  tomorrowISO,
} from '../../utils/dateUtils';
import { HotelMap } from '../../components/HotelMap';

export const HotelDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t } = useLanguage();
  const { firebaseUser, userProfile, isVerified } = useAuth();
  const { isInCompare, toggleCompare } = useCompare();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<RoomType[]>([]);
  const [menus, setMenus] = useState<FoodMenuItem[]>([]);
  const [facilities, setFacilities] = useState<FacilityItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'rooms' | 'food' | 'facilities' | 'rules' | 'reviews' | 'map'>('rooms');
  const [activePhoto, setActivePhoto] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Booking Request Form State
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [checkIn, setCheckIn] = useState(todayISO());
  const [checkOut, setCheckOut] = useState(tomorrowISO());
  const [numberOfRooms, setNumberOfRooms] = useState(1);
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [inventorySnap, setInventorySnap] = useState<DailyInventory[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState<{ id: string; ref: string } | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    Promise.all([
      fetchHotelById(id),
      fetchHotelRooms(id, false),
      fetchHotelFoodMenus(id, false),
      fetchHotelFacilities(id),
      fetchHotelReviews(id, false),
    ])
      .then(([h, r, m, f, rev]) => {
        if (!active) return;
        setHotel(h);
        setActivePhoto(h?.coverImage || h?.gallery?.[0] || '');
        setRooms(r);
        if (r.length > 0) setSelectedRoomId(r[0].id);
        setMenus(m);
        setFacilities(f);
        setReviews(rev);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (userProfile) {
      setCustomerName((prev) => prev || userProfile.fullName);
      setCustomerPhone((prev) => prev || userProfile.phone || '');
    } else if (firebaseUser?.displayName) {
      setCustomerName((prev) => prev || firebaseUser.displayName || '');
    }
  }, [userProfile, firebaseUser]);

  useEffect(() => {
    if (!selectedRoomId || !checkIn || !checkOut) return;
    fetchRoomInventoryRange(selectedRoomId, checkIn, checkOut)
      .then(setInventorySnap)
      .catch(() => setInventorySnap([]));
  }, [selectedRoomId, checkIn, checkOut]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] py-12 px-4">
        <div className="max-w-6xl mx-auto bg-white rounded-2xl p-8 animate-pulse h-96" />
      </div>
    );
  }

  if (!hotel) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] py-16 px-4 text-center">
        <Building2 className="w-12 h-12 text-slate-400 mx-auto mb-3" />
        <h1 className="font-display text-2xl font-bold text-[#0B2545] mb-2">Hotel Not Found</h1>
        <Link to="/hotels" className="text-sm font-semibold text-[#0B2545] underline">
          {t('nav.allHotels')}
        </Link>
      </div>
    );
  }

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId) || rooms[0];
  const nights = calculateNights(checkIn, checkOut);
  const maxBookedInRange =
    inventorySnap.length > 0 ? Math.max(...inventorySnap.map((d) => d.bookedRooms)) : 0;
  const availableRoomsCount = selectedRoom
    ? Math.max(0, selectedRoom.totalRooms - maxBookedInRange)
    : 0;
  const estimatedTotal =
    selectedRoom && nights > 0 ? selectedRoom.pricePerNight * nights * numberOfRooms : 0;

  const telHref = hotel.phone ? formatTelHref(hotel.phone) : null;
  const waHref = hotel.whatsapp
    ? formatWhatsAppHref(hotel.whatsapp, `Hello ${hotel.name}, I saw your listing on Bannu Hotel Stay System.`)
    : null;

  const hasCoords =
    typeof hotel.latitude === 'number' &&
    typeof hotel.longitude === 'number' &&
    !Number.isNaN(hotel.latitude) &&
    !Number.isNaN(hotel.longitude);

  const allPhotos = Array.from(
    new Set([hotel.coverImage, ...(hotel.gallery || [])].filter((x): x is string => Boolean(x))),
  );

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError('');
    setBookingSuccess(null);

    if (!firebaseUser || !isVerified) {
      setBookingError('Please sign in with a verified account to submit a booking request.');
      return;
    }
    if (!selectedRoom) {
      setBookingError('Please select an active room type.');
      return;
    }
    if (nights <= 0) {
      setBookingError('Check-out date must be at least 1 night after check-in.');
      return;
    }
    if (numberOfRooms > availableRoomsCount) {
      setBookingError(`Only ${availableRoomsCount} room(s) are currently available for these dates.`);
      return;
    }
    if (!customerName.trim() || !isValidPhone(customerPhone)) {
      setBookingError('Please provide your full name and a valid phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const serverCheck = await validateBookingQuote({
        checkIn,
        checkOut,
        numberOfRooms,
        pricePerNight: selectedRoom.pricePerNight,
        adults,
        children,
        maxAdults: selectedRoom.maxAdults,
        maxChildren: selectedRoom.maxChildren,
        customerPhone: customerPhone.trim(),
      });
      if (!serverCheck.valid) {
        setBookingError(serverCheck.error || 'Booking validation failed.');
        setSubmitting(false);
        return;
      }

      const res = await submitBookingRequest({
        customerId: firebaseUser.uid,
        hotel,
        roomType: selectedRoom,
        checkIn,
        checkOut,
        numberOfRooms,
        adults,
        children,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        specialRequests: specialRequests.trim(),
      });
      setBookingSuccess({ id: res.id, ref: res.bookingReference });
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Unable to submit booking request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          to="/hotels"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B2545] hover:underline mb-5"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{t('nav.allHotels')}</span>
        </Link>

        {/* Top Hotel Overview Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 bg-[#0B2545] flex flex-col">
              <div className="relative flex-1 min-h-[260px] lg:min-h-[340px]">
                {activePhoto ? (
                  <img
                    src={activePhoto}
                    alt={hotel.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/70">
                    <Building2 className="w-16 h-16 text-[#F7C443]" />
                  </div>
                )}
                {hotel.isDemo && (
                  <span className="absolute top-4 start-4 px-3 py-1 rounded-md bg-amber-500 text-[#0B2545] text-xs font-bold">
                    {t('home.demoLabel')}
                  </span>
                )}
              </div>
              {allPhotos.length > 1 && (
                <div className="bg-[#081C38] p-2.5 flex items-center gap-2 overflow-x-auto">
                  {allPhotos.map((photo, idx) => (
                    <button
                      key={`${photo}_${idx}`}
                      type="button"
                      onClick={() => setActivePhoto(photo)}
                      className={`w-16 h-12 rounded-md overflow-hidden border-2 shrink-0 ${
                        activePhoto === photo ? 'border-[#F7C443]' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={photo} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                  <span>{hotel.category || 'Hotel'}</span>
                  <span>·</span>
                  <span>{hotel.area}, {hotel.city}</span>
                  {hotel.verificationStatus === 'verified' && (
                    <>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {t('home.verifiedLabel')}
                      </span>
                    </>
                  )}
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B2545] mb-3">
                  {hotel.name}
                </h1>

                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                  {hotel.description || hotel.shortDescription}
                </p>

                <div className="flex flex-wrap items-center gap-4 text-sm mb-5">
                  {hotel.reviewCount && hotel.reviewCount > 0 ? (
                    <div className="inline-flex items-center gap-1.5 font-bold text-[#0B2545] tabular-nums">
                      <Star className="w-4 h-4 fill-[#F7C443] text-[#F7C443]" />
                      <span>{hotel.ratingAverage?.toFixed(1)}</span>
                      <span className="text-slate-500 font-normal">({hotel.reviewCount} reviews)</span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">{t('home.noReviewsYet')}</span>
                  )}
                  <div className="inline-flex items-center gap-1.5 text-slate-600 text-xs">
                    <MapPin className="w-4 h-4 text-[#0B2545]" />
                    <span>{hotel.address || `${hotel.area}, ${hotel.city}`}</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons: Call / WhatsApp / Save / Compare / Share */}
              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                {telHref && (
                  <a
                    href={telHref}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-semibold hover:bg-[#133A68] transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                    <span>{t('hotel.callHotel')}</span>
                  </a>
                )}
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{t('hotel.whatsappHotel')}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => toggleFavorite(hotel.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border text-sm font-semibold ${
                    isFavorite(hotel.id)
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'border-slate-300 bg-white text-[#0B2545]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isFavorite(hotel.id) ? 'fill-rose-600 text-rose-600' : ''}`} />
                  <span>{isFavorite(hotel.id) ? 'Saved' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleCompare(hotel)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-[#0B2545] text-sm font-semibold hover:bg-slate-50"
                >
                  <Scale className="w-4 h-4" />
                  <span>{isInCompare(hotel.id) ? t('home.compareAdded') : t('home.compareAdd')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-[#0B2545] text-sm font-semibold hover:bg-slate-50"
                >
                  <Share2 className="w-4 h-4" />
                  <span>{copiedLink ? 'Link Copied' : 'Share'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content + Booking Request Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7 Cols: Tabs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-1.5 flex flex-wrap gap-1">
              {(
                [
                  ['rooms', t('hotel.roomsTab')],
                  ['food', t('hotel.foodTab')],
                  ['facilities', t('hotel.facilitiesTab')],
                  ['rules', t('hotel.rulesTab')],
                  ['reviews', t('hotel.reviewsTab')],
                  ['map', t('hotel.locationTab')],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                    activeTab === key
                      ? 'bg-[#0B2545] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Tab: Rooms */}
            {activeTab === 'rooms' && (
              <div className="space-y-4">
                {rooms.length === 0 ? (
                  <div className="bg-white rounded-xl border border-slate-200 p-6 text-sm text-slate-600">
                    No active room categories listed yet. Contact hotel directly for availability.
                  </div>
                ) : (
                  rooms.map((room) => (
                    <div
                      key={room.id}
                      className={`bg-white rounded-xl border p-5 transition-all ${
                        selectedRoomId === room.id
                          ? 'border-[#0B2545] ring-2 ring-[#0B2545]/10'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <BedDouble className="w-4 h-4 text-[#0B2545]" />
                            <h3 className="font-display text-lg font-bold text-[#0B2545]">
                              {room.name}
                            </h3>
                          </div>
                          {room.description && (
                            <p className="text-sm text-slate-600">{room.description}</p>
                          )}
                          <div className="text-xs text-slate-500 flex flex-wrap gap-3 pt-1">
                            <span>{room.acStatus ? t('hotel.ac') : t('hotel.nonAc')}</span>
                            <span>·</span>
                            <span>{room.bedType || 'Standard Bed'}</span>
                            <span>·</span>
                            <span>
                              {room.maxAdults} {t('hotel.adults')}, {room.maxChildren} {t('hotel.children')}
                            </span>
                            <span>·</span>
                            <span>{room.totalRooms} {t('hotel.totalRooms')}</span>
                          </div>
                        </div>
                        <div className="sm:text-end shrink-0">
                          <div className="text-xl font-bold text-emerald-700 tabular-nums">
                            {formatPKR(room.pricePerNight)}
                          </div>
                          <div className="text-xs text-slate-500 mb-3">{t('home.perNight')}</div>
                          <button
                            type="button"
                            onClick={() => setSelectedRoomId(room.id)}
                            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                              selectedRoomId === room.id
                                ? 'bg-[#F7C443] text-[#0B2545]'
                                : 'bg-[#0B2545] text-white hover:bg-[#133A68]'
                            }`}
                          >
                            {selectedRoomId === room.id ? 'Selected for Request' : 'Select Room'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Tab: Food */}
            {activeTab === 'food' && (
              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-display text-lg font-bold text-[#0B2545] flex items-center gap-2">
                    <Utensils className="w-5 h-5" />
                    <span>{t('hotel.foodTab')}</span>
                  </h3>
                  <span className="text-xs font-semibold text-slate-600">
                    {hotel.foodAvailable
                      ? hotel.foodIncludedInPrice
                        ? t('hotel.foodIncluded')
                        : t('hotel.foodPaid')
                      : t('hotel.foodUnavailable')}
                  </span>
                </div>
                {menus.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    {hotel.foodAvailable
                      ? 'On-site food service is available. Detailed menu items have not been uploaded yet.'
                      : t('hotel.foodUnavailable')}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {menus.map((item) => (
                      <div key={item.id} className="py-3.5 flex items-start justify-between gap-4">
                        <div>
                          <div className="font-semibold text-[#0B2545] text-sm">{item.name}</div>
                          {item.description && (
                            <p className="text-xs text-slate-600 mt-0.5">{item.description}</p>
                          )}
                          <div className="text-[11px] text-slate-500 mt-1 capitalize">
                            {item.category.replace('_', ' ')}
                            {item.dietaryInfo ? ` · ${item.dietaryInfo}` : ''}
                          </div>
                        </div>
                        <div className="text-end shrink-0">
                          {item.pricingType === 'included' ? (
                            <span className="text-xs font-semibold text-emerald-700">
                              {t('hotel.foodIncluded')}
                            </span>
                          ) : item.pricingType === 'unavailable' ? (
                            <span className="text-xs text-slate-500">{t('hotel.foodUnavailable')}</span>
                          ) : (
                            <span className="text-sm font-bold text-[#0B2545] tabular-nums">
                              {formatPKR(item.price)}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Facilities */}
            {activeTab === 'facilities' && (
              <div className="bg-white rounded-xl border border-slate-200 p-6">
                <h3 className="font-display text-lg font-bold text-[#0B2545] mb-4">
                  {t('hotel.facilitiesTab')}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(hotel.facilities || []).map((fac) => (
                    <div key={fac} className="flex items-center gap-2.5 text-sm text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{fac}</span>
                    </div>
                  ))}
                  {facilities.map((item) => (
                    <div key={item.id} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-medium">{item.name}</div>
                        {item.description && (
                          <div className="text-xs text-slate-500">{item.description}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab: Rules */}
            {activeTab === 'rules' && (
              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="text-xs text-slate-500">{t('hotel.checkInTime')}</div>
                    <div className="font-bold text-[#0B2545]">{hotel.checkInTime || '14:00'}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{t('hotel.checkOutTime')}</div>
                    <div className="font-bold text-[#0B2545]">{hotel.checkOutTime || '12:00'}</div>
                  </div>
                </div>
                {hotel.cancellationPolicy && (
                  <div>
                    <div className="font-semibold text-[#0B2545]">{t('hotel.cancellationPolicy')}</div>
                    <p className="text-slate-600 mt-0.5">{hotel.cancellationPolicy}</p>
                  </div>
                )}
                {hotel.childrenPolicy && (
                  <div>
                    <div className="font-semibold text-[#0B2545]">{t('hotel.childrenPolicy')}</div>
                    <p className="text-slate-600 mt-0.5">{hotel.childrenPolicy}</p>
                  </div>
                )}
                {hotel.familyPolicy && (
                  <div>
                    <div className="font-semibold text-[#0B2545]">{t('hotel.familyPolicy')}</div>
                    <p className="text-slate-600 mt-0.5">{hotel.familyPolicy}</p>
                  </div>
                )}
                {hotel.rules && (
                  <div>
                    <div className="font-semibold text-[#0B2545]">{t('hotel.otherRules')}</div>
                    <p className="text-slate-600 mt-0.5 whitespace-pre-line">{hotel.rules}</p>
                  </div>
                )}
              </div>
            )}

            {/* Tab: Reviews */}
            {activeTab === 'reviews' && (
              <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                <h3 className="font-display text-lg font-bold text-[#0B2545]">
                  {t('hotel.reviewsTab')}
                </h3>
                {reviews.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    No approved guest reviews yet. Only guests with completed stays can submit verified reviews.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {reviews.map((rev) => (
                      <div key={rev.id} className="py-4">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-sm text-[#0B2545]">
                            {rev.customerName} {rev.isDemo ? '(DEMO)' : ''}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0B2545] tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-[#F7C443] text-[#F7C443]" />
                            {rev.rating}/5
                          </span>
                        </div>
                        <p className="text-sm text-slate-600">{rev.comment}</p>
                        <div className="text-[11px] text-slate-400 mt-1">
                          {formatTimestamp(rev.createdAt)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Tab: Map */}
            {activeTab === 'map' && (
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-sm text-[#0B2545]">
                      {hotel.address || `${hotel.area}, ${hotel.city}`}
                    </div>
                    {hotel.addressDescription && (
                      <div className="text-xs text-slate-500">{hotel.addressDescription}</div>
                    )}
                  </div>
                  {hasCoords && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${hotel.latitude},${hotel.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold"
                    >
                      <span>Directions</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
                <HotelMap hotels={hasCoords ? [hotel] : []} heightClass="h-[320px]" />
              </div>
            )}
          </div>

          {/* Right 5 Cols: Booking Request Module */}
          <aside className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sticky top-24">
            <h2 className="font-display text-xl font-bold text-[#0B2545] mb-1">
              {t('booking.title')}
            </h2>
            <p className="text-xs text-slate-600 mb-5">{t('booking.subtitle')}</p>

            {bookingSuccess ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-emerald-800 font-bold">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>{t('booking.successTitle')}</span>
                </div>
                <p className="text-sm text-emerald-900">
                  {t('booking.referenceLabel')}:{' '}
                  <span className="font-mono font-bold">{bookingSuccess.ref}</span>
                </p>
                <p className="text-xs text-emerald-800">
                  Your request is currently <strong>Pending</strong>. Hotel management will confirm availability shortly.
                </p>
                <div className="flex gap-2 pt-2">
                  <Link
                    to="/dashboard"
                    className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold"
                  >
                    View My Bookings
                  </Link>
                  <button
                    type="button"
                    onClick={() => setBookingSuccess(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700"
                  >
                    New Request
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('booking.selectRoom')}
                  </label>
                  <select
                    value={selectedRoomId}
                    onChange={(e) => setSelectedRoomId(e.target.value)}
                    disabled={rooms.length === 0}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm bg-white font-medium"
                  >
                    {rooms.length === 0 && <option>No active room types</option>}
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} — {formatPKR(r.pricePerNight)} / night
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      <Calendar className="w-3.5 h-3.5 inline me-1" />
                      {t('booking.checkInDate')}
                    </label>
                    <input
                      type="date"
                      value={checkIn}
                      min={todayISO()}
                      onChange={(e) => setCheckIn(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      <Calendar className="w-3.5 h-3.5 inline me-1" />
                      {t('booking.checkOutDate')}
                    </label>
                    <input
                      type="date"
                      value={checkOut}
                      min={checkIn || todayISO()}
                      onChange={(e) => setCheckOut(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                {selectedRoom && nights > 0 && (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs flex items-center justify-between">
                    <span className="text-slate-600">{t('hotel.availableNights')}:</span>
                    <span className={`font-bold tabular-nums ${availableRoomsCount > 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                      {availableRoomsCount} room(s)
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('booking.roomsCount')}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={Math.max(1, availableRoomsCount)}
                      value={numberOfRooms}
                      onChange={(e) => setNumberOfRooms(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('booking.adultsCount')}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={adults}
                      onChange={(e) => setAdults(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('booking.childrenCount')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={children}
                      onChange={(e) => setChildren(Math.max(0, Number(e.target.value)))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('booking.fullName')}
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('booking.phone')}
                    </label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+92 3XX XXXXXXX"
                      required
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('booking.specialRequests')}
                  </label>
                  <textarea
                    rows={2}
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>

                {selectedRoom && nights > 0 && (
                  <div className="bg-[#F4F7FB] rounded-xl p-4 space-y-1.5 text-sm border border-slate-200">
                    <div className="flex justify-between text-slate-600 tabular-nums">
                      <span>{t('booking.nightlyRate')}</span>
                      <span>{formatPKR(selectedRoom.pricePerNight)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600 tabular-nums">
                      <span>
                        {nights} {t('booking.nights')} × {numberOfRooms} room(s)
                      </span>
                      <span>{formatPKR(estimatedTotal)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-[#0B2545] pt-2 border-t border-slate-200 tabular-nums">
                      <span>{t('booking.estimatedTotal')}</span>
                      <span className="text-emerald-700">{formatPKR(estimatedTotal)}</span>
                    </div>
                  </div>
                )}

                {bookingError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                    {bookingError}
                  </div>
                )}

                {firebaseUser ? (
                  <button
                    type="submit"
                    disabled={submitting || rooms.length === 0 || availableRoomsCount === 0}
                    className="w-full py-3 rounded-xl bg-[#F7C443] text-[#0B2545] font-bold text-sm hover:bg-[#E5B22E] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {submitting ? t('common.loading') : t('booking.submitRequest')}
                  </button>
                ) : (
                  <Link
                    to="/login"
                    className="block w-full text-center py-3 rounded-xl bg-[#0B2545] text-white font-bold text-sm hover:bg-[#133A68] transition-colors"
                  >
                    {t('booking.loginToBook')}
                  </Link>
                )}
              </form>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
};
