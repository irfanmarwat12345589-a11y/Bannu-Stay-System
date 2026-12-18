import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Calendar,
  CheckCircle2,
  Heart,
  Printer,
  RotateCcw,
  Star,
  Trash2,
  User,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useFavorites } from '../../contexts/FavoritesContext';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  cancelBookingWithInventoryRestoration,
  fetchCustomerBookings,
  fetchCustomerReviews,
  fetchMyOwnerApplications,
  fetchPublishedHotels,
  fetchUserNotifications,
  markNotificationRead,
  submitVerifiedReview,
  updateMyProfile,
} from '../../services/firestoreService';
import type {
  Booking,
  Hotel,
  NotificationItem,
  OwnerApplication,
  Review,
} from '../../types';
import { formatPKR, formatTimestamp } from '../../utils/dateUtils';

export const CustomerDashboard: React.FC = () => {
  const { firebaseUser, userProfile, isVerified, resendVerification, refreshProfile } = useAuth();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const { language, setLanguage, t } = useLanguage();

  const [tab, setTab] = useState<'bookings' | 'saved' | 'reviews' | 'notifications' | 'profile'>('bookings');
  const [bookingFilter, setBookingFilter] = useState<'all' | 'pending' | 'confirmed' | 'cancelled' | 'completed'>('all');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [publishedHotels, setPublishedHotels] = useState<Hotel[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [applications, setApplications] = useState<OwnerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [actionMsg, setActionMsg] = useState('');

  // Profile edit
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');

  // Review form
  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const loadData = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [bks, revs, notifs, apps, pubs] = await Promise.all([
        fetchCustomerBookings(firebaseUser.uid),
        fetchCustomerReviews(firebaseUser.uid),
        fetchUserNotifications(firebaseUser.uid),
        fetchMyOwnerApplications(firebaseUser.uid),
        fetchPublishedHotels(60),
      ]);
      setBookings(bks);
      setReviews(revs);
      setNotifications(notifs);
      setApplications(apps);
      setPublishedHotels(pubs);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (userProfile) {
      setFullName(userProfile.fullName);
      setPhone(userProfile.phone || '');
    }
  }, [userProfile]);

  if (!firebaseUser) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] py-16 px-4 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0B2545] mb-3">
          Sign in to access your Dashboard
        </h1>
        <Link to="/login" className="px-5 py-2.5 rounded-xl bg-[#0B2545] text-white text-sm font-semibold">
          {t('nav.login')}
        </Link>
      </div>
    );
  }

  const handleCancelBooking = async (booking: Booking) => {
    if (!window.confirm(`Cancel booking ${booking.bookingReference}?`)) return;
    try {
      await cancelBookingWithInventoryRestoration(
        booking.id,
        firebaseUser.uid,
        userProfile?.fullName || firebaseUser.displayName || 'Customer',
        false,
      );
      setActionMsg(`Booking ${booking.bookingReference} cancelled.`);
      setSelectedBooking(null);
      await loadData();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Unable to cancel booking.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateMyProfile(firebaseUser.uid, fullName, phone, language);
      await refreshProfile();
      setActionMsg('Profile updated successfully.');
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Profile update failed.');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBooking) return;
    try {
      await submitVerifiedReview({
        hotelId: reviewBooking.hotelId,
        hotelName: reviewBooking.hotelName,
        customerId: firebaseUser.uid,
        customerName: userProfile?.fullName || firebaseUser.displayName || 'Guest',
        bookingId: reviewBooking.id,
        rating,
        comment,
      });
      setReviewBooking(null);
      setComment('');
      setActionMsg('Review submitted for administrator moderation.');
      await loadData();
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : 'Unable to submit review.');
    }
  };

  const filteredBookings =
    bookingFilter === 'all' ? bookings : bookings.filter((b) => b.status === bookingFilter);

  const savedHotels = publishedHotels.filter((h) => favoriteIds.includes(h.id));
  const reviewedBookingIds = new Set(reviews.map((r) => r.bookingId));
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="min-h-screen bg-[#F4F7FB] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {!isVerified && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-amber-900 font-medium">
              {t('auth.verifyEmailNotice')}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={resendVerification}
                className="px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold"
              >
                {t('auth.resendVerify')}
              </button>
              <button
                type="button"
                onClick={refreshProfile}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
              >
                I Verified
              </button>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#0B2545]">
              Welcome, {userProfile?.fullName || firebaseUser.displayName || 'Traveller'}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {firebaseUser.email} · Bannu Hotel Stay System · Manage booking requests, saved hotels, and reviews
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/hotels"
              className="px-4 py-2 rounded-lg bg-[#F7C443] text-[#0B2545] text-xs font-bold hover:bg-[#E5B22E]"
            >
              Browse Hotels
            </Link>
            <Link
              to="/owner/apply"
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B2545]"
            >
              {t('footer.registerHotel')}
            </Link>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Total Requests</div>
            <div className="text-2xl font-extrabold text-[#0B2545] tabular-nums mt-1">
              {bookings.length}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Pending</div>
            <div className="text-2xl font-extrabold text-amber-600 tabular-nums mt-1">
              {bookings.filter((b) => b.status === 'pending').length}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Confirmed</div>
            <div className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">
              {bookings.filter((b) => b.status === 'confirmed').length}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-xs text-slate-500">Saved Hotels</div>
            <div className="text-2xl font-extrabold text-[#0B2545] tabular-nums mt-1">
              {favoriteIds.length}
            </div>
          </div>
        </div>

        {actionMsg && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#0B2545] flex justify-between items-center">
            <span>{actionMsg}</span>
            <button type="button" onClick={() => setActionMsg('')} className="font-bold">
              ×
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="bg-white rounded-xl border border-slate-200 p-1.5 flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setTab('bookings')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold ${
              tab === 'bookings' ? 'bg-[#0B2545] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Calendar className="w-4 h-4" />
            My Booking Requests
          </button>
          <button
            type="button"
            onClick={() => setTab('saved')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold ${
              tab === 'saved' ? 'bg-[#0B2545] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Heart className="w-4 h-4" />
            Saved Hotels ({savedHotels.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('reviews')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold ${
              tab === 'reviews' ? 'bg-[#0B2545] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Star className="w-4 h-4" />
            My Reviews
          </button>
          <button
            type="button"
            onClick={() => setTab('notifications')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold ${
              tab === 'notifications' ? 'bg-[#0B2545] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Bell className="w-4 h-4" />
            Notifications ({unreadCount})
          </button>
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold ${
              tab === 'profile' ? 'bg-[#0B2545] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <User className="w-4 h-4" />
            My Profile & Settings
          </button>
        </div>

        {/* TAB: BOOKINGS */}
        {tab === 'bookings' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setBookingFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                    bookingFilter === st
                      ? 'bg-[#0B2545] text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="h-32 animate-pulse bg-slate-100 rounded-xl" />
            ) : filteredBookings.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">No booking requests found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-start">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-3 text-start">Reference</th>
                      <th className="py-3 text-start">Hotel & Room</th>
                      <th className="py-3 text-start">Dates</th>
                      <th className="py-3 text-start">Total</th>
                      <th className="py-3 text-start">Status</th>
                      <th className="py-3 text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50">
                        <td className="py-3 font-mono text-xs font-bold text-[#0B2545]">
                          {b.bookingReference}
                        </td>
                        <td className="py-3">
                          <div className="font-semibold text-[#0B2545]">{b.hotelName}</div>
                          <div className="text-xs text-slate-500">
                            {b.roomTypeName} · {b.numberOfRooms} room(s)
                          </div>
                        </td>
                        <td className="py-3 text-xs tabular-nums text-slate-600">
                          {b.checkIn} → {b.checkOut} ({b.numberOfNights} nights)
                        </td>
                        <td className="py-3 font-bold text-emerald-700 tabular-nums">
                          {formatPKR(b.estimatedTotal)}
                        </td>
                        <td className="py-3 text-xs font-bold capitalize">
                          <span
                            className={
                              b.status === 'confirmed'
                                ? 'text-emerald-700'
                                : b.status === 'pending'
                                ? 'text-amber-600'
                                : b.status === 'completed'
                                ? 'text-blue-700'
                                : 'text-red-600'
                            }
                          >
                            {b.status}
                          </span>
                        </td>
                        <td className="py-3 text-end space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedBooking(b)}
                            className="px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold"
                          >
                            Details
                          </button>
                          <Link
                            to={`/hotels/${b.hotelId}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold text-[#0B2545] hover:bg-slate-100"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Rebook
                          </Link>
                          {['pending', 'confirmed'].includes(b.status) && (
                            <button
                              type="button"
                              onClick={() => handleCancelBooking(b)}
                              className="px-2.5 py-1 rounded border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50"
                            >
                              Cancel
                            </button>
                          )}
                          {b.status === 'completed' && !reviewedBookingIds.has(b.id) && (
                            <button
                              type="button"
                              onClick={() => setReviewBooking(b)}
                              className="px-2.5 py-1 rounded bg-[#F7C443] text-[#0B2545] text-xs font-bold"
                            >
                              Write Review
                            </button>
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

        {/* TAB: SAVED HOTELS */}
        {tab === 'saved' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0B2545]">Saved Hotels</h2>
              <Link
                to="/hotels"
                className="text-xs font-bold text-[#0B2545] hover:underline"
              >
                Explore All Hotels →
              </Link>
            </div>
            {loading ? (
              <div className="h-32 animate-pulse bg-slate-100 rounded-xl" />
            ) : savedHotels.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm text-slate-500">
                  You have not saved any hotels yet. Tap the heart icon on any hotel card to save it for later.
                </p>
                <Link
                  to="/hotels"
                  className="inline-block px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold"
                >
                  Browse Bannu Hotels
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedHotels.map((hotel) => (
                  <div
                    key={hotel.id}
                    className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50 flex flex-col justify-between"
                  >
                    <div>
                      <div className="h-36 bg-slate-200">
                        {hotel.coverImage ? (
                          <img
                            src={hotel.coverImage}
                            alt={hotel.name}
                            className="w-full h-full object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="p-4 space-y-1">
                        <div className="font-bold text-sm text-[#0B2545]">{hotel.name}</div>
                        <div className="text-xs text-slate-500">{hotel.area}, {hotel.city}</div>
                        {typeof hotel.startingPrice === 'number' && hotel.startingPrice > 0 && (
                          <div className="text-xs font-bold text-emerald-700 tabular-nums pt-1">
                            From {formatPKR(hotel.startingPrice)} / night
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="px-4 pb-4 flex items-center justify-between gap-2">
                      <Link
                        to={`/hotels/${hotel.id}`}
                        className="flex-1 text-center py-2 rounded-lg bg-[#0B2545] text-white text-xs font-bold hover:bg-[#133A68]"
                      >
                        View & Book
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(hotel.id)}
                        title="Remove from saved"
                        className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Booking Details Drawer/Modal */}
        {selectedBooking && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Bannu Hotel Stay System Voucher
                  </div>
                  <h3 className="font-display font-bold text-lg text-[#0B2545]">
                    Booking {selectedBooking.bookingReference}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBooking(null)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              <div className="text-sm space-y-2 text-slate-700">
                <div><strong>Hotel:</strong> {selectedBooking.hotelName}</div>
                <div><strong>Room:</strong> {selectedBooking.roomTypeName} (×{selectedBooking.numberOfRooms})</div>
                <div><strong>Check-in:</strong> {selectedBooking.checkIn}</div>
                <div><strong>Check-out:</strong> {selectedBooking.checkOut}</div>
                <div><strong>Guests:</strong> {selectedBooking.adults} adults, {selectedBooking.children} children</div>
                <div><strong>Nightly Rate Snapshot:</strong> {formatPKR(selectedBooking.pricePerNightSnapshot)}</div>
                <div><strong>Estimated Total:</strong> {formatPKR(selectedBooking.estimatedTotal)}</div>
                <div><strong>Status:</strong> <span className="capitalize font-bold">{selectedBooking.status}</span></div>
                {selectedBooking.specialRequests && (
                  <div><strong>Requests:</strong> {selectedBooking.specialRequests}</div>
                )}
              </div>
              <div className="flex flex-wrap justify-between items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B2545] hover:bg-slate-50"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Voucher
                </button>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/hotels/${selectedBooking.hotelId}`}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#F7C443] text-[#0B2545] text-xs font-bold"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Rebook
                  </Link>
                  {['pending', 'confirmed'].includes(selectedBooking.status) && (
                    <button
                      type="button"
                      onClick={() => handleCancelBooking(selectedBooking)}
                      className="px-3 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedBooking(null)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Write Review Modal */}
        {reviewBooking && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <form
              onSubmit={handleReviewSubmit}
              className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
            >
              <h3 className="font-display font-bold text-lg text-[#0B2545]">
                Review {reviewBooking.hotelName}
              </h3>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Rating (1-5)</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Stars
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Your Feedback</label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewBooking(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold"
                >
                  Submit Review
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB: REVIEWS */}
        {tab === 'reviews' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0B2545]">My Submitted Reviews</h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">
                You have not submitted any reviews yet. Completed stays can be reviewed from your Bookings tab.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {reviews.map((r) => (
                  <div key={r.id} className="py-3 flex justify-between items-start">
                    <div>
                      <div className="font-semibold text-sm text-[#0B2545]">{r.hotelName}</div>
                      <p className="text-xs text-slate-600 mt-1">{r.comment}</p>
                    </div>
                    <div className="text-end text-xs">
                      <div className="font-bold text-[#0B2545]">{r.rating}/5</div>
                      <div className="capitalize text-slate-500">{r.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: NOTIFICATIONS */}
        {tab === 'notifications' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#0B2545]">Notifications</h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-slate-500">No notifications yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`py-3 flex items-start justify-between gap-4 ${
                      n.isRead ? 'opacity-70' : ''
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold text-[#0B2545]">{n.title}</div>
                      <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                      <div className="text-[11px] text-slate-400 mt-1">
                        {formatTimestamp(n.createdAt)}
                      </div>
                    </div>
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={async () => {
                          await markNotificationRead(n.id);
                          loadData();
                        }}
                        className="px-2.5 py-1 rounded bg-slate-100 text-xs font-semibold text-[#0B2545] shrink-0"
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB: PROFILE */}
        {tab === 'profile' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <form
              onSubmit={handleSaveProfile}
              className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-[#0B2545]">Profile & Language</h2>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Preferred Language
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'en' | 'ur')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="en">English</option>
                  <option value="ur">اردو (Urdu)</option>
                </select>
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0B2545] text-white text-sm font-semibold"
              >
                Save Profile
              </button>
            </form>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0B2545]">
                Hotel Owner Applications
              </h2>
              {applications.length === 0 ? (
                <div className="text-sm text-slate-600 space-y-3">
                  <p>You have not applied to manage a hotel yet.</p>
                  <Link
                    to="/owner/apply"
                    className="inline-block px-4 py-2 rounded-lg bg-[#F7C443] text-[#0B2545] text-xs font-bold"
                  >
                    Apply as Hotel Owner
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {applications.map((app) => (
                    <div key={app.id} className="p-3 rounded-xl border border-slate-200 text-xs space-y-1">
                      <div className="font-bold text-[#0B2545] flex items-center justify-between">
                        <span>{app.hotelName}</span>
                        <span className="capitalize inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {app.status}
                        </span>
                      </div>
                      <div className="text-slate-500">{app.hotelAddress}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
