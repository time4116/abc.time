import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useProfile } from './ProfileContext';
import { loadCountingProgress, saveCountingProgress } from '../utils/storage';
import { CountingProgress } from '../types/metrics';
import { calcEMAConfidence } from '../utils/confidence';

interface CountingContextValue {
  countingProgress: Record<number, CountingProgress>;
  recordAnswer: (count: number, correct: boolean) => void;
}

const CountingContext = createContext<CountingContextValue>({
  countingProgress: {},
  recordAnswer: () => {},
});

export function CountingProvider({ children }: { children: React.ReactNode }) {
  const { activeProfile } = useProfile();
  const profileId = activeProfile?.id ?? '';

  const [countingProgress, setCountingProgress] = useState<Record<number, CountingProgress>>({});

  useEffect(() => {
    if (!profileId) return;
    loadCountingProgress(profileId).then(setCountingProgress);
  }, [profileId]);

  const recordAnswer = useCallback((count: number, correct: boolean) => {
    if (!profileId) return;
    setCountingProgress(prev => {
      const ex = prev[count] ?? { number: count, attempts: 0, correct: 0, confidenceScore: 0 };
      const attempts = ex.attempts + 1;
      const correctCount = ex.correct + (correct ? 1 : 0);
      const newConf = calcEMAConfidence(ex.confidenceScore, ex.attempts, correct);
      const next = {
        ...prev,
        [count]: { number: count, attempts, correct: correctCount, confidenceScore: newConf },
      };
      saveCountingProgress(profileId, next);
      return next;
    });
  }, [profileId]);

  return (
    <CountingContext.Provider value={{ countingProgress, recordAnswer }}>
      {children}
    </CountingContext.Provider>
  );
}

export function useCounting() {
  return useContext(CountingContext);
}
