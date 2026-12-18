export interface BannuAreaGuide {
  name: string;
  summary: string;
  highlights: string[];
}

export interface BannuGuideResponse {
  systemName: string;
  city: string;
  province: string;
  country: string;
  currency: string;
  areas: BannuAreaGuide[];
  seasons: { season: string; weather: string; advice: string }[];
  culinarySpecialties: { name: string; note: string }[];
  faqs: { q: string; a: string }[];
}

export async function fetchBackendHealth(): Promise<{
  status: string;
  system: string;
  currency: string;
  languages: string[];
  timestamp: string;
}> {
  const res = await fetch('/api/health');
  if (!res.ok) throw new Error('Backend health check failed');
  return res.json();
}

export async function fetchBannuGuide(): Promise<BannuGuideResponse> {
  const res = await fetch('/api/bannu/guide');
  if (!res.ok) throw new Error('Unable to load Bannu travel guide');
  return res.json();
}

export async function validateBookingQuote(payload: {
  checkIn: string;
  checkOut: string;
  numberOfRooms: number;
  pricePerNight: number;
  adults: number;
  children: number;
  maxAdults: number;
  maxChildren: number;
  customerPhone?: string;
}): Promise<{
  valid: boolean;
  nights?: number;
  estimatedTotal?: number;
  error?: string;
}> {
  const res = await fetch('/api/bookings/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function submitContactInquiry(payload: {
  name: string;
  email: string;
  topic: string;
  message: string;
}): Promise<{ ok: boolean; ticketId?: string; error?: string }> {
  const res = await fetch('/api/contact/inquiry', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}
