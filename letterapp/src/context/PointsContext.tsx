import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { loadPoints, savePoints, loadStickers, saveStickers } from '../utils/storage';
import { ChestDefinition, getBestAvailableChest } from '../data/chests';
import { Sticker } from '../data/stickers';
import { useProfile } from './ProfileContext';

interface PointsContextValue {
  points: number;
  stickers: Sticker[];
  availableChest: ChestDefinition | null;
  addPoints: (amount: number) => void;
  collectChest: (chest: ChestDefinition) => void;
  addStickers: (newStickers: Sticker[]) => void;
}

const PointsContext = createContext<PointsContextValue>({
  points: 0,
  stickers: [],
  availableChest: null,
  addPoints: () => {},
  collectChest: () => {},
  addStickers: () => {},
});

export function PointsProvider({ children }: { children: React.ReactNode }) {
  const { activeProfile } = useProfile();
  const profileId = activeProfile?.id ?? '';
  const [points,   setPoints]   = useState(0);
  const [stickers, setStickers] = useState<Sticker[]>([]);

  useEffect(() => {
    if (!profileId) { setPoints(0); setStickers([]); return; }
    loadPoints(profileId).then(setPoints);
    loadStickers(profileId).then(setStickers);
  }, [profileId]);

  const addPoints = useCallback((amount: number) => {
    if (!profileId) return;
    setPoints(prev => {
      const next = prev + amount;
      savePoints(profileId, next);
      return next;
    });
  }, [profileId]);

  const collectChest = useCallback((chest: ChestDefinition) => {
    if (!profileId) return;
    setPoints(prev => {
      const next = Math.max(0, prev - chest.cost + chest.reward);
      savePoints(profileId, next);
      return next;
    });
  }, [profileId]);

  const addStickers = useCallback((newStickers: Sticker[]) => {
    if (!profileId) return;
    setStickers(prev => {
      const next = [...prev, ...newStickers];
      saveStickers(profileId, next);
      return next;
    });
  }, [profileId]);

  return (
    <PointsContext.Provider value={{
      points,
      stickers,
      availableChest: getBestAvailableChest(points),
      addPoints,
      collectChest,
      addStickers,
    }}>
      {children}
    </PointsContext.Provider>
  );
}

export function usePoints() {
  return useContext(PointsContext);
}
