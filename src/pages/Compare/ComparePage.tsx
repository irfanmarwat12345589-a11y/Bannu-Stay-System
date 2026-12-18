import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Printer, Scale, Trash2 } from 'lucide-react';
import { useCompare } from '../../contexts/CompareContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { fetchHotelRooms, fetchPublishedHotels } from '../../services/firestoreService';
import type { Hotel, RoomType } from '../../types';
import { formatPKR } from '../../utils/dateUtils';

export const ComparePage: React.FC = () => {
  const { compareHotels, toggleCompare, removeCompare, clearCompare } = useCompare();
  const { t } = useLanguage();
  const [roomsMap, setRoomsMap] = useState<Record<string, RoomType[]>>({});
  const [allHotels, setAllHotels] = useState<Hotel[]>([]);
  const [selectedAddId, setSelectedAddId] = useState('');

  useEffect(() => {
    fetchPublishedHotels(50).then(setAllHotels).catch(() => {});
  }, []);

  useEffect(() => {
    Promise.all(
      compareHotels.map(async (h) => {
        const rooms = await fetchHotelRooms(h.id, false);
        return [h.id, rooms] as const;
      }),
    ).then((entries) => {
      setRoomsMap(Object.fromEntries(entries));
    });
  }, [compareHotels]);

  const availableToAdd = allHotels.filter(
    (h) => !compareHotels.some((c) => c.id === h.id),
  );

  const handleQuickAdd = () => {
    const found = allHotels.find((h) => h.id === selectedAddId);
    if (found) {
      toggleCompare(found);
      setSelectedAddId('');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
              {t('nav.compare')} Hotels
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Compare up to 3 hotels side by side across rates, rooms, food, and policies.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {compareHotels.length < 3 && availableToAdd.length > 0 && (
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedAddId}
                  onChange={(e) => setSelectedAddId(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B2545]"
                >
                  <option value="">Quick-add hotel to compare...</option>
                  {availableToAdd.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!selectedAddId}
                  onClick={handleQuickAdd}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            )}
            {compareHotels.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B2545] hover:bg-slate-50"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button
                  type="button"
                  onClick={clearCompare}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Clear All
                </button>
              </>
            )}
          </div>
        </div>

        {compareHotels.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <Scale className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h2 className="font-display text-lg font-bold text-[#0B2545] mb-2">
              No hotels selected for comparison
            </h2>
            <p className="text-sm text-slate-600 mb-5">
              Use the Quick-Add menu above or click Compare on up to 3 hotel cards.
            </p>
            <Link
              to="/hotels"
              className="inline-block px-5 py-2.5 rounded-lg bg-[#0B2545] text-white text-sm font-semibold"
            >
              {t('home.exploreHotels')}
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="w-full text-sm text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="p-4 text-start font-bold text-slate-600 w-44">Criteria</th>
                  {compareHotels.map((h) => (
                    <th key={h.id} className="p-4 text-start min-w-[220px]">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={`/hotels/${h.id}`}
                          className="font-display text-base font-bold text-[#0B2545] hover:underline"
                        >
                          {h.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeCompare(h.id)}
                          className="text-slate-400 hover:text-red-600"
                          title="Remove"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-4 font-semibold text-slate-700">Location</td>
                  {compareHotels.map((h) => (
                    <td key={h.id} className="p-4 text-slate-600">
                      {h.area}, {h.city}
                      {h.address ? <div className="text-xs text-slate-400 mt-0.5">{h.address}</div> : null}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-slate-700">Starting Price</td>
                  {compareHotels.map((h) => (
                    <td key={h.id} className="p-4 font-bold text-emerald-700 tabular-nums">
                      {h.startingPrice ? `${formatPKR(h.startingPrice)} / night` : t('home.priceOnRequest')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-slate-700">Verification</td>
                  {compareHotels.map((h) => (
                    <td key={h.id} className="p-4 text-xs font-semibold capitalize text-slate-700">
                      {h.verificationStatus}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-slate-700">Room Types</td>
                  {compareHotels.map((h) => (
                    <td key={h.id} className="p-4 text-slate-600">
                      {(roomsMap[h.id] || []).length === 0 ? (
                        <span className="text-xs text-slate-400">No active rooms listed</span>
                      ) : (
                        <ul className="space-y-1 text-xs">
                          {(roomsMap[h.id] || []).map((r) => (
                            <li key={r.id} className="tabular-nums">
                              {r.name}: <strong>{formatPKR(r.pricePerNight)}</strong> ({r.totalRooms} rooms)
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-slate-700">Facilities</td>
                  {compareHotels.map((h) => (
                    <td key={h.id} className="p-4 text-xs text-slate-600">
                      {(h.facilities || []).join(', ') || '—'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-slate-700">Food & Dining</td>
                  {compareHotels.map((h) => (
                    <td key={h.id} className="p-4 text-slate-600 text-xs">
                      {h.foodAvailable
                        ? h.foodIncludedInPrice
                          ? t('hotel.foodIncluded')
                          : t('hotel.foodPaid')
                        : t('hotel.foodUnavailable')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-slate-700">Check-in / Check-out</td>
                  {compareHotels.map((h) => (
                    <td key={h.id} className="p-4 text-slate-600 text-xs tabular-nums">
                      {h.checkInTime || '14:00'} / {h.checkOutTime || '12:00'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-slate-700">Contact</td>
                  {compareHotels.map((h) => (
                    <td key={h.id} className="p-4 text-slate-600 text-xs">
                      {h.phone || h.whatsapp || '—'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4" />
                  {compareHotels.map((h) => (
                    <td key={h.id} className="p-4">
                      <Link
                        to={`/hotels/${h.id}`}
                        className="inline-block px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#133A68]"
                      >
                        {t('home.viewDetails')}
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
