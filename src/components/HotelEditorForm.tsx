import React, { useState } from 'react';
import type { Hotel, HotelStatus, VerificationStatus } from '../types';
import { ImageUploader } from './ImageUploader';

const STANDARD_FACILITIES = [
  'Wi-Fi',
  'Parking',
  'Air conditioning',
  'Hot water',
  'Laundry',
  'Family accommodation',
  'Security',
  'Backup electricity',
  'Restaurant',
  'Room service',
  'Reception',
  'Accessible facilities',
];

const BANNU_AREAS = [
  'Circular Road',
  'Cantt Area',
  'Kohat Road',
  'Miranshah Road',
  'Lakki Gate',
  'Township',
  'City Center',
];

interface HotelEditorFormProps {
  initialHotel?: Hotel | null;
  isOwnerEdit?: boolean;
  onSave: (data: Partial<Hotel> & { name: string; area: string }) => Promise<void>;
  onCancel?: () => void;
}

export const HotelEditorForm: React.FC<HotelEditorFormProps> = ({
  initialHotel,
  isOwnerEdit = false,
  onSave,
  onCancel,
}) => {
  const [name, setName] = useState(initialHotel?.name || '');
  const [category, setCategory] = useState(initialHotel?.category || 'Hotel');
  const [shortDescription, setShortDescription] = useState(initialHotel?.shortDescription || '');
  const [description, setDescription] = useState(initialHotel?.description || '');
  const [address, setAddress] = useState(initialHotel?.address || '');
  const [area, setArea] = useState(initialHotel?.area || 'Circular Road');
  const [city, setCity] = useState(initialHotel?.city || 'Bannu');
  const [province, setProvince] = useState(initialHotel?.province || 'Khyber Pakhtunkhwa');
  const [country, setCountry] = useState(initialHotel?.country || 'Pakistan');

  const [phone, setPhone] = useState(initialHotel?.phone || '');
  const [whatsapp, setWhatsapp] = useState(initialHotel?.whatsapp || '');
  const [email, setEmail] = useState(initialHotel?.email || '');
  const [website, setWebsite] = useState(initialHotel?.website || '');

  const [latitude, setLatitude] = useState(
    initialHotel?.latitude !== undefined ? String(initialHotel.latitude) : '',
  );
  const [longitude, setLongitude] = useState(
    initialHotel?.longitude !== undefined ? String(initialHotel.longitude) : '',
  );
  const [addressDescription, setAddressDescription] = useState(
    initialHotel?.addressDescription || '',
  );

  const [coverImage, setCoverImage] = useState(initialHotel?.coverImage || '');
  const [galleryText, setGalleryText] = useState((initialHotel?.gallery || []).join('\n'));

  const [facilities, setFacilities] = useState<string[]>(initialHotel?.facilities || ['Wi-Fi']);
  const [foodAvailable, setFoodAvailable] = useState(initialHotel?.foodAvailable ?? true);
  const [foodIncludedInPrice, setFoodIncludedInPrice] = useState(
    initialHotel?.foodIncludedInPrice ?? false,
  );

  const [checkInTime, setCheckInTime] = useState(initialHotel?.checkInTime || '14:00');
  const [checkOutTime, setCheckOutTime] = useState(initialHotel?.checkOutTime || '12:00');
  const [cancellationPolicy, setCancellationPolicy] = useState(
    initialHotel?.cancellationPolicy || '',
  );
  const [childrenPolicy, setChildrenPolicy] = useState(initialHotel?.childrenPolicy || '');
  const [familyPolicy, setFamilyPolicy] = useState(initialHotel?.familyPolicy || '');
  const [rules, setRules] = useState(initialHotel?.rules || '');

  const [status, setStatus] = useState<HotelStatus>(initialHotel?.status || 'draft');
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>(
    initialHotel?.verificationStatus || 'unverified',
  );
  const [startingPrice, setStartingPrice] = useState(
    initialHotel?.startingPrice !== undefined ? String(initialHotel.startingPrice) : '',
  );
  const [ownerIdsText, setOwnerIdsText] = useState((initialHotel?.ownerIds || []).join(', '));

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggleFacility = (fac: string) => {
    setFacilities((prev) =>
      prev.includes(fac) ? prev.filter((x) => x !== fac) : [...prev, fac],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !area.trim()) {
      setError('Hotel name and area are required.');
      return;
    }

    const latNum = latitude.trim() ? Number(latitude.trim()) : undefined;
    const lngNum = longitude.trim() ? Number(longitude.trim()) : undefined;
    if ((latNum !== undefined && Number.isNaN(latNum)) || (lngNum !== undefined && Number.isNaN(lngNum))) {
      setError('Latitude and Longitude must be valid decimal numbers or left blank.');
      return;
    }

    const gallery = galleryText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);

    const ownerIds = ownerIdsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        category: category.trim(),
        shortDescription: shortDescription.trim(),
        description: description.trim(),
        address: address.trim(),
        area: area.trim(),
        city: city.trim(),
        province: province.trim(),
        country: country.trim(),
        phone: phone.trim(),
        whatsapp: whatsapp.trim(),
        email: email.trim(),
        website: website.trim(),
        latitude: latNum,
        longitude: lngNum,
        addressDescription: addressDescription.trim(),
        coverImage: coverImage.trim(),
        gallery,
        facilities,
        foodAvailable,
        foodIncludedInPrice,
        checkInTime: checkInTime.trim(),
        checkOutTime: checkOutTime.trim(),
        cancellationPolicy: cancellationPolicy.trim(),
        childrenPolicy: childrenPolicy.trim(),
        familyPolicy: familyPolicy.trim(),
        rules: rules.trim(),
        startingPrice: startingPrice.trim() ? Number(startingPrice.trim()) : undefined,
        ...(isOwnerEdit
          ? {}
          : {
              status,
              verificationStatus,
              ownerIds,
              isDemo: initialHotel?.isDemo ?? false,
            }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save hotel.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* General Info */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#0B2545] border-b border-slate-100 pb-2">
          General Information
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Hotel Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="Hotel">Hotel</option>
              <option value="Luxury Hotel">Luxury Hotel</option>
              <option value="Family Hotel">Family Hotel</option>
              <option value="Guest House">Guest House</option>
              <option value="Inn">Inn</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Area / Locality *</label>
            <select
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {BANNU_AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Street Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Province</label>
              <input
                type="text"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Country</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Short Description</label>
          <input
            type="text"
            maxLength={240}
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Full Description</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
      </section>

      {/* Contact & Location */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#0B2545] border-b border-slate-100 pb-2">
          Contact & Map Coordinates
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+92 3XX XXXXXXX"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp Number</label>
            <input
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="+92 3XX XXXXXXX"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Hotel Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Website</label>
            <input
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Latitude (leave blank if unverified)
            </label>
            <input
              type="text"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              placeholder="e.g. 32.9889"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Longitude (leave blank if unverified)
            </label>
            <input
              type="text"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              placeholder="e.g. 70.6056"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Address Landmarks / Notes</label>
          <input
            type="text"
            value={addressDescription}
            onChange={(e) => setAddressDescription(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
      </section>

      {/* Photos */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#0B2545] border-b border-slate-100 pb-2">
          Photos
        </h3>
        <ImageUploader
          storagePrefix={`hotels/${initialHotel?.id || 'drafts'}/cover`}
          label="Cover Photograph"
          value={coverImage}
          onChange={setCoverImage}
        />
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Gallery Photo URLs (one per line)
          </label>
          <textarea
            rows={3}
            value={galleryText}
            onChange={(e) => setGalleryText(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
          />
        </div>
      </section>

      {/* Facilities & Dining */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#0B2545] border-b border-slate-100 pb-2">
          Facilities & Food Service
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {STANDARD_FACILITIES.map((fac) => (
            <label key={fac} className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={facilities.includes(fac)}
                onChange={() => toggleFacility(fac)}
                className="rounded border-slate-300"
              />
              <span>{fac}</span>
            </label>
          ))}
        </div>
        <div className="flex flex-wrap gap-6 pt-3 border-t border-slate-100">
          <label className="flex items-center gap-2 text-sm font-semibold text-[#0B2545] cursor-pointer">
            <input
              type="checkbox"
              checked={foodAvailable}
              onChange={(e) => setFoodAvailable(e.target.checked)}
            />
            <span>Food / Restaurant Available</span>
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={foodIncludedInPrice}
              onChange={(e) => setFoodIncludedInPrice(e.target.checked)}
            />
            <span>Meals Included in Room Price</span>
          </label>
        </div>
      </section>

      {/* Rules & Management */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#0B2545] border-b border-slate-100 pb-2">
          Hotel Rules & Policies
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Check-in Time</label>
            <input
              type="text"
              value={checkInTime}
              onChange={(e) => setCheckInTime(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Check-out Time</label>
            <input
              type="text"
              value={checkOutTime}
              onChange={(e) => setCheckOutTime(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Starting Price (PKR)</label>
            <input
              type="number"
              min={0}
              value={startingPrice}
              onChange={(e) => setStartingPrice(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Cancellation Policy</label>
            <input
              type="text"
              value={cancellationPolicy}
              onChange={(e) => setCancellationPolicy(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Children Policy</label>
            <input
              type="text"
              value={childrenPolicy}
              onChange={(e) => setChildrenPolicy(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Family Accommodation Policy</label>
          <input
            type="text"
            value={familyPolicy}
            onChange={(e) => setFamilyPolicy(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Other House Rules</label>
          <textarea
            rows={3}
            value={rules}
            onChange={(e) => setRules(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
        </div>
      </section>

      {!isOwnerEdit && (
        <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#0B2545] border-b border-slate-100 pb-2">
            Admin Management Controls
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Publication Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as HotelStatus)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="draft">Draft</option>
                <option value="pending_approval">Pending Approval</option>
                <option value="published">Published (Visible Publicly)</option>
                <option value="suspended">Suspended</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Verification Status</label>
              <select
                value={verificationStatus}
                onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="unverified">Unverified</option>
                <option value="verified">Verified</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Assigned Owner UIDs (comma-separated)
              </label>
              <input
                type="text"
                value={ownerIdsText}
                onChange={(e) => setOwnerIdsText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>
          </div>
        </section>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="flex items-center justify-end gap-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-700"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-[#F7C443] text-[#0B2545] text-sm font-bold hover:bg-[#E5B22E] cursor-pointer"
        >
          {saving ? 'Saving...' : initialHotel ? 'Save Hotel Changes' : 'Create Hotel'}
        </button>
      </div>
    </form>
  );
};
