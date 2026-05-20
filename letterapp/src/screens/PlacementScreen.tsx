import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { LANGUAGES, Language } from '../data/languages';
import { ANIMALS } from '../data/animals';
import { LETTERS } from '../data/letters';
import { LetterChoiceGrid } from '../components/LetterChoiceGrid';
import { useMetrics } from '../context/MetricsContext';
import { useProfile } from '../context/ProfileContext';
import { savePlacementDone } from '../utils/storage';
import { RootStackParamList } from '../types/navigation';
import { playLetterPhonics } from '../utils/sounds';

const TOTAL_QUESTIONS = 12;
const CHOICES_PER_QUESTION = 3;

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Placement'>;
  route: RouteProp<RootStackParamList, 'Placement'>;
};

type Phase = 'intro' | 'question' | 'wrong' | 'done';

export function PlacementScreen({ navigation, route }: Props) {
  const { language }              = route.params;
  const letterOrder               = LANGUAGES[language].letterOrder;
  const { seedConfidence }        = useMetrics();
  const { activeProfile }         = useProfile();

  const [phase,       setPhase]       = useState<Phase>('intro');
  const [qIndex,      setQIndex]      = useState(0);
  const [target,      setTarget]      = useState('');
  const [choices,     setChoices]     = useState<string[]>([]);
  const [wrongLetter, setWrongLetter] = useState<string | null>(null);
  const [resultMap,   setResultMap]   = useState<Record<string, boolean>>({});

  const progressAnim = useRef(new Animated.Value(0)).current;

  // Shuffle and pick questions upfront
  const questionsRef = useRef<string[]>([]);
  useEffect(() => {
    const shuffled = [...letterOrder].sort(() => Math.random() - 0.5).slice(0, TOTAL_QUESTIONS);
    questionsRef.current = shuffled;
  }, []);

  useEffect(() => {
    if (phase !== 'question' || questionsRef.current.length === 0) return;
    Animated.timing(progressAnim, {
      toValue: (qIndex + 1) / TOTAL_QUESTIONS,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [qIndex, phase]);

  const buildQuestion = useCallback((idx: number) => {
    const tgt = questionsRef.current[idx];
    const pool = letterOrder.filter(l => l !== tgt).sort(() => Math.random() - 0.5);
    const dists = pool.slice(0, CHOICES_PER_QUESTION - 1);
    setTarget(tgt);
    setChoices([tgt, ...dists].sort(() => Math.random() - 0.5));
    setPhase('question');
    setWrongLetter(null);
    setTimeout(() => playLetterPhonics(language as Language, tgt), 300);
  }, [letterOrder, language]);

  const startAssessment = () => buildQuestion(0);

  const handleSkip = async () => {
    if (activeProfile) await savePlacementDone(activeProfile.id, language);
    navigation.replace('Home');
  };

  const finishAssessment = useCallback(async (results: Record<string, boolean>) => {
    // Seed confidence: correct first-tap → 0.8, wrong → 0.3
    for (const [letter, correct] of Object.entries(results)) {
      seedConfidence(language as Language, letter, correct ? 0.8 : 0.3);
    }
    if (activeProfile) await savePlacementDone(activeProfile.id, language);
    setPhase('done');
  }, [language, seedConfidence, activeProfile]);

  const handleChoose = useCallback((letter: string) => {
    if (phase !== 'question') return;

    if (letter === target) {
      const updated = { ...resultMap, [target]: true };
      setResultMap(updated);
      const next = qIndex + 1;
      if (next >= TOTAL_QUESTIONS) {
        finishAssessment(updated);
      } else {
        setQIndex(next);
        setTimeout(() => buildQuestion(next), 400);
      }
    } else {
      setPhase('wrong');
      setWrongLetter(letter);
      const updated = { ...resultMap, [target]: resultMap[target] ?? false };
      setResultMap(updated);
      setTimeout(() => { setPhase('question'); setWrongLetter(null); }, 650);
    }
  }, [phase, target, qIndex, resultMap, buildQuestion, finishAssessment]);

  const animal     = ANIMALS[language]?.[target];
  const letterData = LETTERS[target];

  const correctCount = Object.values(resultMap).filter(Boolean).length;

  return (
    <LinearGradient colors={['#0C0A1E', '#0F0F1A', '#0A1628']} style={styles.fill}>
      <SafeAreaView style={styles.safe}>

        {phase === 'intro' && (
          <View style={styles.introBox}>
            <Text style={styles.introTitle}>Quick Check!</Text>
            <Text style={styles.introBody}>
              Let's see what letters you already know. Tap the letter that matches each animal.
              It only takes a minute — or skip to start fresh.
            </Text>
            <TouchableOpacity style={styles.startBtn} onPress={startAssessment} activeOpacity={0.85}>
              <Text style={styles.startBtnText}>Start Check</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.skipBtn} onPress={handleSkip} activeOpacity={0.75}>
              <Text style={styles.skipText}>Skip, start from scratch</Text>
            </TouchableOpacity>
          </View>
        )}

        {(phase === 'question' || phase === 'wrong') && (
          <>
            {/* Progress bar */}
            <View style={styles.progressTrack}>
              <Animated.View
                style={[styles.progressFill, {
                  width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
                  backgroundColor: letterData?.color ?? '#6060FF',
                }]}
              />
            </View>

            <View style={styles.counter}>
              <Text style={styles.counterText}>{qIndex + 1} / {TOTAL_QUESTIONS}</Text>
              <TouchableOpacity onPress={handleSkip}>
                <Text style={styles.skipInline}>Skip assessment</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.cue}>
              <Text style={styles.emoji}>{animal?.emoji ?? '?'}</Text>
              <Text style={styles.animalName}>{animal?.name ?? ''}</Text>
              <Text style={styles.prompt}>Which letter does this start with?</Text>
            </View>

            <View style={styles.gridArea}>
              <LetterChoiceGrid
                choices={choices}
                onChoose={handleChoose}
                wrongLetter={wrongLetter}
                disabled={false}
              />
            </View>
          </>
        )}

        {phase === 'done' && (
          <View style={styles.doneBox}>
            <Text style={styles.doneEmoji}>🎉</Text>
            <Text style={styles.doneTitle}>All set!</Text>
            <Text style={styles.doneBody}>
              You got {correctCount} out of {TOTAL_QUESTIONS} right.
              {'\n'}Your learning is calibrated and ready to go!
            </Text>
            <TouchableOpacity
              style={styles.startBtn}
              onPress={() => navigation.replace('Home')}
              activeOpacity={0.85}
            >
              <Text style={styles.startBtnText}>Let's go!</Text>
            </TouchableOpacity>
          </View>
        )}

      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  safe: { flex: 1 },
  introBox: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
  },
  introTitle: { fontSize: 38, fontFamily: 'FredokaOne', color: '#F0F0FF', textAlign: 'center' },
  introBody: { fontSize: 17, color: '#7070B0', textAlign: 'center', lineHeight: 26 },
  startBtn: {
    backgroundColor: '#5050FF',
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 48,
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#5050FF',
    shadowOpacity: 0.5,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  startBtnText: { fontSize: 20, fontFamily: 'FredokaOne', color: 'white' },
  skipBtn: { marginTop: -4 },
  skipText: { fontSize: 14, color: '#3A3A70' },
  progressTrack: {
    height: 6,
    backgroundColor: '#1A1A3A',
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 3 },
  counter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  counterText: { fontSize: 14, color: '#5050A0', fontWeight: 'bold' },
  skipInline: { fontSize: 14, color: '#3A3A70' },
  cue: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  emoji:      { fontSize: 100 },
  animalName: { fontSize: 32, fontFamily: 'FredokaOne', color: '#D0D0FF' },
  prompt:     { fontSize: 15, color: '#5050A0', textAlign: 'center' },
  gridArea:   { paddingHorizontal: 24, paddingBottom: 52 },
  doneBox: {
    flex: 1,
    paddingHorizontal: 28,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
  },
  doneEmoji: { fontSize: 72 },
  doneTitle: { fontSize: 38, fontFamily: 'FredokaOne', color: '#F0F0FF' },
  doneBody:  { fontSize: 17, color: '#7070B0', textAlign: 'center', lineHeight: 26 },
});
