import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useProfile } from './ProfileContext';
import {
  loadMathFacts, saveMathFacts,
  loadEnabledTables, saveEnabledTables,
} from '../utils/storage';
import { MathFactProgress } from '../types/metrics';
import { calcEMAConfidence } from '../utils/confidence';

interface MathContextValue {
  enabledTables: number[];
  factProgress: Record<string, MathFactProgress>;
  toggleTable: (n: number) => void;
  selectAllTables: () => void;
  clearAllTables: () => void;
  recordAnswer: (a: number, b: number, correct: boolean) => void;
}

const MathContext = createContext<MathContextValue>({
  enabledTables: [1,2,3,4,5,6,7,8,9,10,11,12],
  factProgress: {},
  toggleTable: () => {},
  selectAllTables: () => {},
  clearAllTables: () => {},
  recordAnswer: () => {},
});

const ALL_TABLES = [1,2,3,4,5,6,7,8,9,10,11,12];

export function MathProvider({ children }: { children: React.ReactNode }) {
  const { activeProfile } = useProfile();
  const profileId = activeProfile?.id ?? '';

  const [enabledTables, setEnabledTables] = useState<number[]>(ALL_TABLES);
  const [factProgress,  setFactProgress]  = useState<Record<string, MathFactProgress>>({});

  useEffect(() => {
    if (!profileId) return;
    loadEnabledTables(profileId).then(setEnabledTables);
    loadMathFacts(profileId).then(setFactProgress);
  }, [profileId]);

  const toggleTable = useCallback((n: number) => {
    if (!profileId) return;
    setEnabledTables(prev => {
      const next = prev.includes(n)
        ? prev.filter(t => t !== n)
        : [...prev, n].sort((a, b) => a - b);
      saveEnabledTables(profileId, next);
      return next;
    });
  }, [profileId]);

  const selectAllTables = useCallback(() => {
    if (!profileId) return;
    setEnabledTables(ALL_TABLES);
    saveEnabledTables(profileId, ALL_TABLES);
  }, [profileId]);

  const clearAllTables = useCallback(() => {
    if (!profileId) return;
    setEnabledTables([]);
    saveEnabledTables(profileId, []);
  }, [profileId]);

  const recordAnswer = useCallback((a: number, b: number, correct: boolean) => {
    if (!profileId) return;
    const key = `${a}x${b}`;
    setFactProgress(prev => {
      const ex = prev[key] ?? { a, b, attempts: 0, correct: 0, confidenceScore: 0, lastSeen: 0 };
      const attempts = ex.attempts + 1;
      const correctCount = ex.correct + (correct ? 1 : 0);
      const newConf = calcEMAConfidence(ex.confidenceScore, ex.attempts, correct);
      const updated: MathFactProgress = {
        a, b, attempts, correct: correctCount,
        confidenceScore: newConf,
        lastSeen: Date.now(),
      };
      const next = { ...prev, [key]: updated };
      saveMathFacts(profileId, next);
      return next;
    });
  }, [profileId]);

  return (
    <MathContext.Provider value={{
      enabledTables, factProgress,
      toggleTable, selectAllTables, clearAllTables, recordAnswer,
    }}>
      {children}
    </MathContext.Provider>
  );
}

export function useMath() {
  return useContext(MathContext);
}
