import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { useNavigate } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import type { Hotel } from '../types';
import { formatPKR } from '../utils/dateUtils';
import { useLanguage } from '../contexts/LanguageContext';

interface HotelMapProps {
  hotels: Hotel[];
  heightClass?: string;
}

const BANNU_CENTER: [number, number] = [32.9889, 70.6056];

export const HotelMap: React.FC<HotelMapProps> = ({ hotels, heightClass = 'h-[340px]' }) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const navigate = useNavigate();
  const { t } = useLanguage();

  const mappableHotels = hotels.filter(
    (h) =>
      typeof h.latitude === 'number' &&
      typeof h.longitude === 'number' &&
      !Number.isNaN(h.latitude) &&
      !Number.isNaN(h.longitude),
  );

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const initialCenter: [number, number] =
      mappableHotels.length > 0
        ? [mappableHotels[0].latitude!, mappableHotels[0].longitude!]
        : BANNU_CENTER;

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: 13,
      scrollWheelZoom: false,
    });

    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const bounds: [number, number][] = [];

    mappableHotels.forEach((hotel) => {
      const lat = hotel.latitude!;
      const lng = hotel.longitude!;
      bounds.push([lat, lng]);

      const icon = L.divIcon({
        className: 'bannu-map-pin',
        html: `<div style="width:32px;height:32px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:#DC2626;border:2.5px solid #FFFFFF;box-shadow:0 4px 10px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;"><div style="width:10px;height:10px;border-radius:9999px;background:#FFFFFF;"></div></div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32],
      });

      const marker = L.marker([lat, lng], { icon }).addTo(map);

      const container = document.createElement('div');
      container.className = 'p-3 font-sans';

      if (hotel.coverImage) {
        const img = document.createElement('img');
        img.src = hotel.coverImage;
        img.alt = hotel.name;
        img.style.width = '100%';
        img.style.height = '96px';
        img.style.objectFit = 'cover';
        img.style.borderRadius = '8px';
        img.style.marginBottom = '8px';
        container.appendChild(img);
      }

      const title = document.createElement('div');
      title.style.fontWeight = '700';
      title.style.fontSize = '14px';
      title.style.color = '#0B2545';
      title.textContent = hotel.name;
      container.appendChild(title);

      const addr = document.createElement('div');
      addr.style.fontSize = '12px';
      addr.style.color = '#475569';
      addr.style.marginTop = '2px';
      addr.textContent = hotel.address || `${hotel.area}, ${hotel.city}`;
      container.appendChild(addr);

      if (hotel.startingPrice && hotel.startingPrice > 0) {
        const price = document.createElement('div');
        price.style.fontSize = '12px';
        price.style.fontWeight = '700';
        price.style.color = '#047857';
        price.style.marginTop = '4px';
        price.textContent = `${formatPKR(hotel.startingPrice)} / night`;
        container.appendChild(price);
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.style.marginTop = '8px';
      btn.style.width = '100%';
      btn.style.padding = '6px 10px';
      btn.style.borderRadius = '6px';
      btn.style.background = '#0B2545';
      btn.style.color = '#FFFFFF';
      btn.style.fontSize = '12px';
      btn.style.fontWeight = '600';
      btn.style.cursor = 'pointer';
      btn.textContent = t('home.viewDetails');
      btn.onclick = () => navigate(`/hotels/${hotel.id}`);
      container.appendChild(btn);

      marker.bindPopup(container);
    });

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [hotels, mappableHotels.length, navigate, t]);

  return (
    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-[#E6F1EA]">
      <div ref={mapContainerRef} className={`w-full ${heightClass} z-0`} />
      {mappableHotels.length === 0 && (
        <div className="absolute bottom-3 inset-x-3 z-10 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-700 flex items-center gap-2 shadow-sm">
          <MapPin className="w-4 h-4 text-[#0B2545] shrink-0" />
          <span>{t('hotel.noCoordinates')}</span>
        </div>
      )}
    </div>
  );
};
