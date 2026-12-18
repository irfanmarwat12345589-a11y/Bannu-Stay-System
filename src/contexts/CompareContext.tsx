import React, { createContext, useContext, useState } from 'react';
import type { Hotel } from '../types';

interface CompareContextValue {
  compareHotels: Hotel[];
  toggleCompare: (hotel: Hotel) => { added: boolean; limitReached: boolean };
  removeCompare: (hotelId: string) => void;
  clearCompare: () => void;
  isInCompare: (hotelId: string) => boolean;
}

const CompareContext = createContext<CompareContextValue | undefined>(undefined);

export const CompareProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [compareHotels, setCompareHotels] = useState<Hotel[]>([]);

  const isInCompare = (hotelId: string) => compareHotels.some((h) => h.id === hotelId);

  const toggleCompare = (hotel: Hotel) => {
    if (isInCompare(hotel.id)) {
      setCompareHotels((prev) => prev.filter((h) => h.id !== hotel.id));
      return { added: false, limitReached: false };
    }
    if (compareHotels.length >= 3) {
      return { added: false, limitReached: true };
    }
    setCompareHotels((prev) => [...prev, hotel]);
    return { added: true, limitReached: false };
  };

  const removeCompare = (hotelId: string) => {
    setCompareHotels((prev) => prev.filter((h) => h.id !== hotelId));
  };

  const clearCompare = () => setCompareHotels([]);

  return (
    <CompareContext.Provider
      value={{ compareHotels, toggleCompare, removeCompare, clearCompare, isInCompare }}
    >
      {children}
    </CompareContext.Provider>
  );
};

export function useCompare(): CompareContextValue {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used within CompareProvider');
  return ctx;
}
