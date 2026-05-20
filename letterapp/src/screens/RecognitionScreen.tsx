import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Image, ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp, useFocusEffect } from '@react-navigation/native';
import { LANGUAGES, Language } from '../data/languages';
import { ANIMALS } from '../data/animals';
import { LETTERS } from '../data/letters';
import { LETTER_ART_ASSETS } from '../data/letterArtAssets';
import { LetterChoiceGrid } from '../components/LetterChoiceGrid';
import { RewardBurst } from '../components/RewardBurst';
import { usePoints } from '../context/PointsContext';
import { useMetrics } from '../context/MetricsContext';
import { RootStackParamList } from '../types/navigation';
import { playAnimalName, playLetterDone, playLetterName, playWrongAnswer } from '../utils/sounds';
import { hardChoiceCount, pickDistractors, shuffle } from '../utils/gameLogic';

const POINTS_PER_CORRECT = 5;

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Recognition'>;
  route: RouteProp<RootStackParamList, 'Recognition'>;
};

type Phase = 'loading' | 'question' | 'correct' | 'wrong' | 'done';
type Difficulty = 'easy' | 'hard';

export function RecognitionScreen({ navigation, route }: Props) {
  const { language }  = route.params;
  const letterOrder   = LANGUAGES[language].letterOrder;

  const { addPoints, availableChest }                                      = usePoints();
  const { letterProgress, recordRecognitionRound, loadProgressForLanguage } = useMetrics();

  const [difficulty,   setDifficulty]   = useState<Difficulty>('easy');
  const [queue,        setQueue]        = useState<string[]>([]);
  const [queueIndex,   setQueueIndex]   = useState(0);
  // null = not yet loaded; string = current letter
  const [target,       setTarget]       = useState<string | null>(null);
  const [choices,      setChoices]      = useState<string[]>([]);
  const [phase,        setPhase]        = useState<Phase>('loading');
  const [wrongLetter,  setWrongLetter]  = useState<string | null>(null);
  const [score,        setScore]        = useState(0);
  const [roundsPlayed, setRoundsPlayed] = useState(0);

  const availableChestRef  = useRef(availableChest);
  availableChestRef.current = availableChest;
  // Set before navigating to ChestScreen so useFocusEffect can advance the queue on return
  const pendingAfterChestRef = useRef(false);

  // Keep a stable ref to confidence so buildRound always uses the latest values
  const confRef = useRef<Record<string, number>>({});
  useEffect(() => {
    const map: Record<string, number> = {};
    for (const l of letterOrder) {
      map[l] = letterProgress[`${language}:${l}`]?.confidenceScore ?? 0;
    }
    confRef.current = map;
  }, [letterProgress, language, letterOrder]);

  const buildRound = useCallback((
    queueArr: string[],
    idx: number,
    sessionRounds: number,
    diff: Difficulty,
  ) => {
    const tgt      = queueArr[idx];
    const nChoices = diff === 'easy' ? 2 : hardChoiceCount(sessionRounds);
    const dists    = pickDistractors(tgt, letterOrder, confRef.current, nChoices - 1);

    setTarget(tgt);
    setChoices(shuffle([tgt, ...dists]));
    setPhase('question');
    setWrongLetter(null);

    setTimeout(() => playAnimalName(language as Language, tgt), 300);
  }, [letterOrder, language]);

  // Load progress then build first round
  useEffect(() => {
    loadProgressForLanguage(language as Language).then(() => {
      const q = shuffle(letterOrder);
      setQueue(q);
      setQueueIndex(0);
      buildRound(q, 0, 0, 'easy');
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChoose = useCallback((letter: string) => {
    if (phase !== 'question' || target === null) return;

    playLetterName(language as Language, letter);

    if (letter === target) {
      setPhase('correct');
      recordRecognitionRound(language as Language, target, true);
      addPoints(POINTS_PER_CORRECT);
      setScore(s => s + 1);
      playLetterDone();

      if (availableChestRef.current) {
        pendingAfterChestRef.current = true;
        setTimeout(() => navigation.navigate('Chest'), 800);
        return;
      }

      const nextIdx    = queueIndex + 1;
      const nextRounds = roundsPlayed + 1;
      if (nextIdx >= queue.length) {
        setTimeout(() => setPhase('done'), 1400);
      } else {
        setTimeout(() => {
          setQueueIndex(nextIdx);
          setRoundsPlayed(nextRounds);
          buildRound(queue, nextIdx, nextRounds, difficulty);
        }, 1400);
      }
    } else {
      setPhase('wrong');
      setWrongLetter(letter);
      recordRecognitionRound(language as Language, target, false);
      setTimeout(() => playWrongAnswer(), 200);
      setTimeout(() => {
        setWrongLetter(null);
        const nextIdx    = queueIndex + 1;
        const nextRounds = roundsPlayed + 1;
        if (nextIdx >= queue.length) {
          setPhase('done');
        } else {
          setQueueIndex(nextIdx);
          setRoundsPlayed(nextRounds);
          buildRound(queue, nextIdx, nextRounds, difficulty);
        }
      }, 1600);
    }
  }, [phase, target, queueIndex, queue, roundsPlayed, difficulty,
      language, buildRound, recordRecognitionRound, addPoints]);

  useFocusEffect(
    useCallback(() => {
      if (!pendingAfterChestRef.current) return;
      pendingAfterChestRef.current = false;
      const nextIdx    = queueIndex + 1;
      const nextRounds = roundsPlayed + 1;
      if (nextIdx >= queue.length) {
        setPhase('done');
      } else {
        setQueueIndex(nextIdx);
        setRoundsPlayed(nextRounds);
        buildRound(queue, nextIdx, nextRounds, difficulty);
      }
    }, [queueIndex, queue, roundsPlayed, difficulty, buildRound]),
  );

  const handleChangeDifficulty = useCallback((diff: Difficulty) => {
    setDifficulty(diff);
    // Rebuild choices for the current letter at the new difficulty
    if (target === null) return;
    const nChoices = diff === 'easy' ? 2 : hardChoiceCount(roundsPlayed);
    const dists    = pickDistractors(target, letterOrder, confRef.current, nChoices - 1);
    setChoices(shuffle([target, ...dists]));
  }, [target, letterOrder, roundsPlayed]);

  const handlePlayAgain = useCallback(() => {
    const q = shuffle(letterOrder);
    setQueue(q);
    setQueueIndex(0);
    setScore(0);
    setRoundsPlayed(0);
    buildRound(q, 0, 0, difficulty);
  }, [letterOrder, difficulty, buildRound]);

  const animal      = target ? ANIMALS[language]?.[target] : null;
  const letterData  = target ? LETTERS[target] : null;
  const artSrc      = target ? LETTER_ART_ASSETS[target] : null;
  const accentColor = letterData?.color ?? '#6060FF';
  const total       = queue.length;

  // Done screen
  if (phase === 'done') {
    return (
      <LinearGradient colors={['#0C0A1E', '#0F0F1A', '#0A1628']} style={styles.fill}>
        <SafeAreaView style={styles.safe}>
          <View style={styles.doneBox}>
            <Text style={styles.doneStar}>⭐</Text>
            <Text style={styles.doneTitle}>Round Complete!</Text>
            <Text style={styles.doneScore}>{score} / {total}</Text>
            <Text style={styles.doneSub}>
              {score === total
                ? 'Perfect score!'
                : score >= Math.ceil(total * 0.8)
                  ? 'Great job!'
                  : "Keep practicing — you'll get there!"}
            </Text>
            <TouchableOpacity style={styles.playAgainBtn} onPress={handlePlayAgain} activeOpacity={0.85}>
              <Text style={styles.playAgainText}>Play Again</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.backLink} onPress={() => navigation.goBack()}>
              <Text style={styles.backLinkText}>Back to Home</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#0C0A1E', '#0F0F1A', '#0A1628']} style={styles.fill}>
      <SafeAreaView style={styles.safe}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          <Text style={styles.progress}>
            {target !== null ? `${queueIndex + 1} / ${total}` : ''}
          </Text>
          <View style={styles.scoreBox}>
            <Text style={styles.scoreLabel}>SCORE</Text>
            <Text style={styles.scoreValue}>{score}</Text>
          </View>
        </View>

        {/* Animal image cue */}
        <View style={styles.cue}>
          {target === null ? (
            <ActivityIndicator size="large" color="#5050A0" />
          ) : artSrc ? (
            <Image source={artSrc} style={styles.artImage} resizeMode="contain" />
          ) : (
            <Text style={styles.emoji}>{animal?.emoji ?? '?'}</Text>
          )}
          {animal && <Text style={styles.animalName}>{animal.name}</Text>}
          <Text style={styles.prompt}>Which letter does this start with?</Text>
        </View>

        {/* Difficulty selector — prominent, above choices */}
        <View style={styles.diffRow}>
          <Text style={styles.diffRowLabel}>Choices:</Text>
          <View style={styles.diffSegment}>
            <TouchableOpacity
              style={[styles.diffOption, difficulty === 'easy' && styles.diffOptionActive]}
              onPress={() => handleChangeDifficulty('easy')}
              activeOpacity={0.8}
            >
              <Text style={[styles.diffOptionText, difficulty === 'easy' && styles.diffOptionTextActive]}>
                2  Easy
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.diffOption, difficulty === 'hard' && styles.diffOptionActiveHard]}
              onPress={() => handleChangeDifficulty('hard')}
              activeOpacity={0.8}
            >
              <Text style={[styles.diffOptionText, difficulty === 'hard' && styles.diffOptionTextHard]}>
                More  Hard
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Choice grid */}
        <View style={styles.gridArea}>
          {choices.length > 0 && (
            <LetterChoiceGrid
              choices={choices}
              onChoose={handleChoose}
              wrongLetter={wrongLetter}
              correctLetter={phase === 'wrong' ? target : null}
              disabled={phase !== 'question'}
            />
          )}
        </View>

        {phase === 'correct' && target !== null && (
          <RewardBurst color={accentColor} letter={target} visible />
        )}

      </SafeAreaView>

    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  safe: { flex: 1 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 4,
  },
  backBtn:    { padding: 8 },
  backText:   { fontSize: 18, color: '#5050A0' },
  progress:   { fontSize: 15, fontFamily: 'FredokaOne', color: '#6060A0' },
  scoreBox:   { alignItems: 'flex-end' },
  scoreLabel: { fontSize: 10, color: '#5050A0', fontWeight: 'bold', letterSpacing: 2 },
  scoreValue: { fontSize: 26, fontFamily: 'FredokaOne', color: '#FFD700' },

  cue: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  artImage:   { width: 220, height: 220 },
  emoji:      { fontSize: 120 },
  animalName: { fontSize: 28, fontFamily: 'FredokaOne', color: '#D0D0FF' },
  prompt:     { fontSize: 14, color: '#5050A0', textAlign: 'center' },

  // Difficulty selector
  diffRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  diffRowLabel: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#5050A0',
    letterSpacing: 1,
  },
  diffSegment: {
    flexDirection: 'row',
    backgroundColor: '#12122A',
    borderRadius: 14,
    padding: 3,
    gap: 2,
  },
  diffOption: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 11,
  },
  diffOptionActive:     { backgroundColor: '#2A2A6A' },
  diffOptionActiveHard: { backgroundColor: '#3A1A00' },
  diffOptionText:     { fontSize: 14, fontWeight: '700', color: '#404080' },
  diffOptionTextActive: { color: '#A0A0FF' },
  diffOptionTextHard:   { color: '#FF8C00' },

  gridArea: { paddingHorizontal: 24, paddingBottom: 48 },

  // Done screen
  doneBox: {
    flex: 1,
    paddingHorizontal: 32,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  doneStar:      { fontSize: 64 },
  doneTitle:     { fontSize: 38, fontFamily: 'FredokaOne', color: '#F0F0FF' },
  doneScore:     { fontSize: 32, fontFamily: 'FredokaOne', color: '#FFD700' },
  doneSub:       { fontSize: 17, color: '#7070B0', textAlign: 'center' },
  playAgainBtn: {
    backgroundColor: '#5050FF',
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 48,
    alignItems: 'center',
    marginTop: 8,
    elevation: 6,
    shadowColor: '#5050FF',
    shadowOpacity: 0.5,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  playAgainText: { fontSize: 20, fontFamily: 'FredokaOne', color: 'white' },
  backLink:      { marginTop: -4 },
  backLinkText:  { fontSize: 15, color: '#3A3A70' },
});
