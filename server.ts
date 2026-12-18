import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const BANNU_AREAS = [
  {
    name: 'Circular Road',
    summary: 'Central commercial hub with quick access to main markets, transport stands, and dining.',
    highlights: ['Central Bazaar Access', '24/7 Transport Connectivity', 'Traditional Eateries'],
  },
  {
    name: 'Cantt Area',
    summary: 'Quiet, tree-lined residential and administrative zone suited for families and official visitors.',
    highlights: ['Peaceful Surroundings', 'High Security', 'Family Friendly'],
  },
  {
    name: 'Kohat Road',
    summary: 'Major northern gateway connecting Bannu with Kohat and Peshawar.',
    highlights: ['Highway Access', 'Parking Friendly', 'Easy Intercity Arrival'],
  },
  {
    name: 'Miranshah Road',
    summary: 'Western corridor serving regional travellers and commercial visitors.',
    highlights: ['Commercial Corridor', 'Local Guest Houses', 'Budget Options'],
  },
  {
    name: 'Lakki Gate',
    summary: 'Historic walled-city gate neighborhood near heritage markets and traditional food spots.',
    highlights: ['Historic Heritage', 'Bannu Beef Pulao Spots', 'Walking Access'],
  },
  {
    name: 'Township',
    summary: 'Modern planned residential sector with educational institutions and newer hospitality venues.',
    highlights: ['Spacious Roads', 'University Proximity', 'Modern Accommodations'],
  },
];

const BANNU_GUIDE = {
  systemName: 'Bannu Hotel Stay System',
  city: 'Bannu',
  province: 'Khyber Pakhtunkhwa',
  country: 'Pakistan',
  currency: 'PKR',
  areas: BANNU_AREAS,
  seasons: [
    {
      season: 'October – March',
      weather: 'Cool & pleasant (10°C – 24°C)',
      advice: 'Peak comfortable travel season for exploring Bannu bazaars and surrounding valleys.',
    },
    {
      season: 'April – June',
      weather: 'Warm to hot (25°C – 41°C)',
      advice: 'Choose AC rooms with backup electricity/generator support.',
    },
    {
      season: 'July – September',
      weather: 'Warm with monsoon breezes (26°C – 38°C)',
      advice: 'Confirm AC availability and covered parking when requesting stays.',
    },
  ],
  culinarySpecialties: [
    {
      name: 'Bannu Beef Pulao',
      note: 'Signature slow-cooked aromatic rice with spiced beef, famous across Khyber Pakhtunkhwa.',
    },
    {
      name: 'Painda (Sohbat)',
      note: 'Traditional Pashtun festive dish of shredded flatbread soaked in rich spiced meat broth.',
    },
    {
      name: 'Charcoal Seekh Kabab & Karahi',
      note: 'Freshly grilled meats and tomato-ginger karahi served with hot tandoori naan.',
    },
    {
      name: 'Peshawari & Bannu Kahwa',
      note: 'Cardamom-infused green tea served after meals as a mark of hospitality.',
    },
  ],
  faqs: [
    {
      q: 'How does request-based booking work?',
      a: 'You submit a reservation request with your preferred room type and dates. Hotel management reviews room availability and confirms your booking—no online prepayment is charged.',
    },
    {
      q: 'Is CNIC or Passport required at check-in?',
      a: 'Yes, all registered hotels in Bannu require a valid original CNIC (for Pakistani citizens) or Passport (for international visitors) at check-in.',
    },
    {
      q: 'Are room rates shown in PKR final?',
      a: 'Nightly rates are quoted in Pakistani Rupees (PKR) and locked as a price snapshot on your booking request so later rate updates do not alter your submitted request.',
    },
    {
      q: 'How can hotel owners list their property?',
      a: 'Hotel owners can sign in and submit an application at /owner/apply. Once verified and approved by the Administrator, they gain full dashboard access.',
    },
  ],
};

function computeNights(checkIn: string, checkOut: string): number {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(checkIn) || !dateRegex.test(checkOut)) return 0;
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) return 0;
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  // Health & system metadata
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      system: 'Bannu Hotel Stay System',
      currency: 'PKR',
      languages: ['en', 'ur'],
      timestamp: new Date().toISOString(),
    });
  });

  // Bannu area directory
  app.get('/api/hotels/areas', (_req, res) => {
    res.json({ areas: BANNU_AREAS });
  });

  // Bannu district & hospitality guide
  app.get('/api/bannu/guide', (_req, res) => {
    res.json(BANNU_GUIDE);
  });

  // Server-side booking quote & validation
  app.post('/api/bookings/validate', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const checkIn = typeof body.checkIn === 'string' ? body.checkIn.trim() : '';
    const checkOut = typeof body.checkOut === 'string' ? body.checkOut.trim() : '';
    const numberOfRooms = Number(body.numberOfRooms);
    const pricePerNight = Number(body.pricePerNight);
    const adults = Number(body.adults);
    const children = Number(body.children ?? 0);
    const maxAdults = Number(body.maxAdults ?? 10);
    const maxChildren = Number(body.maxChildren ?? 10);
    const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';

    const nights = computeNights(checkIn, checkOut);
    if (nights < 1 || nights > 90) {
      res.status(400).json({
        valid: false,
        error: 'Stay duration must be between 1 and 90 nights.',
      });
      return;
    }

    if (!Number.isFinite(numberOfRooms) || numberOfRooms < 1 || numberOfRooms > 20) {
      res.status(400).json({
        valid: false,
        error: 'Number of rooms must be between 1 and 20.',
      });
      return;
    }

    if (!Number.isFinite(pricePerNight) || pricePerNight < 0) {
      res.status(400).json({
        valid: false,
        error: 'Invalid nightly rate.',
      });
      return;
    }

    if (adults > maxAdults * numberOfRooms || children > maxChildren * numberOfRooms) {
      res.status(400).json({
        valid: false,
        error: `Selected rooms support up to ${maxAdults * numberOfRooms} adults and ${maxChildren * numberOfRooms} children.`,
      });
      return;
    }

    if (customerPhone) {
      const cleaned = customerPhone.replace(/[\s\-()]/g, '');
      if (!/^\+?\d{7,15}$/.test(cleaned)) {
        res.status(400).json({
          valid: false,
          error: 'Please enter a valid phone number (7–15 digits).',
        });
        return;
      }
    }

    const estimatedTotal = Math.round(pricePerNight * nights * numberOfRooms);
    const referencePreview = `BNU-${Math.floor(100000 + Math.random() * 900000)}`;

    res.json({
      valid: true,
      nights,
      numberOfRooms,
      pricePerNight,
      estimatedTotal,
      currency: 'PKR',
      referencePreview,
    });
  });

  // Contact inquiry ticket endpoint
  app.post('/api/contact/inquiry', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
    const email = typeof body.email === 'string' ? body.email.trim().slice(0, 160) : '';
    const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 80) : 'General';
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : '';

    if (name.length < 2 || !email.includes('@') || message.length < 5) {
      res.status(400).json({
        ok: false,
        error: 'Please provide your name, a valid email address, and a message.',
      });
      return;
    }

    const ticketId = `INQ-${Date.now().toString().slice(-6)}`;
    res.status(201).json({
      ok: true,
      ticketId,
      topic,
      receivedAt: new Date().toISOString(),
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bannu Hotel Stay System backend listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
