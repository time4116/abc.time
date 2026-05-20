export type SceneName = 'ocean' | 'jungle' | 'savanna' | 'forest' | 'fantasy';

// Maps each letter to a background scene based on its animal's habitat
export const LETTER_SCENE: Record<string, SceneName> = {
  A: 'jungle',   // Alligator
  B: 'forest',   // Bear
  C: 'forest',   // Cat
  D: 'forest',   // Dog
  E: 'savanna',  // Elephant
  F: 'forest',   // Fox
  G: 'savanna',  // Giraffe
  H: 'savanna',  // Hippo
  I: 'jungle',   // Iguana
  J: 'ocean',    // Jellyfish
  K: 'savanna',  // Kangaroo
  L: 'savanna',  // Lion
  M: 'jungle',   // Monkey
  N: 'forest',   // Nightingale
  'Ñ': 'savanna',// Ñandú
  O: 'ocean',    // Octopus
  P: 'ocean',    // Penguin
  Q: 'jungle',   // Quetzal
  R: 'forest',   // Rabbit
  S: 'jungle',   // Snake
  T: 'jungle',   // Tiger
  U: 'fantasy',  // Unicorn
  V: 'savanna',  // Vulture
  W: 'ocean',    // Whale
  X: 'ocean',    // X-ray Fish
  Y: 'forest',   // Yak
  Z: 'savanna',  // Zebra
};
