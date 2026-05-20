import { ChestRarity } from './chests';

export interface Sticker {
  id: string;
  emoji: string;
  name: string;
  rarity: ChestRarity;
}

// Pool of stickers per rarity — chest drops random ones from its pool
const POOLS: Record<ChestRarity, Omit<Sticker, 'id' | 'rarity'>[]> = {
  common: [
    { emoji: '⭐', name: 'Star' },
    { emoji: '🌈', name: 'Rainbow' },
    { emoji: '🎈', name: 'Balloon' },
    { emoji: '🍭', name: 'Lollipop' },
    { emoji: '🍪', name: 'Cookie' },
    { emoji: '🌻', name: 'Sunflower' },
    { emoji: '🐌', name: 'Snail' },
    { emoji: '🦆', name: 'Duck' },
    { emoji: '🍀', name: 'Clover' },
    { emoji: '🎵', name: 'Music Note' },
    { emoji: '🌼', name: 'Daisy' },
    { emoji: '🐸', name: 'Frog' },
  ],
  rare: [
    { emoji: '🦋', name: 'Butterfly' },
    { emoji: '🌸', name: 'Cherry Blossom' },
    { emoji: '🏆', name: 'Trophy' },
    { emoji: '🌙', name: 'Moon' },
    { emoji: '💫', name: 'Dizzy Star' },
    { emoji: '🌊', name: 'Wave' },
    { emoji: '🐬', name: 'Dolphin' },
    { emoji: '🦜', name: 'Parrot' },
    { emoji: '🎨', name: 'Palette' },
    { emoji: '🦁', name: 'Lion' },
    { emoji: '🐳', name: 'Whale' },
    { emoji: '🌺', name: 'Hibiscus' },
  ],
  epic: [
    { emoji: '🦄', name: 'Unicorn' },
    { emoji: '🔮', name: 'Crystal Ball' },
    { emoji: '👑', name: 'Crown' },
    { emoji: '💎', name: 'Diamond' },
    { emoji: '🔥', name: 'Fire' },
    { emoji: '⚡', name: 'Lightning' },
    { emoji: '🌋', name: 'Volcano' },
    { emoji: '🦅', name: 'Eagle' },
    { emoji: '🐉', name: 'Dragon' },
    { emoji: '🌠', name: 'Shooting Star' },
  ],
  legendary: [
    { emoji: '🏅', name: 'Medal' },
    { emoji: '🥇', name: 'Gold Medal' },
    { emoji: '🌌', name: 'Galaxy' },
    { emoji: '🎆', name: 'Fireworks' },
    { emoji: '✨', name: 'Sparkles' },
    { emoji: '🗝️', name: 'Key' },
    { emoji: '🏰', name: 'Castle' },
    { emoji: '🐲', name: 'Dragon Face' },
    { emoji: '🌟', name: 'Glowing Star' },
    { emoji: '💥', name: 'Explosion' },
  ],
};

// How many stickers each rarity drops
export const STICKER_DROP_COUNT: Record<ChestRarity, number> = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 5,
};

export function rollStickers(rarity: ChestRarity, owned: Sticker[]): Sticker[] {
  const pool = POOLS[rarity];
  const count = STICKER_DROP_COUNT[rarity];
  const ownedIds = new Set(owned.map(s => s.id));

  // Prefer unowned stickers, shuffle pool
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const picked: Sticker[] = [];

  // First pass: unowned
  for (const s of shuffled) {
    if (picked.length >= count) break;
    const id = `${rarity}_${s.emoji}`;
    if (!ownedIds.has(id)) picked.push({ ...s, id, rarity });
  }

  // Fill remainder with any random (duplicates ok once all collected)
  for (const s of shuffled) {
    if (picked.length >= count) break;
    const id = `${rarity}_${s.emoji}`;
    if (!picked.find(p => p.id === id)) {
      picked.push({ ...s, id, rarity });
    }
  }

  return picked;
}
