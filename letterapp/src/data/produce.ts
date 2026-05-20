export interface ProduceItem {
  emoji: string;
  name: string;
}

export const PRODUCE: ProduceItem[] = [
  { emoji: '🍎', name: 'apples' },
  { emoji: '🍊', name: 'oranges' },
  { emoji: '🍋', name: 'lemons' },
  { emoji: '🍇', name: 'grapes' },
  { emoji: '🍓', name: 'strawberries' },
  { emoji: '🥕', name: 'carrots' },
  { emoji: '🥦', name: 'broccoli' },
  { emoji: '🌽', name: 'corn' },
  { emoji: '🍆', name: 'eggplants' },
  { emoji: '🍑', name: 'peaches' },
  { emoji: '🍒', name: 'cherries' },
  { emoji: '🍍', name: 'pineapples' },
  { emoji: '🥝', name: 'kiwis' },
  { emoji: '🍉', name: 'watermelons' },
  { emoji: '🍌', name: 'bananas' },
  { emoji: '🍅', name: 'tomatoes' },
  { emoji: '🫐', name: 'blueberries' },
  { emoji: '🥭', name: 'mangoes' },
  { emoji: '🍐', name: 'pears' },
  { emoji: '🫑', name: 'peppers' },
];

export function randomProduce(): ProduceItem {
  return PRODUCE[Math.floor(Math.random() * PRODUCE.length)];
}
