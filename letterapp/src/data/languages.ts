export type Language = 'en' | 'es' | 'fr';

export interface LanguageConfig {
  code: Language;
  name: string;
  nativeName: string;
  flag: string;
  letterOrder: string[];
  // Overrides for phonics labels (values shown under the letter while tracing)
  phonics: Partial<Record<string, string>>;
}

export const LANGUAGES: Record<Language, LanguageConfig> = {
  en: {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    flag: '🇺🇸',
    letterOrder: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
    phonics: {
      A:'Aah', B:'Buh',  C:'Kuh',  D:'Duh',  E:'Eh',   F:'Fuh',
      G:'Guh', H:'Huh',  I:'Ih',   J:'Juh',  K:'Kuh',  L:'Luh',
      M:'Muh', N:'Nuh',  O:'Oh',   P:'Puh',  Q:'Kwuh', R:'Ruh',
      S:'Sss', T:'Tuh',  U:'Uh',   V:'Vuh',  W:'Wuh',  X:'Ks',
      Y:'Yuh', Z:'Zzz',
    },
  },

  es: {
    code: 'es',
    name: 'Spanish',
    nativeName: 'Español',
    flag: '🇪🇸',
    // Standard modern Spanish alphabet (RAE) — A-Z plus Ñ in position
    letterOrder: 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split(''),
    phonics: {
      A:'Ah',      B:'Bay',       C:'Say',        D:'Day',
      E:'Eh',      F:'Eff-ay',    G:'Hay',         H:'Ah-chay',
      I:'Ee',      J:'Hoh-tah',   K:'Kah',         L:'El-ay',
      M:'Em-ay',   N:'En-ay',     'Ñ':'En-yay',    O:'Oh',
      P:'Pay',     Q:'Koo',       R:'Err-ay',      S:'Es-ay',
      T:'Tay',     U:'Oo',        V:'Oovay',       W:'Doh-blay-vay',
      X:'Eks-ees', Y:'Ee-gray-go',Z:'Say-tah',
    },
  },

  fr: {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    flag: '🇫🇷',
    letterOrder: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
    phonics: {
      A:'Ah',    B:'Bay',  C:'Say',   D:'Day',
      E:'Euh',   F:'Eff',  G:'Zhay',  H:'Ash',
      I:'Ee',    J:'Zhee', K:'Kah',   L:'El',
      M:'Em',    N:'En',   O:'Oh',    P:'Pay',
      Q:'Koo',   R:'Ehr',  S:'Ess',   T:'Tay',
      U:'Oo',    V:'Vay',  W:'Doobluh-vay', X:'Eeks',
      Y:'Ee-greck', Z:'Zed',
    },
  },
};

export function getPhonics(lang: Language, letter: string): string {
  return LANGUAGES[lang].phonics[letter] ?? letter;
}
