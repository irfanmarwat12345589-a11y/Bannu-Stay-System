import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BedDouble,
  Building2,
  CalendarCheck,
  Check,
  ExternalLink,
  Image as ImageIcon,
  Plus,
  Search,
  Settings,
  Star,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {
  cancelBookingWithInventoryRestoration,
  completeBooking,
  confirmBookingWithInventoryTransaction,
  deleteFacility,
  deleteFoodMenuItem,
  deleteRoomType,
  fetchHotelBookings,
  fetchHotelDailyInventory,
  fetchHotelFacilities,
  fetchHotelFoodMenus,
  fetchHotelReviews,
  fetchHotelRooms,
  fetchOwnerHotels,
  rejectBookingRequest,
  saveFacility,
  saveFoodMenuItem,
  saveHotel,
  saveRoomType,
  setDailyInventoryTotal,
} from '../../services/firestoreService';
import type {
  Booking,
  DailyInventory,
  FacilityItem,
  FoodCategory,
  FoodMenuItem,
  FoodPricingType,
  Hotel,
  Review,
  RoomType,
} from '../../types';
import { formatPKR, todayISO } from '../../utils/dateUtils';
import { HotelEditorForm } from '../../components/HotelEditorForm';
import { ImageUploader } from '../../components/ImageUploader';

type OwnerTab =
  | 'overview'
  | 'profile'
  | 'photos'
  | 'rooms'
  | 'availability'
  | 'food'
  | 'facilities'
  | 'bookings'
  | 'reviews'
  | 'settings';

export const OwnerDashboard: React.FC = () => {
  const { firebaseUser, userProfile, isOwner } = useAuth();
  const [tab, setTab] = useState<OwnerTab>('overview');
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [selectedHotelId, setSelectedHotelId] = useState<string>('');
  const [rooms, setRooms] = useState<RoomType[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [menus, setMenus] = useState<FoodMenuItem[]>([]);
  const [facilities, setFacilities] = useState<FacilityItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [inventory, setInventory] = useState<DailyInventory[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  // Room Form
  const [roomName, setRoomName] = useState('');
  const [roomDesc, setRoomDesc] = useState('');
  const [roomPrice, setRoomPrice] = useState('8000');
  const [roomTotal, setRoomTotal] = useState('5');
  const [roomAdults, setRoomAdults] = useState('2');
  const [roomChildren, setRoomChildren] = useState('1');
  const [roomAc, setRoomAc] = useState(true);
  const [roomBed, setRoomBed] = useState('Double Bed');
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);

  // Availability Form
  const [invRoomId, setInvRoomId] = useState('');
  const [invDate, setInvDate] = useState(todayISO());
  const [invTotal, setInvTotal] = useState('5');

  // Food Menu Form
  const [foodName, setFoodName] = useState('');
  const [foodDesc, setFoodDesc] = useState('');
  const [foodCat, setFoodCat] = useState<FoodCategory>('restaurant');
  const [foodPricing, setFoodPricing] = useState<FoodPricingType>('paid');
  const [foodPrice, setFoodPrice] = useState('1200');

  // Facility Form
  const [facName, setFacName] = useState('');
  const [facDesc, setFacDesc] = useState('');

  // Booking search & filter
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<'all' | 'pending' | 'confirmed' | 'completed' | 'rejected' | 'cancelled'>('all');

  // Photos quick-add state
  const [newGalleryUrl, setNewGalleryUrl] = useState('');

  const loadHotels = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const list = await fetchOwnerHotels(firebaseUser.uid);
      setHotels(list);
      if (list.length > 0 && !selectedHotelId) {
        setSelectedHotelId(list[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, selectedHotelId]);

  const loadHotelData = useCallback(async (hotelId: string) => {
    if (!hotelId) return;
    const [r, b, m, f, rev, inv] = await Promise.all([
      fetchHotelRooms(hotelId, true),
      fetchHotelBookings(hotelId),
      fetchHotelFoodMenus(hotelId, true),
      fetchHotelFacilities(hotelId),
      fetchHotelReviews(hotelId, true),
      fetchHotelDailyInventory(hotelId),
    ]);
    setRooms(r);
    if (r.length > 0 && !invRoomId) setInvRoomId(r[0].id);
    setBookings(b);
    setMenus(m);
    setFacilities(f);
    setReviews(rev);
    setInventory(inv);
  }, [invRoomId]);

  useEffect(() => {
    loadHotels();
  }, [loadHotels]);

  useEffect(() => {
    if (selectedHotelId) {
      loadHotelData(selectedHotelId);
    }
  }, [selectedHotelId, loadHotelData]);

  if (!firebaseUser || !isOwner) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] py-16 px-4 text-center">
        <Building2 className="w-12 h-12 text-slate-400 mx-auto mb-3" />
        <h1 className="font-display text-2xl font-bold text-[#0B2545] mb-2">
          Hotel Owner Portal
        </h1>
        <p className="text-sm text-slate-600 mb-5 max-w-md mx-auto">
          Only administrator-approved hotel owners assigned to a property can manage hotel listings here.
        </p>
        <Link
          to="/owner/apply"
          className="px-5 py-2.5 rounded-xl bg-[#F7C443] text-[#0B2545] text-sm font-bold"
        >
          Apply as Hotel Owner
        </Link>
      </div>
    );
  }

  const activeHotel = hotels.find((h) => h.id === selectedHotelId) || hotels[0];

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeHotel) return;
    try {
      await saveRoomType(
        {
          hotelId: activeHotel.id,
          name: roomName,
          description: roomDesc,
          pricePerNight: Number(roomPrice),
          totalRooms: Number(roomTotal),
          maxAdults: Number(roomAdults),
          maxChildren: Number(roomChildren),
          acStatus: roomAc,
          bedType: roomBed,
          isActive: true,
          isDemo: activeHotel.isDemo,
        },
        editingRoomId || undefined,
      );
      setRoomName('');
      setRoomDesc('');
      setEditingRoomId(null);
      setMsg('Room type saved.');
      await loadHotelData(activeHotel.id);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed to save room.');
    }
  };

  const handleBookingAction = async (
    booking: Booking,
    action: 'confirm' | 'reject' | 'complete' | 'cancel',
  ) => {
    if (!activeHotel) return;
    const actorName = userProfile?.fullName || firebaseUser.displayName || 'Owner';
    try {
      if (action === 'confirm') {
        await confirmBookingWithInventoryTransaction(booking.id, firebaseUser.uid, actorName);
        setMsg(`Booking ${booking.bookingReference} confirmed and inventory locked.`);
      } else if (action === 'reject') {
        await rejectBookingRequest(booking.id, firebaseUser.uid, actorName);
        setMsg(`Booking ${booking.bookingReference} rejected.`);
      } else if (action === 'complete') {
        await completeBooking(booking.id, firebaseUser.uid, actorName);
        setMsg(`Booking ${booking.bookingReference} marked completed.`);
      } else if (action === 'cancel') {
        await cancelBookingWithInventoryRestoration(booking.id, firebaseUser.uid, actorName, true);
        setMsg(`Booking ${booking.bookingReference} cancelled and inventory restored.`);
      }
      await loadHotelData(activeHotel.id);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Booking update failed.');
    }
  };

  const pendingCount = bookings.filter((b) => b.status === 'pending').length;
  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
  const totalInventory = rooms.reduce((s, r) => s + (r.isActive ? r.totalRooms : 0), 0);
  const confirmedRevenue = bookings
    .filter((b) => b.status === 'confirmed' || b.status === 'completed')
    .reduce((sum, b) => sum + (b.estimatedTotal || 0), 0);

  const filteredBookings = bookings.filter((b) => {
    const matchStatus = bookingStatusFilter === 'all' || b.status === bookingStatusFilter;
    const q = bookingSearch.trim().toLowerCase();
    const matchQuery =
      !q ||
      b.bookingReference.toLowerCase().includes(q) ||
      b.customerName.toLowerCase().includes(q) ||
      b.roomTypeName.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  return (
    <div className="min-h-screen bg-[#F4F7FB]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 space-y-4">
          <div className="px-2">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Hotel Owner Portal
            </div>
            {hotels.length > 0 && (
              <select
                value={selectedHotelId}
                onChange={(e) => setSelectedHotelId(e.target.value)}
                className="mt-2 w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold text-[#0B2545] bg-slate-50"
              >
                {hotels.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <nav className="space-y-1">
            {(
              [
                ['overview', 'Overview'],
                ['bookings', `Booking Requests (${pendingCount})`],
                ['profile', 'My Hotel Profile'],
                ['photos', 'Hotel Photos'],
                ['rooms', 'Rooms & Prices'],
                ['availability', 'Availability'],
                ['food', 'Food Menu'],
                ['facilities', 'Facilities'],
                ['reviews', 'Hotel Reviews'],
                ['settings', 'Owner Settings'],
              ] as [OwnerTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`w-full text-start px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  tab === key
                    ? 'bg-[#0B2545] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Panel */}
        <main className="lg:col-span-9 space-y-6">
          {msg && (
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#0B2545] flex justify-between items-center">
              <span>{msg}</span>
              <button type="button" onClick={() => setMsg('')} className="font-bold">
                ×
              </button>
            </div>
          )}

          {loading ? (
            <div className="bg-white rounded-2xl p-8 h-64 animate-pulse" />
          ) : !activeHotel ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
              <p className="text-sm text-slate-600">
                No hotel is currently assigned to your account. Contact the administrator once your owner application is approved.
              </p>
            </div>
          ) : (
            <>
              {/* OVERVIEW */}
              {tab === 'overview' && (
                <div className="space-y-6">
                  <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-display text-2xl font-extrabold text-[#0B2545]">
                        {activeHotel.name}
                      </h1>
                      <p className="text-xs text-slate-500 mt-1">
                        Status: <strong className="capitalize">{activeHotel.status}</strong> · Verification:{' '}
                        <strong className="capitalize">{activeHotel.verificationStatus}</strong>
                      </p>
                    </div>
                    <Link
                      to={`/hotels/${activeHotel.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-bold text-[#0B2545] hover:bg-slate-50"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      View Public Listing
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Total Requests</div>
                      <div className="text-2xl font-extrabold text-[#0B2545] tabular-nums mt-1">
                        {bookings.length}
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Pending</div>
                      <div className="text-2xl font-extrabold text-amber-600 tabular-nums mt-1">
                        {pendingCount}
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Confirmed</div>
                      <div className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">
                        {confirmedCount}
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Confirmed Revenue</div>
                      <div className="text-lg font-extrabold text-emerald-700 tabular-nums mt-1">
                        {formatPKR(confirmedRevenue)}
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Room Types</div>
                      <div className="text-2xl font-extrabold text-[#0B2545] tabular-nums mt-1">
                        {rooms.length}
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Total Rooms</div>
                      <div className="text-2xl font-extrabold text-[#0B2545] tabular-nums mt-1">
                        {totalInventory}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* BOOKING REQUESTS */}
              {tab === 'bookings' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <CalendarCheck className="w-5 h-5 text-[#0B2545]" />
                      <h2 className="font-display text-lg font-bold text-[#0B2545]">
                        Booking Requests ({filteredBookings.length})
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-2.5" />
                        <input
                          type="text"
                          value={bookingSearch}
                          onChange={(e) => setBookingSearch(e.target.value)}
                          placeholder="Search ref or guest..."
                          className="ps-8 pe-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                        />
                      </div>
                      <select
                        value={bookingStatusFilter}
                        onChange={(e) =>
                          setBookingStatusFilter(
                            e.target.value as
                              | 'all'
                              | 'pending'
                              | 'confirmed'
                              | 'completed'
                              | 'rejected'
                              | 'cancelled',
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        <option value="all">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="completed">Completed</option>
                        <option value="rejected">Rejected</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>
                  {filteredBookings.length === 0 ? (
                    <p className="text-sm text-slate-500">No matching booking requests found.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-start">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2.5 text-start">Ref</th>
                            <th className="py-2.5 text-start">Guest</th>
                            <th className="py-2.5 text-start">Room & Dates</th>
                            <th className="py-2.5 text-start">Total</th>
                            <th className="py-2.5 text-start">Status</th>
                            <th className="py-2.5 text-end">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredBookings.map((b) => (
                            <tr key={b.id}>
                              <td className="py-3 font-mono font-bold text-[#0B2545]">
                                {b.bookingReference}
                              </td>
                              <td className="py-3">
                                <div className="font-semibold">{b.customerName}</div>
                                <div className="text-slate-500">{b.customerPhone}</div>
                              </td>
                              <td className="py-3 tabular-nums">
                                <div className="font-medium">
                                  {b.roomTypeName} (×{b.numberOfRooms})
                                </div>
                                <div className="text-slate-500">
                                  {b.checkIn} → {b.checkOut}
                                </div>
                              </td>
                              <td className="py-3 font-bold text-emerald-700 tabular-nums">
                                {formatPKR(b.estimatedTotal)}
                              </td>
                              <td className="py-3 capitalize font-bold">{b.status}</td>
                              <td className="py-3 text-end space-x-1.5 whitespace-nowrap">
                                {b.status === 'pending' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleBookingAction(b, 'confirm')}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold"
                                    >
                                      <Check className="w-3 h-3" /> Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleBookingAction(b, 'reject')}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-600 text-white font-semibold"
                                    >
                                      <X className="w-3 h-3" /> Reject
                                    </button>
                                  </>
                                )}
                                {b.status === 'confirmed' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleBookingAction(b, 'complete')}
                                      className="px-2.5 py-1 rounded bg-[#0B2545] text-white font-semibold"
                                    >
                                      Mark Completed
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleBookingAction(b, 'cancel')}
                                      className="px-2.5 py-1 rounded border border-red-200 text-red-600 font-semibold"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* MY HOTEL PROFILE */}
              {tab === 'profile' && (
                <HotelEditorForm
                  initialHotel={activeHotel}
                  isOwnerEdit
                  onSave={async (data) => {
                    await saveHotel(
                      data,
                      activeHotel.id,
                      firebaseUser.uid,
                      userProfile?.fullName || 'Owner',
                      true,
                    );
                    setMsg('Hotel profile updated.');
                    await loadHotels();
                  }}
                />
              )}

              {/* HOTEL PHOTOS */}
              {tab === 'photos' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-5 h-5 text-[#0B2545]" />
                    <h2 className="font-display text-lg font-bold text-[#0B2545]">
                      Hotel Cover & Gallery Photos
                    </h2>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <ImageUploader
                      storagePrefix={`hotels/${activeHotel.id}/cover`}
                      label="Update Cover Photo"
                      value={activeHotel.coverImage}
                      onChange={async (url) => {
                        await saveHotel(
                          { name: activeHotel.name, area: activeHotel.area, coverImage: url },
                          activeHotel.id,
                          firebaseUser.uid,
                          userProfile?.fullName || 'Owner',
                          true,
                        );
                        setMsg('Cover photo updated.');
                        await loadHotels();
                      }}
                    />
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-[#0B2545]">
                      Gallery Images ({(activeHotel.gallery || []).length}/12)
                    </h3>
                    <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                      <ImageUploader
                        storagePrefix={`hotels/${activeHotel.id}/gallery`}
                        label="Add New Gallery Photo"
                        value={newGalleryUrl}
                        onChange={setNewGalleryUrl}
                      />
                      {newGalleryUrl && (
                        <button
                          type="button"
                          onClick={async () => {
                            const updated = [...(activeHotel.gallery || []), newGalleryUrl].slice(0, 12);
                            await saveHotel(
                              { name: activeHotel.name, area: activeHotel.area, gallery: updated },
                              activeHotel.id,
                              firebaseUser.uid,
                              userProfile?.fullName || 'Owner',
                              true,
                            );
                            setNewGalleryUrl('');
                            setMsg('Photo added to hotel gallery.');
                            await loadHotels();
                          }}
                          className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-bold"
                        >
                          Save Photo to Gallery
                        </button>
                      )}
                    </div>

                    {(activeHotel.gallery || []).length === 0 ? (
                      <p className="text-xs text-slate-500">No gallery photos added yet.</p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {(activeHotel.gallery || []).map((imgUrl, idx) => (
                          <div
                            key={`${imgUrl}-${idx}`}
                            className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 h-28 group"
                          >
                            <img src={imgUrl} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={async () => {
                                const updated = (activeHotel.gallery || []).filter((_, i) => i !== idx);
                                await saveHotel(
                                  { name: activeHotel.name, area: activeHotel.area, gallery: updated },
                                  activeHotel.id,
                                  firebaseUser.uid,
                                  userProfile?.fullName || 'Owner',
                                  true,
                                );
                                setMsg('Photo removed from gallery.');
                                await loadHotels();
                              }}
                              className="absolute top-1.5 end-1.5 p-1.5 rounded-lg bg-white/90 text-red-600 shadow-xs hover:bg-red-50"
                              title="Remove photo"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ROOMS & PRICES */}
              {tab === 'rooms' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSaveRoom}
                    className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
                  >
                    <h2 className="font-display text-lg font-bold text-[#0B2545] flex items-center gap-2">
                      <BedDouble className="w-5 h-5" />
                      <span>{editingRoomId ? 'Edit Room Type' : 'Add Room Type'}</span>
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        placeholder="Room Name (e.g. Deluxe AC)"
                        value={roomName}
                        onChange={(e) => setRoomName(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                      <input
                        type="number"
                        required
                        min={0}
                        placeholder="Price/Night (PKR)"
                        value={roomPrice}
                        onChange={(e) => setRoomPrice(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
                      />
                      <input
                        type="number"
                        required
                        min={1}
                        placeholder="Total Rooms"
                        value={roomTotal}
                        onChange={(e) => setRoomTotal(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
                      />
                      <input
                        type="number"
                        min={1}
                        placeholder="Max Adults"
                        value={roomAdults}
                        onChange={(e) => setRoomAdults(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
                      />
                      <input
                        type="number"
                        min={0}
                        placeholder="Max Children"
                        value={roomChildren}
                        onChange={(e) => setRoomChildren(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
                      />
                      <input
                        type="text"
                        placeholder="Bed Type"
                        value={roomBed}
                        onChange={(e) => setRoomBed(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Description"
                      value={roomDesc}
                      onChange={(e) => setRoomDesc(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-sm font-medium">
                        <input
                          type="checkbox"
                          checked={roomAc}
                          onChange={(e) => setRoomAc(e.target.checked)}
                        />
                        <span>AC Available</span>
                      </label>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-bold"
                      >
                        <Plus className="w-4 h-4" />
                        {editingRoomId ? 'Update Room' : 'Add Room'}
                      </button>
                    </div>
                  </form>

                  <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
                    {rooms.map((r) => (
                      <div
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-slate-100 last:border-0"
                      >
                        <div>
                          <div className="font-bold text-sm text-[#0B2545]">{r.name}</div>
                          <div className="text-xs text-slate-500 tabular-nums">
                            {formatPKR(r.pricePerNight)} / night · {r.totalRooms} rooms ·{' '}
                            {r.acStatus ? 'AC' : 'Non-AC'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRoomId(r.id);
                              setRoomName(r.name);
                              setRoomDesc(r.description || '');
                              setRoomPrice(String(r.pricePerNight));
                              setRoomTotal(String(r.totalRooms));
                              setRoomAdults(String(r.maxAdults));
                              setRoomChildren(String(r.maxChildren));
                              setRoomAc(r.acStatus);
                              setRoomBed(r.bedType || '');
                            }}
                            className="px-3 py-1 rounded border border-slate-300 text-xs font-semibold"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (window.confirm(`Delete room type ${r.name}?`)) {
                                await deleteRoomType(r.id);
                                loadHotelData(activeHotel.id);
                              }
                            }}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* AVAILABILITY */}
              {tab === 'availability' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                  <h2 className="font-display text-lg font-bold text-[#0B2545]">
                    Date-Specific Room Inventory
                  </h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!invRoomId) return;
                      await setDailyInventoryTotal(
                        activeHotel.id,
                        invRoomId,
                        invDate,
                        Number(invTotal),
                      );
                      setMsg(`Updated inventory for ${invDate}.`);
                      loadHotelData(activeHotel.id);
                    }}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                  >
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Room Type</label>
                      <select
                        value={invRoomId}
                        onChange={(e) => setInvRoomId(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                      >
                        {rooms.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Date</label>
                      <input
                        type="date"
                        value={invDate}
                        onChange={(e) => setInvDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Total Rooms</label>
                      <input
                        type="number"
                        min={0}
                        value={invTotal}
                        onChange={(e) => setInvTotal(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs tabular-nums"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-bold"
                    >
                      Set Inventory
                    </button>
                  </form>

                  <div className="divide-y divide-slate-100 text-xs">
                    {inventory.map((inv) => (
                      <div key={inv.id} className="py-2.5 flex justify-between tabular-nums">
                        <span>
                          <strong>{inv.date}</strong> · Room ID: {inv.roomTypeId}
                        </span>
                        <span>
                          Booked: <strong>{inv.bookedRooms}</strong> / {inv.totalRooms}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* FOOD MENU */}
              {tab === 'food' && (
                <div className="space-y-6">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await saveFoodMenuItem({
                        hotelId: activeHotel.id,
                        hotelName: activeHotel.name,
                        name: foodName,
                        description: foodDesc,
                        category: foodCat,
                        pricingType: foodPricing,
                        price: foodPricing === 'paid' ? Number(foodPrice) : 0,
                        isAvailable: foodPricing !== 'unavailable',
                        isDemo: activeHotel.isDemo,
                      });
                      setFoodName('');
                      setFoodDesc('');
                      setMsg('Menu item added.');
                      loadHotelData(activeHotel.id);
                    }}
                    className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
                  >
                    <h2 className="font-display text-lg font-bold text-[#0B2545] flex items-center gap-2">
                      <Utensils className="w-5 h-5" />
                      <span>Add Food Menu Item</span>
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <input
                        type="text"
                        required
                        placeholder="Dish / Meal Name"
                        value={foodName}
                        onChange={(e) => setFoodName(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                      />
                      <select
                        value={foodCat}
                        onChange={(e) => setFoodCat(e.target.value as FoodCategory)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                      >
                        <option value="breakfast">Breakfast</option>
                        <option value="lunch">Lunch</option>
                        <option value="dinner">Dinner</option>
                        <option value="restaurant">Restaurant</option>
                        <option value="room_service">Room Service</option>
                        <option value="takeaway">Takeaway</option>
                      </select>
                      <select
                        value={foodPricing}
                        onChange={(e) => setFoodPricing(e.target.value as FoodPricingType)}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                      >
                        <option value="paid">Charged Separately</option>
                        <option value="included">Included in Room Price</option>
                        <option value="unavailable">Not Available</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        disabled={foodPricing !== 'paid'}
                        value={foodPrice}
                        onChange={(e) => setFoodPrice(e.target.value)}
                        placeholder="Price (PKR)"
                        className="px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
                      />
                    </div>
                    <input
                      type="text"
                      placeholder="Description"
                      value={foodDesc}
                      onChange={(e) => setFoodDesc(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-bold"
                    >
                      Add Dish
                    </button>
                  </form>

                  <div className="bg-white rounded-2xl border border-slate-200 p-6 divide-y divide-slate-100">
                    {menus.map((m) => (
                      <div key={m.id} className="py-3 flex justify-between items-center text-sm">
                        <div>
                          <div className="font-bold text-[#0B2545]">{m.name}</div>
                          <div className="text-xs text-slate-500 capitalize">
                            {m.category.replace('_', ' ')} · {m.pricingType}
                            {m.pricingType === 'paid' ? ` · ${formatPKR(m.price)}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteFoodMenuItem(m.id);
                            loadHotelData(activeHotel.id);
                          }}
                          className="p-1.5 text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* FACILITIES */}
              {tab === 'facilities' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                  <h2 className="font-display text-lg font-bold text-[#0B2545]">
                    Custom Hotel Facilities
                  </h2>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await saveFacility({
                        hotelId: activeHotel.id,
                        name: facName,
                        description: facDesc,
                        isAvailable: true,
                        isDemo: activeHotel.isDemo,
                      });
                      setFacName('');
                      setFacDesc('');
                      loadHotelData(activeHotel.id);
                    }}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-3"
                  >
                    <input
                      type="text"
                      required
                      placeholder="Facility Name"
                      value={facName}
                      onChange={(e) => setFacName(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Details"
                      value={facDesc}
                      onChange={(e) => setFacDesc(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-bold"
                    >
                      Add Facility
                    </button>
                  </form>
                  <div className="divide-y divide-slate-100">
                    {facilities.map((f) => (
                      <div key={f.id} className="py-2.5 flex justify-between items-center text-sm">
                        <div>
                          <div className="font-semibold text-[#0B2545]">{f.name}</div>
                          <div className="text-xs text-slate-500">{f.description}</div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteFacility(f.id);
                            loadHotelData(activeHotel.id);
                          }}
                          className="p-1.5 text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* REVIEWS */}
              {tab === 'reviews' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-[#0B2545] flex items-center gap-2">
                    <Star className="w-5 h-5 text-[#F7C443]" />
                    <span>Guest Reviews</span>
                  </h2>
                  {reviews.length === 0 ? (
                    <p className="text-sm text-slate-500">No guest reviews yet.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {reviews.map((r) => (
                        <div key={r.id} className="py-3">
                          <div className="flex justify-between text-sm font-bold text-[#0B2545]">
                            <span>{r.customerName}</span>
                            <span>{r.rating}/5</span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1">{r.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* OWNER SETTINGS */}
              {tab === 'settings' && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                  <div className="flex items-center gap-2">
                    <Settings className="w-5 h-5 text-[#0B2545]" />
                    <h2 className="font-display text-lg font-bold text-[#0B2545]">
                      Owner Account & Property Assignment
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                      <div className="font-bold text-[#0B2545]">Partner Account</div>
                      <div><strong>Name:</strong> {userProfile?.fullName || firebaseUser.displayName || 'Hotel Owner'}</div>
                      <div><strong>Email:</strong> {firebaseUser.email}</div>
                      <div><strong>Role:</strong> <span className="capitalize">{userProfile?.role || 'owner'}</span></div>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                      <div className="font-bold text-[#0B2545]">Assigned Properties ({hotels.length})</div>
                      {hotels.map((h) => (
                        <div key={h.id} className="flex items-center justify-between gap-2">
                          <span>{h.name} ({h.area})</span>
                          <span className="capitalize font-semibold text-emerald-700">{h.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
