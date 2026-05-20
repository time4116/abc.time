export interface LetterProgress {
  letter: string;
  language: string;
  traceCount: number;
  traceAvgDuration: number;
  recognitionAttempts: number;
  recognitionCorrect: number;
  confidenceScore: number;
  lastSeen: number;
  firstMastered: number | null;
}

export interface Session {
  sessionDate: string;
  sessionDuration: number;
  lettersTraced: string[];
  recognitionRounds: number;
  pointsEarned: number;
  languageUsed: string;
}

export interface Profile {
  id: string;
  name: string;
  avatar: string;
  createdAt: number;
}

export interface StreakData {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  streakFreezes: number;
}

export interface CountingProgress {
  number: number;
  attempts: number;
  correct: number;
  confidenceScore: number;
}

export interface MathFactProgress {
  a: number;
  b: number;
  attempts: number;
  correct: number;
  confidenceScore: number;
  lastSeen: number;
}
