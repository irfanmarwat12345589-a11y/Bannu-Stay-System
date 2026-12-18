import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Check,
  Database,
  Download,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { fetchBackendHealth } from '../../services/apiService';
import {
  clearDemoDataAdmin,
  confirmBookingWithInventoryTransaction,
  deleteHotelSafely,
  deleteReview,
  fetchActivityLogs,
  fetchAllActiveRooms,
  fetchAllAvailableFoodMenus,
  fetchAllBookingsAdmin,
  fetchAllHotelsAdmin,
  fetchAllOwnerApplications,
  fetchAllReviewsAdmin,
  fetchAllUsersAdmin,
  fetchPlatformSettings,
  moderateReview,
  rejectBookingRequest,
  reviewOwnerApplication,
  saveHotel,
  savePlatformSettings,
  seedDemoDataAdmin,
  updateHotelStatus,
  updateUserRoleAndHotelsAdmin,
} from '../../services/firestoreService';
import type {
  ActivityLog,
  Booking,
  FoodMenuItem,
  Hotel,
  OwnerApplication,
  Review,
  RoomType,
  UserProfile,
  UserRole,
} from '../../types';
import { formatPKR, formatTimestamp } from '../../utils/dateUtils';
import { HotelEditorForm } from '../../components/HotelEditorForm';

type AdminTab =
  | 'overview'
  | 'hotels'
  | 'add_hotel'
  | 'edit_hotel'
  | 'applications'
  | 'users'
  | 'bookings'
  | 'rooms_food'
  | 'reviews'
  | 'reports'
  | 'logs'
  | 'settings';

export const AdminDashboard: React.FC = () => {
  const { firebaseUser, userProfile, isAdmin } = useAuth();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [applications, setApplications] = useState<OwnerApplication[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [rooms, setRooms] = useState<RoomType[]>([]);
  const [menus, setMenus] = useState<FoodMenuItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [editingHotel, setEditingHotel] = useState<Hotel | null>(null);

  const [hotelSearch, setHotelSearch] = useState('');
  const [hotelStatusFilter, setHotelStatusFilter] = useState('all');
  const [assignHotelByApp, setAssignHotelByApp] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // Settings form
  const [defaultCity, setDefaultCity] = useState('Bannu');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactWhatsApp, setContactWhatsApp] = useState('');
  const [supportHours, setSupportHours] = useState('24/7');

  // Report date filters
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');

  // Backend health status
  const [backendStatus, setBackendStatus] = useState<{
    status: string;
    system: string;
    currency: string;
    languages: string[];
    timestamp: string;
  } | null>(null);
  const [healthError, setHealthError] = useState('');

  const checkBackend = useCallback(async () => {
    setHealthError('');
    try {
      const res = await fetchBackendHealth();
      setBackendStatus(res);
    } catch (err) {
      setHealthError(err instanceof Error ? err.message : 'Unable to reach Express backend');
    }
  }, []);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setBusy(true);
    try {
      const [h, u, a, b, r, m, rev, l, settings] = await Promise.all([
        fetchAllHotelsAdmin(120),
        fetchAllUsersAdmin(120),
        fetchAllOwnerApplications(),
        fetchAllBookingsAdmin(150),
        fetchAllActiveRooms(200),
        fetchAllAvailableFoodMenus(150),
        fetchAllReviewsAdmin(100),
        fetchActivityLogs(80),
        fetchPlatformSettings(),
      ]);
      setHotels(h);
      setUsers(u);
      setApplications(a);
      setBookings(b);
      setRooms(r);
      setMenus(m);
      setReviews(rev);
      setLogs(l);
      if (settings) {
        setDefaultCity(settings.defaultCity || 'Bannu');
        setContactEmail(settings.contactEmail || '');
        setContactPhone(settings.contactPhone || '');
        setContactWhatsApp(settings.contactWhatsApp || '');
        setSupportHours(settings.supportHours || '');
      }
    } finally {
      setBusy(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAll();
    checkBackend();
  }, [loadAll, checkBackend]);

  if (!firebaseUser || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#F4F7FB] py-16 px-4 text-center">
        <ShieldCheck className="w-12 h-12 text-[#0B2545] mx-auto mb-3" />
        <h1 className="font-display text-2xl font-bold text-[#0B2545] mb-2">
          Administrator Access Required
        </h1>
        <p className="text-sm text-slate-600 mb-5">
          Sign in with an authorized administrator account to access the Bannu Stay Admin Console.
        </p>
        <Link
          to="/admin/login"
          className="px-5 py-2.5 rounded-xl bg-[#0B2545] text-white text-sm font-semibold"
        >
          Admin Login
        </Link>
      </div>
    );
  }

  const adminName = userProfile?.fullName || firebaseUser.displayName || 'Administrator';

  const handleSeedDemo = async () => {
    if (!window.confirm('Load 3 clearly labeled DEMO hotels, sample rooms, and menus into Firestore?')) return;
    setBusy(true);
    try {
      await seedDemoDataAdmin(firebaseUser.uid, adminName);
      setMsg('Sample DEMO hotels, rooms, and food menus loaded.');
      await loadAll();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed to seed demo data.');
    } finally {
      setBusy(false);
    }
  };

  const handleClearDemo = async () => {
    if (!window.confirm('Remove ALL records marked as DEMO from Firestore? Real hotels are preserved.')) return;
    setBusy(true);
    try {
      await clearDemoDataAdmin(firebaseUser.uid, adminName);
      setMsg('All DEMO records removed.');
      await loadAll();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Failed to clear demo data.');
    } finally {
      setBusy(false);
    }
  };

  const filteredHotels = hotels.filter((h) => {
    const matchQ =
      !hotelSearch.trim() ||
      h.name.toLowerCase().includes(hotelSearch.toLowerCase()) ||
      h.area.toLowerCase().includes(hotelSearch.toLowerCase());
    const matchS = hotelStatusFilter === 'all' || h.status === hotelStatusFilter;
    return matchQ && matchS;
  });

  const publishedCount = hotels.filter((h) => h.status === 'published').length;
  const pendingHotelsCount = hotels.filter((h) => h.status === 'pending_approval').length;
  const ownersCount = users.filter((u) => u.role === 'owner').length;
  const customersCount = users.filter((u) => u.role === 'customer').length;
  const pendingAppsCount = applications.filter((a) => a.status === 'pending').length;
  const pendingBookingsCount = bookings.filter((b) => b.status === 'pending').length;
  const confirmedBookingsCount = bookings.filter((b) => b.status === 'confirmed').length;

  // Report computations
  const reportBookings = bookings.filter((b) => {
    if (reportStartDate && b.checkIn < reportStartDate) return false;
    if (reportEndDate && b.checkOut > reportEndDate) return false;
    return true;
  });

  const exportCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const escapeCell = (val: string | number) => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };
    const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB]">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 xl:col-span-2 bg-[#0B2545] text-white rounded-2xl p-4 space-y-4">
          <div className="px-2 pb-3 border-b border-white/10">
            <div className="text-xs font-bold text-[#F7C443]">Admin Control Panel</div>
            <div className="text-xs text-slate-300 truncate mt-0.5">{firebaseUser.email}</div>
          </div>

          <nav className="space-y-1">
            {(
              [
                ['overview', 'Dashboard'],
                ['hotels', `Hotels (${hotels.length})`],
                ['add_hotel', '+ Add New Hotel'],
                ['applications', `Owner Apps (${pendingAppsCount})`],
                ['users', `Users (${users.length})`],
                ['bookings', `Bookings (${bookings.length})`],
                ['rooms_food', 'Rooms & Food'],
                ['reviews', `Reviews (${reviews.length})`],
                ['reports', 'Reports'],
                ['logs', 'Activity Logs'],
                ['settings', 'Platform Settings'],
              ] as [AdminTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`w-full text-start px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  tab === key
                    ? 'bg-[#F7C443] text-[#0B2545] font-bold'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="lg:col-span-9 xl:col-span-10 space-y-6">
          {msg && (
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#0B2545] flex justify-between items-center">
              <span>{msg}</span>
              <button type="button" onClick={() => setMsg('')} className="font-bold">
                ×
              </button>
            </div>
          )}

          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-extrabold text-[#0B2545]">
                    Bannu Hotel Stay System — Administration
                  </h1>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage hotels, verify properties, approve owners, and monitor bookings.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingHotel(null);
                      setTab('add_hotel');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F7C443] text-[#0B2545] text-xs font-bold"
                  >
                    <Plus className="w-4 h-4" />
                    Add New Hotel
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSeedDemo}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold"
                  >
                    <Database className="w-3.5 h-3.5" />
                    Load Sample Demo Data
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleClearDemo}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear Demo Data
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  ['Total Hotels', hotels.length],
                  ['Published Hotels', publishedCount],
                  ['Pending Approval', pendingHotelsCount],
                  ['Customers', customersCount],
                  ['Approved Owners', ownersCount],
                  ['Pending Owner Apps', pendingAppsCount],
                  ['Pending Bookings', pendingBookingsCount],
                  ['Confirmed Bookings', confirmedBookingsCount],
                ].map(([label, val]) => (
                  <div key={String(label)} className="bg-white rounded-xl border border-slate-200 p-4">
                    <div className="text-xs text-slate-500">{label}</div>
                    <div className="text-2xl font-extrabold text-[#0B2545] tabular-nums mt-1">
                      {val}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* HOTELS MANAGEMENT */}
          {tab === 'hotels' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-[#0B2545]">Hotel Management</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search hotels..."
                      value={hotelSearch}
                      onChange={(e) => setHotelSearch(e.target.value)}
                      className="ps-9 pe-3 py-2 rounded-lg border border-slate-300 text-xs"
                    />
                  </div>
                  <select
                    value={hotelStatusFilter}
                    onChange={(e) => setHotelStatusFilter(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="all">All Statuses</option>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="pending_approval">Pending Approval</option>
                    <option value="suspended">Suspended</option>
                    <option value="archived">Archived</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      exportCsv(
                        'bannu-hotels-export.csv',
                        ['ID', 'Name', 'Area', 'Status', 'Verification', 'Starting Price PKR', 'Demo'],
                        filteredHotels.map((h) => [
                          h.id,
                          h.name,
                          h.area,
                          h.status,
                          h.verificationStatus,
                          h.startingPrice ?? 0,
                          h.isDemo ? 'Yes' : 'No',
                        ]),
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-[#0B2545] hover:bg-slate-50"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export CSV
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 text-start">Hotel</th>
                      <th className="py-2.5 text-start">Area</th>
                      <th className="py-2.5 text-start">Status</th>
                      <th className="py-2.5 text-start">Verification</th>
                      <th className="py-2.5 text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredHotels.map((h) => (
                      <tr key={h.id}>
                        <td className="py-3 font-bold text-[#0B2545]">
                          {h.name} {h.isDemo ? '(DEMO)' : ''}
                        </td>
                        <td className="py-3 text-slate-600">{h.area}</td>
                        <td className="py-3 capitalize font-semibold">{h.status}</td>
                        <td className="py-3 capitalize">{h.verificationStatus}</td>
                        <td className="py-3 text-end space-x-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingHotel(h);
                              setTab('edit_hotel');
                            }}
                            className="px-2.5 py-1 rounded border border-slate-300 font-semibold"
                          >
                            Edit
                          </button>
                          {h.status !== 'published' ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await updateHotelStatus(h.id, 'published', 'verified', firebaseUser.uid, adminName);
                                loadAll();
                              }}
                              className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold"
                            >
                              Publish & Verify
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={async () => {
                                await updateHotelStatus(h.id, 'suspended', undefined, firebaseUser.uid, adminName);
                                loadAll();
                              }}
                              className="px-2.5 py-1 rounded bg-amber-500 text-[#0B2545] font-semibold"
                            >
                              Suspend
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              if (window.confirm(`Delete hotel "${h.name}" permanently?`)) {
                                await deleteHotelSafely(h.id, firebaseUser.uid, adminName);
                                loadAll();
                              }
                            }}
                            className="px-2.5 py-1 rounded border border-red-200 text-red-600 font-semibold"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ADD / EDIT HOTEL */}
          {(tab === 'add_hotel' || tab === 'edit_hotel') && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-[#0B2545]">
                {tab === 'edit_hotel' && editingHotel ? `Edit: ${editingHotel.name}` : 'Add New Hotel'}
              </h2>
              <HotelEditorForm
                initialHotel={tab === 'edit_hotel' ? editingHotel : null}
                onCancel={() => setTab('hotels')}
                onSave={async (data) => {
                  await saveHotel(
                    data,
                    tab === 'edit_hotel' ? editingHotel?.id : undefined,
                    firebaseUser.uid,
                    adminName,
                    false,
                  );
                  setMsg('Hotel saved successfully.');
                  setEditingHotel(null);
                  await loadAll();
                  setTab('hotels');
                }}
              />
            </div>
          )}

          {/* OWNER APPLICATIONS */}
          {tab === 'applications' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0B2545]">
                Hotel Owner Applications
              </h2>
              {applications.length === 0 ? (
                <p className="text-sm text-slate-500">No applications submitted yet.</p>
              ) : (
                <div className="space-y-3">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="font-bold text-sm text-[#0B2545]">
                          {app.hotelName} ({app.status})
                        </div>
                        <div className="text-slate-600">
                          Applicant: {app.applicantName} ({app.applicantEmail}) · {app.phone}
                        </div>
                        <div className="text-slate-500">{app.hotelAddress}</div>
                        {app.notes && <div className="text-slate-600 italic">{app.notes}</div>}
                      </div>
                      {app.status === 'pending' && (
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={assignHotelByApp[app.id] || ''}
                            onChange={(e) =>
                              setAssignHotelByApp((prev) => ({ ...prev, [app.id]: e.target.value }))
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                          >
                            <option value="">Select Hotel to Assign...</option>
                            {hotels.map((h) => (
                              <option key={h.id} value={h.id}>
                                {h.name}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={async () => {
                              await reviewOwnerApplication({
                                application: app,
                                decision: 'approved',
                                assignedHotelId: assignHotelByApp[app.id] || undefined,
                                adminUid: firebaseUser.uid,
                                adminName,
                              });
                              setMsg(`Approved owner application for ${app.applicantName}.`);
                              loadAll();
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                          >
                            <Check className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await reviewOwnerApplication({
                                application: app,
                                decision: 'rejected',
                                adminUid: firebaseUser.uid,
                                adminName,
                              });
                              loadAll();
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 text-white font-semibold"
                          >
                            <X className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* USERS MANAGEMENT */}
          {tab === 'users' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0B2545]">User Management</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 text-start">User</th>
                      <th className="py-2.5 text-start">Role</th>
                      <th className="py-2.5 text-start">Assigned Hotels</th>
                      <th className="py-2.5 text-start">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3">
                          <div className="font-bold text-[#0B2545]">{u.fullName}</div>
                          <div className="text-slate-500">{u.email}</div>
                        </td>
                        <td className="py-3">
                          <select
                            value={u.role}
                            onChange={async (e) => {
                              await updateUserRoleAndHotelsAdmin(
                                u.id,
                                e.target.value as UserRole,
                                u.approvedHotelIds || [],
                                u.accountStatus,
                                firebaseUser.uid,
                                adminName,
                              );
                              loadAll();
                            }}
                            className="px-2 py-1 rounded border border-slate-300 bg-white"
                          >
                            <option value="customer">Customer</option>
                            <option value="owner">Owner</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                        <td className="py-3 text-slate-600">
                          {(u.approvedHotelIds || []).join(', ') || 'None'}
                        </td>
                        <td className="py-3">
                          <button
                            type="button"
                            onClick={async () => {
                              const next = u.accountStatus === 'active' ? 'suspended' : 'active';
                              await updateUserRoleAndHotelsAdmin(
                                u.id,
                                u.role,
                                u.approvedHotelIds || [],
                                next,
                                firebaseUser.uid,
                                adminName,
                              );
                              loadAll();
                            }}
                            className={`px-2.5 py-1 rounded font-semibold ${
                              u.accountStatus === 'active'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {u.accountStatus}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* BOOKINGS MANAGEMENT */}
          {tab === 'bookings' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-[#0B2545]">
                  All Booking Requests ({bookings.length})
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      'bannu-bookings-export.csv',
                      ['Reference', 'Hotel', 'Room', 'Customer', 'Phone', 'CheckIn', 'CheckOut', 'Total PKR', 'Status'],
                      bookings.map((b) => [
                        b.bookingReference,
                        b.hotelName,
                        b.roomTypeName,
                        b.customerName,
                        b.customerPhone,
                        b.checkIn,
                        b.checkOut,
                        b.estimatedTotal,
                        b.status,
                      ]),
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-[#0B2545] hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Bookings CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 text-start">Ref</th>
                      <th className="py-2.5 text-start">Hotel / Room</th>
                      <th className="py-2.5 text-start">Customer</th>
                      <th className="py-2.5 text-start">Dates</th>
                      <th className="py-2.5 text-start">Total</th>
                      <th className="py-2.5 text-start">Status</th>
                      <th className="py-2.5 text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bookings.map((b) => (
                      <tr key={b.id}>
                        <td className="py-3 font-mono font-bold">{b.bookingReference}</td>
                        <td className="py-3">
                          <div className="font-semibold">{b.hotelName}</div>
                          <div className="text-slate-500">{b.roomTypeName}</div>
                        </td>
                        <td className="py-3">
                          <div>{b.customerName}</div>
                          <div className="text-slate-500">{b.customerPhone}</div>
                        </td>
                        <td className="py-3 tabular-nums">
                          {b.checkIn} → {b.checkOut}
                        </td>
                        <td className="py-3 font-bold text-emerald-700 tabular-nums">
                          {formatPKR(b.estimatedTotal)}
                        </td>
                        <td className="py-3 capitalize font-bold">{b.status}</td>
                        <td className="py-3 text-end space-x-1.5">
                          {b.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={async () => {
                                  await confirmBookingWithInventoryTransaction(b.id, firebaseUser.uid, adminName);
                                  loadAll();
                                }}
                                className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await rejectBookingRequest(b.id, firebaseUser.uid, adminName);
                                  loadAll();
                                }}
                                className="px-2.5 py-1 rounded bg-red-600 text-white font-semibold"
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ROOMS & FOOD */}
          {tab === 'rooms_food' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
                <h2 className="font-display text-lg font-bold text-[#0B2545]">
                  Active Room Types ({rooms.length})
                </h2>
                <div className="divide-y divide-slate-100 text-xs max-h-96 overflow-y-auto">
                  {rooms.map((r) => (
                    <div key={r.id} className="py-2.5 flex justify-between">
                      <div>
                        <div className="font-bold text-[#0B2545]">{r.name}</div>
                        <div className="text-slate-500">Hotel ID: {r.hotelId}</div>
                      </div>
                      <div className="text-end tabular-nums">
                        <div className="font-bold text-emerald-700">{formatPKR(r.pricePerNight)}</div>
                        <div className="text-slate-500">{r.totalRooms} rooms</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
                <h2 className="font-display text-lg font-bold text-[#0B2545]">
                  Food Menu Items ({menus.length})
                </h2>
                <div className="divide-y divide-slate-100 text-xs max-h-96 overflow-y-auto">
                  {menus.map((m) => (
                    <div key={m.id} className="py-2.5 flex justify-between">
                      <div>
                        <div className="font-bold text-[#0B2545]">{m.name}</div>
                        <div className="text-slate-500 capitalize">
                          {m.hotelName || m.hotelId} · {m.category.replace('_', ' ')}
                        </div>
                      </div>
                      <div className="font-bold tabular-nums">
                        {m.pricingType === 'included' ? 'Included' : formatPKR(m.price)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* REVIEWS MODERATION */}
          {tab === 'reviews' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0B2545]">Review Moderation</h2>
              {reviews.length === 0 ? (
                <p className="text-sm text-slate-500">No reviews submitted yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {reviews.map((r) => (
                    <div key={r.id} className="py-3 flex flex-wrap justify-between gap-3 text-xs">
                      <div>
                        <div className="font-bold text-[#0B2545]">
                          {r.hotelName || r.hotelId} · {r.rating}/5 ({r.status})
                        </div>
                        <div className="text-slate-600 mt-0.5">{r.comment}</div>
                        <div className="text-slate-400">By {r.customerName}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await moderateReview(r.id, r.hotelId, 'approved', firebaseUser.uid, adminName);
                            loadAll();
                          }}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await moderateReview(r.id, r.hotelId, 'hidden', firebaseUser.uid, adminName);
                            loadAll();
                          }}
                          className="px-2.5 py-1 rounded bg-amber-500 text-[#0B2545] font-semibold"
                        >
                          Hide
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteReview(r.id, r.hotelId);
                            loadAll();
                          }}
                          className="px-2.5 py-1 rounded border border-red-200 text-red-600 font-semibold"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* REPORTS */}
          {tab === 'reports' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-display text-lg font-bold text-[#0B2545]">
                  Platform Reports (Real Firestore Data)
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <input
                    type="date"
                    value={reportStartDate}
                    onChange={(e) => setReportStartDate(e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-slate-300"
                  />
                  <span>to</span>
                  <input
                    type="date"
                    value={reportEndDate}
                    onChange={(e) => setReportEndDate(e.target.value)}
                    className="px-2.5 py-1.5 rounded border border-slate-300"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      exportCsv(
                        'bannu-platform-report.csv',
                        ['Reference', 'Hotel', 'Room', 'CheckIn', 'CheckOut', 'Total PKR', 'Status'],
                        reportBookings.map((b) => [
                          b.bookingReference,
                          b.hotelName,
                          b.roomTypeName,
                          b.checkIn,
                          b.checkOut,
                          b.estimatedTotal,
                          b.status,
                        ]),
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2545] text-white font-bold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Report CSV
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                  <h3 className="font-bold text-sm text-[#0B2545]">Hotels by Status</h3>
                  {(['published', 'draft', 'pending_approval', 'suspended', 'archived'] as const).map((st) => (
                    <div key={st} className="flex justify-between capitalize tabular-nums">
                      <span>{st.replace('_', ' ')}</span>
                      <strong>{hotels.filter((h) => h.status === st).length}</strong>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-xl border border-slate-200 space-y-2">
                  <h3 className="font-bold text-sm text-[#0B2545]">
                    Bookings Summary ({reportBookings.length})
                  </h3>
                  {(['pending', 'confirmed', 'rejected', 'cancelled', 'completed'] as const).map((st) => (
                    <div key={st} className="flex justify-between capitalize tabular-nums">
                      <span>{st}</span>
                      <strong>{reportBookings.filter((b) => b.status === st).length}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ACTIVITY LOGS */}
          {tab === 'logs' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0B2545]">Activity Logs</h2>
              <div className="divide-y divide-slate-100 text-xs">
                {logs.map((l) => (
                  <div key={l.id} className="py-2.5 flex justify-between gap-4">
                    <div>
                      <span className="font-bold text-[#0B2545]">{l.action}</span> — {l.details}
                      <div className="text-slate-400">Actor: {l.actorName || l.actorUserId}</div>
                    </div>
                    <div className="text-slate-400 shrink-0">{formatTimestamp(l.createdAt)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {tab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await savePlatformSettings({
                    defaultCity,
                    currency: 'PKR',
                    supportedLanguages: ['en', 'ur'],
                    contactEmail,
                    contactPhone,
                    contactWhatsApp,
                    supportHours,
                  });
                  setMsg('Platform settings saved.');
                }}
                className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
              >
                <h2 className="font-display text-lg font-bold text-[#0B2545]">Platform Settings</h2>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Default City</label>
                  <input
                    type="text"
                    value={defaultCity}
                    onChange={(e) => setDefaultCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Support Email</label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Support Phone</label>
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Support WhatsApp</label>
                  <input
                    type="tel"
                    value={contactWhatsApp}
                    onChange={(e) => setContactWhatsApp(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Support Hours</label>
                  <input
                    type="text"
                    value={supportHours}
                    onChange={(e) => setSupportHours(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#0B2545] text-white text-sm font-semibold"
                >
                  Save Settings
                </button>
              </form>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-[#0B2545]" />
                    <h2 className="font-display text-lg font-bold text-[#0B2545]">
                      Backend Server Health
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={checkBackend}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B2545] hover:bg-slate-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Refresh
                  </button>
                </div>

                {healthError ? (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                    {healthError}
                  </div>
                ) : backendStatus ? (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2 text-xs text-emerald-900">
                    <div><strong>System:</strong> {backendStatus.system}</div>
                    <div><strong>API Status:</strong> <span className="uppercase font-bold">{backendStatus.status}</span></div>
                    <div><strong>Currency:</strong> {backendStatus.currency}</div>
                    <div><strong>Languages:</strong> {backendStatus.languages.join(', ')}</div>
                    <div className="text-[11px] text-emerald-700">
                      Last checked: {new Date(backendStatus.timestamp).toLocaleString()}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Checking backend server...</p>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
