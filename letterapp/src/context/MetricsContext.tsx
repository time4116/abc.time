import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { AppState } from 'react-native';
import { LetterProgress, Session, StreakData } from '../types/metrics';
import { loadAllLetterProgress, saveLetterProgress, saveSession } from '../utils/metrics';
import { loadStreak, saveStreak, advanceStreak } from '../utils/streak';
import { calcLetterConfidence, calcSeedValues } from '../utils/confidence';
import { useProfile } from './ProfileContext';
import { Language } from '../data/languages';

const POINTS_PER_TRACE     = 10;
const POINTS_PER_CORRECT   = 5;
const QUALIFY_TRACES       = 3;
const QUALIFY_ROUNDS       = 5;

interface SessionAccum {
  startTime: number;
  lettersTraced: string[];
  recognitionRounds: number;
  pointsEarned: number;
  language: Language | null;
}

interface MetricsContextValue {
  letterProgress: Record<string, LetterProgress>;
  streak: StreakData;
  loadProgressForLanguage: (language: Language) => Promise<void>;
  recordTraceDone: (language: Language, letter: string, durationMs: number) => void;
  recordRecognitionRound: (language: Language, letter: string, correct: boolean) => void;
  getConfidence: (language: Language, letter: string) => number;
  seedConfidence: (language: Language, letter: string, confidence: number) => void;
  checkAndFlushStreak: () => Promise<void>;
}

const BLANK_STREAK: StreakData = { currentStreak: 0, longestStreak: 0, lastActiveDate: null, streakFreezes: 0 };

const MetricsContext = createContext<MetricsContextValue>({
  letterProgress: {},
  streak: BLANK_STREAK,
  loadProgressForLanguage: async () => {},
  recordTraceDone: () => {},
  recordRecognitionRound: () => {},
  getConfidence: () => 0,
  seedConfidence: () => {},
  checkAndFlushStreak: async () => {},
});

export function MetricsProvider({ children }: { children: React.ReactNode }) {
  const { activeProfile } = useProfile();
  const profileId = activeProfile?.id ?? '';

  const [letterProgress, setLetterProgress] = useState<Record<string, LetterProgress>>({});
  const [streak, setStreak] = useState<StreakData>(BLANK_STREAK);

  const sessionRef = useRef<SessionAccum>({
    startTime: Date.now(),
    lettersTraced: [],
    recognitionRounds: 0,
    pointsEarned: 0,
    language: null,
  });

  // Reset when profile changes
  useEffect(() => {
    setLetterProgress({});
    sessionRef.current = { startTime: Date.now(), lettersTraced: [], recognitionRounds: 0, pointsEarned: 0, language: null };
    if (profileId) loadStreak(profileId).then(setStreak);
    else setStreak(BLANK_STREAK);
  }, [profileId]);

  const flushSession = useCallback(async () => {
    if (!profileId) return;
    const { startTime, lettersTraced, recognitionRounds, pointsEarned, language } = sessionRef.current;
    if (lettersTraced.length === 0 && recognitionRounds === 0) return;

    const session: Session = {
      sessionDate: new Date().toISOString().split('T')[0],
      sessionDuration: Math.round((Date.now() - startTime) / 1000),
      lettersTraced: [...lettersTraced],
      recognitionRounds,
      pointsEarned,
      languageUsed: language ?? 'en',
    };
    await saveSession(profileId, session);

    if (lettersTraced.length >= QUALIFY_TRACES || recognitionRounds >= QUALIFY_ROUNDS) {
      const current = await loadStreak(profileId);
      const updated = advanceStreak(current);
      await saveStreak(profileId, updated);
      setStreak(updated);
    }

    sessionRef.current = { startTime: Date.now(), lettersTraced: [], recognitionRounds: 0, pointsEarned: 0, language: null };
  }, [profileId]);

  const checkAndFlushStreak = useCallback(async () => {
    const { lettersTraced, recognitionRounds } = sessionRef.current;
    if (lettersTraced.length >= QUALIFY_TRACES || recognitionRounds >= QUALIFY_ROUNDS) {
      await flushSession();
    }
  }, [flushSession]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'background' || state === 'inactive') flushSession();
    });
    return () => sub.remove();
  }, [flushSession]);

  const loadProgressForLanguage = useCallback(async (language: Language) => {
    if (!profileId) return;
    const list = await loadAllLetterProgress(profileId, language);
    const map: Record<string, LetterProgress> = {};
    for (const p of list) map[`${language}:${p.letter}`] = p;
    setLetterProgress(prev => ({ ...prev, ...map }));
  }, [profileId]);

  const recordTraceDone = useCallback((language: Language, letter: string, durationMs: number) => {
    if (!profileId) return;
    const key = `${language}:${letter}`;
    setLetterProgress(prev => {
      const ex = prev[key];
      const count = (ex?.traceCount ?? 0) + 1;
      const durationSec = durationMs / 1000;
      const avgDur = ex
        ? (ex.traceAvgDuration * ex.traceCount + durationSec) / count
        : durationSec;
      const updated: LetterProgress = {
        letter, language,
        traceCount: count,
        traceAvgDuration: avgDur,
        recognitionAttempts: ex?.recognitionAttempts ?? 0,
        recognitionCorrect: ex?.recognitionCorrect ?? 0,
        confidenceScore: ex?.confidenceScore ?? 0,
        lastSeen: Date.now(),
        firstMastered: ex?.firstMastered ?? null,
      };
      saveLetterProgress(profileId, updated);
      return { ...prev, [key]: updated };
    });
    const s = sessionRef.current;
    const tracedKey = `${language}:${letter}`;
    if (!s.lettersTraced.includes(tracedKey)) s.lettersTraced.push(tracedKey);
    if (!s.language) s.language = language;
    s.pointsEarned += POINTS_PER_TRACE;
  }, [profileId]);

  const recordRecognitionRound = useCallback((language: Language, letter: string, correct: boolean) => {
    if (!profileId) return;
    const key = `${language}:${letter}`;
    setLetterProgress(prev => {
      const ex = prev[key];
      const attempts = (ex?.recognitionAttempts ?? 0) + 1;
      const correctCount = (ex?.recognitionCorrect ?? 0) + (correct ? 1 : 0);
      const confidence = calcLetterConfidence(attempts, correctCount);
      const updated: LetterProgress = {
        letter, language,
        traceCount: ex?.traceCount ?? 0,
        traceAvgDuration: ex?.traceAvgDuration ?? 0,
        recognitionAttempts: attempts,
        recognitionCorrect: correctCount,
        confidenceScore: confidence,
        lastSeen: Date.now(),
        firstMastered: (ex?.confidenceScore ?? 0) < 0.8 && confidence >= 0.8
          ? Date.now()
          : (ex?.firstMastered ?? null),
      };
      saveLetterProgress(profileId, updated);
      return { ...prev, [key]: updated };
    });
    const s = sessionRef.current;
    s.recognitionRounds += 1;
    if (!s.language) s.language = language;
    if (correct) s.pointsEarned += POINTS_PER_CORRECT;
  }, [profileId]);

  const getConfidence = useCallback((language: Language, letter: string): number => {
    return letterProgress[`${language}:${letter}`]?.confidenceScore ?? 0;
  }, [letterProgress]);

  const seedConfidence = useCallback((language: Language, letter: string, confidence: number) => {
    if (!profileId) return;
    const key = `${language}:${letter}`;
    setLetterProgress(prev => {
      const ex = prev[key];
      // Don't overwrite real recognition data the child has already earned
      if (ex && ex.recognitionAttempts > 0) return prev;
      const seed = calcSeedValues(confidence);
      const updated: LetterProgress = {
        letter, language,
        traceCount: ex?.traceCount ?? 0,
        traceAvgDuration: ex?.traceAvgDuration ?? 0,
        recognitionAttempts: seed.attempts,
        recognitionCorrect: seed.correct,
        confidenceScore: seed.storedConfidence,
        lastSeen: Date.now(),
        firstMastered: seed.storedConfidence >= 0.8 ? (ex?.firstMastered ?? Date.now()) : (ex?.firstMastered ?? null),
      };
      saveLetterProgress(profileId, updated);
      return { ...prev, [key]: updated };
    });
  }, [profileId]);

  return (
    <MetricsContext.Provider value={{
      letterProgress, streak,
      loadProgressForLanguage,
      recordTraceDone,
      recordRecognitionRound,
      getConfidence,
      seedConfidence,
      checkAndFlushStreak,
    }}>
      {children}
    </MetricsContext.Provider>
  );
}

export function useMetrics() {
  return useContext(MetricsContext);
}
