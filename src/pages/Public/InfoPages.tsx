import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CloudSun, Compass, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { fetchPlatformSettings } from '../../services/firestoreService';
import {
  fetchBannuGuide,
  submitContactInquiry,
  type BannuGuideResponse,
} from '../../services/apiService';
import type { PlatformSettings } from '../../types';

export const AboutBannuPage: React.FC = () => {
  const { t } = useLanguage();
  const [guide, setGuide] = useState<BannuGuideResponse | null>(null);

  useEffect(() => {
    fetchBannuGuide().then(setGuide).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#F4F7FB] py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <img
            src="/src/assets/images/hero_bannu_gateway_1797444287640.jpg"
            alt="Bannu Hospitality"
            referrerPolicy="no-referrer"
            className="w-full h-60 object-cover"
          />
          <div className="p-6 sm:p-8 space-y-4">
            <h1 className="font-display text-3xl font-extrabold text-[#0B2545]">
              {t('nav.aboutBannu')} — {t('brand.name')}
            </h1>
            <p className="text-slate-700 leading-relaxed">
              Bannu is a historic crossroads of southern Khyber Pakhtunkhwa, known for its warm Pashtun hospitality, vibrant bazaars, and renowned culinary heritage such as Bannu Beef Pulao and Painda.
            </p>
            <p className="text-slate-700 leading-relaxed">
              <strong>Bannu Hotel Stay System</strong> connects families, business visitors, students, and travellers with verified hotels across Circular Road, Cantt Area, Kohat Road, Miranshah Road, Lakki Gate, and Township—with clear PKR pricing, facility details, food availability, and request-based reservations.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3">
              <div className="p-4 rounded-xl bg-[#F4F7FB] border border-slate-200">
                <h3 className="font-bold text-[#0B2545] mb-1">1. Search & Compare</h3>
                <p className="text-xs text-slate-600">
                  Filter hotels by Bannu area, room type, AC, food availability, and transparent PKR nightly rates.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#F4F7FB] border border-slate-200">
                <h3 className="font-bold text-[#0B2545] mb-1">2. Request Booking</h3>
                <p className="text-xs text-slate-600">
                  Submit a reservation request with locked rate snapshots and track confirmation status in real time.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#F4F7FB] border border-slate-200">
                <h3 className="font-bold text-[#0B2545] mb-1">3. Stay & Review</h3>
                <p className="text-xs text-slate-600">
                  Enjoy verified hospitality and submit honest reviews once your stay is marked completed.
                </p>
              </div>
            </div>
          </div>
        </div>

        {guide && (
          <>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#0B2545] flex items-center gap-2">
                <Compass className="w-5 h-5" />
                <span>Bannu Neighborhood & Stay Zone Guide</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {guide.areas.map((a) => (
                  <Link
                    key={a.name}
                    to={`/hotels?area=${encodeURIComponent(a.name)}`}
                    className="p-4 rounded-xl border border-slate-200 hover:border-[#0B2545] transition-colors"
                  >
                    <h3 className="font-bold text-sm text-[#0B2545] mb-1">{a.name}</h3>
                    <p className="text-xs text-slate-600 mb-2">{a.summary}</p>
                    <div className="text-[11px] font-medium text-slate-500">
                      {a.highlights.join(' · ')}
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#0B2545] flex items-center gap-2">
                <CloudSun className="w-5 h-5" />
                <span>Best Time to Visit & Weather Tips</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {guide.seasons.map((s) => (
                  <div key={s.season} className="p-4 rounded-xl bg-[#F4F7FB] border border-slate-200">
                    <div className="font-bold text-sm text-[#0B2545]">{s.season}</div>
                    <div className="text-xs font-semibold text-emerald-700 mt-0.5">{s.weather}</div>
                    <p className="text-xs text-slate-600 mt-2">{s.advice}</p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { t } = useLanguage();
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Booking Assistance');
  const [message, setMessage] = useState('');
  const [ticketId, setTicketId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchPlatformSettings().then(setSettings).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await submitContactInquiry({ name, email, topic, message });
      if (!res.ok) {
        setError(res.error || 'Unable to submit inquiry.');
      } else {
        setTicketId(res.ticketId || 'INQ-RECEIVED');
      }
    } catch {
      setError('Unable to reach backend service.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B2545]">
            {t('nav.contact')}
          </h1>
          <p className="text-sm text-slate-600">
            Have questions about hotel listings, booking requests, or partnering with Bannu Hotel Stay System? Reach our team below.
          </p>
          <div className="space-y-3 text-sm text-slate-700">
            <div className="flex items-center gap-3">
              <MapPin className="w-4 h-4 text-[#0B2545]" />
              <span>Bannu, Khyber Pakhtunkhwa, Pakistan</span>
            </div>
            {settings?.contactEmail && (
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-[#0B2545]" />
                <span>{settings.contactEmail}</span>
              </div>
            )}
            {settings?.contactPhone && (
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#0B2545]" />
                <span>{settings.contactPhone}</span>
              </div>
            )}
          </div>
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <p className="text-xs font-bold text-[#0B2545]">Own or manage a hotel in Bannu?</p>
            <p className="text-xs text-slate-600">
              Submit an owner application to manage rooms, rates, dining menus, and booking confirmations.
            </p>
            <Link
              to="/owner/apply"
              className="inline-block px-4 py-2 rounded-lg bg-[#0B2545] text-white text-xs font-semibold"
            >
              {t('footer.registerHotel')}
            </Link>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
          {ticketId ? (
            <div className="text-center py-8 space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h2 className="font-display text-lg font-bold text-[#0B2545]">Inquiry Received</h2>
              <p className="text-xs font-mono font-bold text-[#0B2545]">Ticket: {ticketId}</p>
              <p className="text-sm text-slate-600">
                Thank you for contacting Bannu Hotel Stay System. For urgent stay questions, please call or WhatsApp the hotel directly from its listing page.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTicketId('');
                  setMessage('');
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0B2545]">Send an Inquiry</h2>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Name"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="Booking Assistance">Booking Assistance</option>
                <option value="Hotel Partnership">Hotel Owner Partnership</option>
                <option value="Listing Correction">Listing Information Update</option>
                <option value="Technical Support">Technical Support</option>
              </select>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can we help?"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
              {error && <p className="text-xs text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-[#F7C443] text-[#0B2545] font-bold text-sm hover:bg-[#E5B22E]"
              >
                {busy ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export const PrivacyPolicyPage: React.FC = () => (
  <div className="min-h-screen bg-[#F4F7FB] py-10 px-4">
    <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
      <div className="flex items-center gap-2 text-[#0B2545] font-display text-2xl font-bold">
        <ShieldCheck className="w-6 h-6" />
        <h1>Privacy Policy — Bannu Hotel Stay System</h1>
      </div>
      <section className="space-y-2">
        <h2 className="font-bold text-[#0B2545]">1. Information Collected</h2>
        <p>
          Bannu Hotel Stay System collects only the contact details (name, email, phone number) required to process your booking requests, owner applications, and account settings.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-bold text-[#0B2545]">2. Strict Access Isolation</h2>
        <p>
          Your booking history and personal profile are private and protected by Firestore Security Rules. Only you, the assigned hotel management for your requested stay, and authorized platform administrators can view your reservation details.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-bold text-[#0B2545]">3. Verified Reviews</h2>
        <p>
          Guest reviews are tied strictly to completed bookings and undergo administrator moderation before appearing publicly.
        </p>
      </section>
    </div>
  </div>
);

export const TermsPage: React.FC = () => (
  <div className="min-h-screen bg-[#F4F7FB] py-10 px-4">
    <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
      <h1 className="font-display text-2xl font-bold text-[#0B2545]">
        Terms & Conditions — Bannu Hotel Stay System
      </h1>
      <section className="space-y-2">
        <h2 className="font-bold text-[#0B2545]">1. Request-Based Reservations</h2>
        <p>
          Bookings submitted through Bannu Hotel Stay System are <strong>reservation requests</strong>. A reservation becomes confirmed only after hotel management verifies daily room inventory and updates the booking status to Confirmed.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-bold text-[#0B2545]">2. Pricing & Snapshots</h2>
        <p>
          Room rates are quoted in Pakistani Rupees (PKR) at the time of request and stored as an immutable snapshot on your booking record.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="font-bold text-[#0B2545]">3. Check-in Identification</h2>
        <p>
          Guests must present valid government-issued identification (CNIC or Passport) at hotel check-in in compliance with local regulations in Bannu, Khyber Pakhtunkhwa.
        </p>
      </section>
    </div>
  </div>
);
