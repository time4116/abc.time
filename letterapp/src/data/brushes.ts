export type BrushStyle = 'classic' | 'rainbow' | 'bubbles' | 'polkadot' | 'stars' | 'glitter' | 'glow';

export interface BrushConfig {
  id: BrushStyle;
  label: string;
  emoji: string;
}

export const BRUSHES: BrushConfig[] = [
  { id: 'classic',  label: 'Classic',   emoji: '✏️' },
  { id: 'rainbow',  label: 'Rainbow',   emoji: '🌈' },
  { id: 'bubbles',  label: 'Bubbles',   emoji: '🫧' },
  { id: 'polkadot', label: 'Polka Dot', emoji: '🟣' },
  { id: 'stars',    label: 'Stars',     emoji: '⭐' },
  { id: 'glitter',  label: 'Glitter',   emoji: '✨' },
  { id: 'glow',     label: 'Glow',      emoji: '💫' },
];
