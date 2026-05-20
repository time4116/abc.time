import { Language } from '../data/languages';

export type RootStackParamList = {
  Home: undefined;
  LetterGrid: { language: Language };
  Trace: { letter: string; language: Language };
  Chest: undefined;
  Recognition: { language: Language };
  ProfileSetup: { isOnboarding: boolean };
  ProfileSwitcher: undefined;
  ParentDashboard: undefined;
  Placement: { language: Language };
  MultiplicationSetup: undefined;
  Multiplication: undefined;
  Counting: undefined;
};
