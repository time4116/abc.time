import { ImpactFeedbackStyle, NotificationFeedbackType } from 'expo-haptics';

export type ChestRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface ChestDefinition {
  rarity: ChestRarity;
  label: string;
  cost: number;
  reward: number;
  pokesRequired: number;
  colors: {
    base: string;
    lid: string;
    accent: string;
    lock: string;
    glow: string;
    label: string;
  };
  haptic: {
    pokeStyle: ImpactFeedbackStyle;
    openType: NotificationFeedbackType;
    openBursts: number; // how many rapid haptic pulses on open
  };
  speech: {
    intro: string;
    reward: string;
    pitch: number;
    rate: number;
  };
}

export const CHESTS: ChestDefinition[] = [
  {
    rarity: 'common',
    label: 'Common',
    cost: 60,
    reward: 15,
    pokesRequired: 3,
    colors: {
      base: '#7B4F2E',
      lid: '#9B6340',
      accent: '#C8A04A',
      lock: '#AAAAAA',
      glow: '#C8A04A',
      label: '#5C3317',
    },
    haptic: {
      pokeStyle: ImpactFeedbackStyle.Light,
      openType: NotificationFeedbackType.Success,
      openBursts: 1,
    },
    speech: { intro: 'Common chest!', reward: 'Nice! Fifteen bonus points!', pitch: 1.0, rate: 0.85 },
  },
  {
    rarity: 'rare',
    label: 'Rare',
    cost: 100,
    reward: 40,
    pokesRequired: 3,
    colors: {
      base: '#3A5F96',
      lid: '#4A76BB',
      accent: '#87CEEB',
      lock: '#4169E1',
      glow: '#87CEEB',
      label: '#1A3A6B',
    },
    haptic: {
      pokeStyle: ImpactFeedbackStyle.Medium,
      openType: NotificationFeedbackType.Success,
      openBursts: 2,
    },
    speech: { intro: 'Rare chest!', reward: 'Wow! Forty bonus points!', pitch: 1.15, rate: 0.8 },
  },
  {
    rarity: 'epic',
    label: 'Epic',
    cost: 250,
    reward: 100,
    pokesRequired: 4,
    colors: {
      base: '#4A2278',
      lid: '#6030A0',
      accent: '#C39BD3',
      lock: '#DA70D6',
      glow: '#9B59B6',
      label: '#2E1060',
    },
    haptic: {
      pokeStyle: ImpactFeedbackStyle.Heavy,
      openType: NotificationFeedbackType.Success,
      openBursts: 3,
    },
    speech: { intro: 'Epic chest!', reward: 'Amazing! One hundred bonus points!', pitch: 1.3, rate: 0.75 },
  },
  {
    rarity: 'legendary',
    label: 'Legendary',
    cost: 500,
    reward: 200,
    pokesRequired: 4,
    colors: {
      base: '#8B6000',
      lid: '#B8860B',
      accent: '#FFD700',
      lock: '#FF6347',
      glow: '#FFD700',
      label: '#5C4000',
    },
    haptic: {
      pokeStyle: ImpactFeedbackStyle.Heavy,
      openType: NotificationFeedbackType.Success,
      openBursts: 5,
    },
    speech: { intro: 'Legendary!', reward: 'Incredible! Two hundred bonus points!', pitch: 1.5, rate: 0.7 },
  },
];

// Returns the highest rarity chest the player can afford, or null
export function getBestAvailableChest(points: number): ChestDefinition | null {
  for (let i = CHESTS.length - 1; i >= 0; i--) {
    if (points >= CHESTS[i].cost) return CHESTS[i];
  }
  return null;
}

// Points awarded per completed letter trace
export const POINTS_PER_LETTER = 10;
