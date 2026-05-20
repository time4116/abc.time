export interface Point { x: number; y: number }
export interface Stroke { points: Point[] }
export interface LetterData {
  letter: string;
  phonicsLabel: string;
  color: string;
  strokes: Stroke[];
}

// All coordinates on a 0-100 grid (scaled to canvas at render time)
export const LETTERS: Record<string, LetterData> = {
  A: {
    letter: 'A', phonicsLabel: 'Aah', color: '#FF6B6B',
    strokes: [
      { points: [{x:50,y:5},{x:15,y:95}] },
      { points: [{x:50,y:5},{x:85,y:95}] },
      { points: [{x:28,y:62},{x:72,y:62}] },
    ],
  },
  B: {
    letter: 'B', phonicsLabel: 'Buh', color: '#4ECDC4',
    strokes: [
      { points: [{x:20,y:5},{x:20,y:95}] },
      { points: [{x:20,y:5},{x:55,y:5},{x:68,y:15},{x:68,y:38},{x:55,y:48},{x:20,y:48}] },
      { points: [{x:20,y:48},{x:60,y:48},{x:75,y:62},{x:75,y:82},{x:60,y:95},{x:20,y:95}] },
    ],
  },
  C: {
    letter: 'C', phonicsLabel: 'Kuh', color: '#45B7D1',
    strokes: [
      { points: [{x:80,y:22},{x:62,y:8},{x:38,y:8},{x:18,y:22},{x:10,y:50},{x:18,y:78},{x:38,y:92},{x:62,y:92},{x:80,y:78}] },
    ],
  },
  D: {
    letter: 'D', phonicsLabel: 'Duh', color: '#96CEB4',
    strokes: [
      { points: [{x:20,y:5},{x:20,y:95}] },
      { points: [{x:20,y:5},{x:55,y:5},{x:80,y:25},{x:80,y:75},{x:55,y:95},{x:20,y:95}] },
    ],
  },
  E: {
    letter: 'E', phonicsLabel: 'Eh', color: '#F7DC6F',
    strokes: [
      { points: [{x:70,y:5},{x:20,y:5},{x:20,y:95},{x:70,y:95}] },
      { points: [{x:20,y:50},{x:60,y:50}] },
    ],
  },
  F: {
    letter: 'F', phonicsLabel: 'Fuh', color: '#DDA0DD',
    strokes: [
      { points: [{x:70,y:5},{x:20,y:5},{x:20,y:95}] },
      { points: [{x:20,y:50},{x:62,y:50}] },
    ],
  },
  G: {
    letter: 'G', phonicsLabel: 'Guh', color: '#98D8C8',
    strokes: [
      { points: [{x:80,y:22},{x:62,y:8},{x:38,y:8},{x:18,y:22},{x:10,y:50},{x:18,y:78},{x:38,y:92},{x:62,y:92},{x:80,y:78},{x:80,y:52},{x:52,y:52}] },
    ],
  },
  H: {
    letter: 'H', phonicsLabel: 'Huh', color: '#FFB347',
    strokes: [
      { points: [{x:15,y:5},{x:15,y:95}] },
      { points: [{x:85,y:5},{x:85,y:95}] },
      { points: [{x:15,y:50},{x:85,y:50}] },
    ],
  },
  I: {
    letter: 'I', phonicsLabel: 'Ih', color: '#87CEEB',
    strokes: [
      { points: [{x:30,y:5},{x:70,y:5}] },
      { points: [{x:50,y:5},{x:50,y:95}] },
      { points: [{x:30,y:95},{x:70,y:95}] },
    ],
  },
  J: {
    letter: 'J', phonicsLabel: 'Juh', color: '#F4A460',
    strokes: [
      { points: [{x:35,y:5},{x:70,y:5}] },
      { points: [{x:55,y:5},{x:55,y:78},{x:40,y:93},{x:22,y:88}] },
    ],
  },
  K: {
    letter: 'K', phonicsLabel: 'Kuh', color: '#20B2AA',
    strokes: [
      { points: [{x:20,y:5},{x:20,y:95}] },
      { points: [{x:75,y:5},{x:20,y:50}] },
      { points: [{x:20,y:50},{x:75,y:95}] },
    ],
  },
  L: {
    letter: 'L', phonicsLabel: 'Luh', color: '#FF69B4',
    strokes: [
      { points: [{x:25,y:5},{x:25,y:95},{x:75,y:95}] },
    ],
  },
  M: {
    letter: 'M', phonicsLabel: 'Muh', color: '#9370DB',
    strokes: [
      { points: [{x:10,y:95},{x:10,y:5},{x:50,y:55},{x:90,y:5},{x:90,y:95}] },
    ],
  },
  N: {
    letter: 'N', phonicsLabel: 'Nuh', color: '#3CB371',
    strokes: [
      { points: [{x:15,y:95},{x:15,y:5},{x:85,y:95},{x:85,y:5}] },
    ],
  },
  O: {
    letter: 'O', phonicsLabel: 'Oh', color: '#FF7F50',
    strokes: [
      { points: [{x:50,y:5},{x:25,y:12},{x:10,y:30},{x:8,y:50},{x:10,y:70},{x:25,y:88},{x:50,y:95},{x:75,y:88},{x:90,y:70},{x:92,y:50},{x:90,y:30},{x:75,y:12},{x:50,y:5}] },
    ],
  },
  P: {
    letter: 'P', phonicsLabel: 'Puh', color: '#6495ED',
    strokes: [
      { points: [{x:20,y:5},{x:20,y:95}] },
      { points: [{x:20,y:5},{x:55,y:5},{x:72,y:18},{x:72,y:42},{x:55,y:55},{x:20,y:55}] },
    ],
  },
  Q: {
    letter: 'Q', phonicsLabel: 'Kwuh', color: '#DC143C',
    strokes: [
      { points: [{x:50,y:5},{x:25,y:12},{x:10,y:30},{x:8,y:50},{x:10,y:70},{x:25,y:88},{x:50,y:95},{x:75,y:88},{x:90,y:70},{x:92,y:50},{x:90,y:30},{x:75,y:12},{x:50,y:5}] },
      { points: [{x:60,y:72},{x:82,y:95}] },
    ],
  },
  R: {
    letter: 'R', phonicsLabel: 'Ruh', color: '#228B22',
    strokes: [
      { points: [{x:20,y:5},{x:20,y:95}] },
      { points: [{x:20,y:5},{x:55,y:5},{x:72,y:18},{x:72,y:42},{x:55,y:55},{x:20,y:55}] },
      { points: [{x:42,y:55},{x:75,y:95}] },
    ],
  },
  S: {
    letter: 'S', phonicsLabel: 'Sss', color: '#FF4500',
    strokes: [
      { points: [{x:75,y:20},{x:58,y:8},{x:35,y:8},{x:18,y:22},{x:20,y:42},{x:40,y:52},{x:60,y:58},{x:78,y:72},{x:78,y:85},{x:60,y:95},{x:35,y:95},{x:18,y:82}] },
    ],
  },
  T: {
    letter: 'T', phonicsLabel: 'Tuh', color: '#4169E1',
    strokes: [
      { points: [{x:10,y:5},{x:90,y:5}] },
      { points: [{x:50,y:5},{x:50,y:95}] },
    ],
  },
  U: {
    letter: 'U', phonicsLabel: 'Uh', color: '#DAA520',
    strokes: [
      { points: [{x:15,y:5},{x:15,y:75},{x:25,y:90},{x:50,y:95},{x:75,y:90},{x:85,y:75},{x:85,y:5}] },
    ],
  },
  V: {
    letter: 'V', phonicsLabel: 'Vuh', color: '#8B008B',
    strokes: [
      { points: [{x:10,y:5},{x:50,y:95},{x:90,y:5}] },
    ],
  },
  W: {
    letter: 'W', phonicsLabel: 'Wuh', color: '#2E8B57',
    strokes: [
      { points: [{x:5,y:5},{x:22,y:95},{x:50,y:55},{x:78,y:95},{x:95,y:5}] },
    ],
  },
  X: {
    letter: 'X', phonicsLabel: 'Ks', color: '#CD853F',
    strokes: [
      { points: [{x:12,y:5},{x:88,y:95}] },
      { points: [{x:88,y:5},{x:12,y:95}] },
    ],
  },
  Y: {
    letter: 'Y', phonicsLabel: 'Yuh', color: '#008B8B',
    strokes: [
      { points: [{x:10,y:5},{x:50,y:52}] },
      { points: [{x:90,y:5},{x:50,y:52}] },
      { points: [{x:50,y:52},{x:50,y:95}] },
    ],
  },
  Z: {
    letter: 'Z', phonicsLabel: 'Zzz', color: '#B22222',
    strokes: [
      { points: [{x:12,y:5},{x:88,y:5},{x:12,y:95},{x:88,y:95}] },
    ],
  },
  // Spanish letter
  'Ñ': {
    letter: 'Ñ', phonicsLabel: 'En-yay', color: '#E67E22',
    strokes: [
      // N body (shifted down to leave room for tilde)
      { points: [{x:15,y:95},{x:15,y:14},{x:85,y:95},{x:85,y:14}] },
      // Tilde (~) above
      { points: [{x:28,y:8},{x:37,y:3},{x:50,y:7},{x:63,y:3},{x:72,y:8}] },
    ],
  },
};

export const LETTER_ORDER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
