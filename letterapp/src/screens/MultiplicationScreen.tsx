import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { useMath } from '../context/MathContext';
import { usePoints } from '../context/PointsContext';
import { NumberPad } from '../components/NumberPad';
import { RewardBurst } from '../components/RewardBurst';
import { RootStackParamList } from '../types/navigation';
import { playLetterDone, playWrongAnswer } from '../utils/sounds';
import { buildMultiplicationQueue, MathFact } from '../utils/gameLogic';

const POINTS_PER_CORRECT = 5;

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Multiplication'>;
};

type Phase = 'question' | 'correct' | 'wrong' | 'done';

type Fact = MathFact;

export function MultiplicationScreen({ navigation }: Props) {
  const { enabledTables, recordAnswer } = useMath();
  const { addPoints, availableChest }   = usePoints();

  const [queue,      setQueue]      = useState<Fact[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [answer,     setAnswer]     = useState('');
  const [phase,      setPhase]      = useState<Phase>('question');
  const [wrongShow,  setWrongShow]  = useState<number | null>(null);
  const [score,      setScore]      = useState(0);

  const availableChestRef    = useRef(availableChest);
  availableChestRef.current  = availableChest;
  const pendingAfterChestRef = useRef(false);

  useEffect(() => {
    const q = buildMultiplicationQueue(enabledTables);
    setQueue(q);
    setQueueIndex(0);
    setAnswer('');
    setPhase('question');
    setScore(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDigit = useCallback((d: string) => {
    if (phase !== 'question') return;
    setAnswer(prev => prev.length >= 3 ? prev : prev + d);
  }, [phase]);

  const handleBackspace = useCallback(() => {
    if (phase !== 'question') return;
    setAnswer(prev => prev.slice(0, -1));
  }, [phase]);

  const handleSubmit = useCallback(() => {
    if (phase !== 'question' || answer === '' || queue.length === 0) return;
    const fact     = queue[queueIndex];
    const expected = fact.a * fact.b;
    const typed    = parseInt(answer, 10);
    const nextIdx  = queueIndex + 1;

    if (typed === expected) {
      setPhase('correct');
      setScore(s => s + 1);
      addPoints(POINTS_PER_CORRECT);
      recordAnswer(fact.a, fact.b, true);
      playLetterDone();

      if (availableChestRef.current) {
        pendingAfterChestRef.current = true;
        setTimeout(() => navigation.navigate('Chest'), 800);
        return;
      }

      setTimeout(() => {
        setAnswer('');
        if (nextIdx >= queue.length) { setPhase('done'); }
        else { setQueueIndex(nextIdx); setPhase('question'); }
      }, 1200);

    } else {
      setPhase('wrong');
      setWrongShow(expected);
      recordAnswer(fact.a, fact.b, false);
      setTimeout(() => playWrongAnswer(), 200);
      setTimeout(() => {
        setWrongShow(null);
        setAnswer('');
        if (nextIdx >= queue.length) { setPhase('done'); }
        else { setQueueIndex(nextIdx); setPhase('question'); }
      }, 2000);
    }
  }, [phase, answer, queue, queueIndex, addPoints, recordAnswer, navigation]);

  useFocusEffect(
    useCallback(() => {
      if (!pendingAfterChestRef.current) return;
      pendingAfterChestRef.current = false;
      const nextIdx = queueIndex + 1;
      setAnswer('');
      if (nextIdx >= queue.length) { setPhase('done'); }
      else { setQueueIndex(nextIdx); setPhase('question'); }
    }, [queueIndex, queue]),
  );

  const handlePlayAgain = useCallback(() => {
    const q = buildMultiplicationQueue(enabledTables);
    setQueue(q);
    setQueueIndex(0);
    setAnswer('');
    setPhase('question');
    setScore(0);
  }, [enabledTables]);

  const fact = queue[queueIndex] ?? null;
  const total = queue.length;

  const answerBorderColor =
    phase === 'correct' ? '#51CF66' :
    phase === 'wrong'   ? '#FF4444' :
    answer !== ''       ? '#5050FF' : '#2A2A5A';

  // Done screen
  if (phase === 'done') {
    const pct = total > 0 ? Math.round((score / total) * 100) : 0;
    return (
      <LinearGradient colors={['#0C0A1E', '#0F0F1A', '#0A1628']} style={styles.fill}>
        <SafeAreaView style={styles.safe}>
          <View style={styles.doneBox}>
            <Text style={styles.doneStar}>{pct === 100 ? '🌟' : pct >= 80 ? '⭐' : '💪'}</Text>
            <Text style={styles.doneTitle}>Round Complete!</Text>
            <Text style={styles.doneScore}>{score} / {total}</Text>
            <Text style={styles.doneSub}>
              {pct === 100 ? 'Perfect — flawless!' :
               pct >= 80   ? 'Great work!' :
               pct >= 60   ? 'Getting stronger!' :
               'Keep practicing!'}
            </Text>
            <TouchableOpacity style={styles.playAgainBtn} onPress={handlePlayAgain} activeOpacity={0.85}>
              <Text style={styles.playAgainText}>Play Again</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.setupBtn}
              onPress={() => navigation.goBack()}
              activeOpacity={0.85}
            >
              <Text style={styles.setupText}>Change Tables</Text>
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
          <Text style={styles.progress}>{fact ? `${queueIndex + 1} / ${total}` : ''}</Text>
          <View style={styles.scoreBox}>
            <Text style={styles.scoreLabel}>SCORE</Text>
            <Text style={styles.scoreValue}>{score}</Text>
          </View>
        </View>

        {/* Problem */}
        <View style={styles.problemArea}>
          {fact && (
            <Text style={styles.problem}>
              {fact.a} × {fact.b} = ?
            </Text>
          )}
        </View>

        {/* Answer display */}
        <View style={[styles.answerBox, { borderColor: answerBorderColor }]}>
          <Text style={[
            styles.answerText,
            phase === 'correct' && styles.answerCorrect,
            phase === 'wrong'   && styles.answerWrong,
            answer === ''       && styles.answerPlaceholder,
          ]}>
            {answer !== '' ? answer : '?'}
          </Text>
        </View>

        {phase === 'wrong' && wrongShow !== null && (
          <Text style={styles.correctHint}>Answer: {wrongShow}</Text>
        )}

        {/* Number pad */}
        <View style={styles.padArea}>
          <NumberPad
            onDigit={handleDigit}
            onBackspace={handleBackspace}
            onSubmit={handleSubmit}
            submitDisabled={answer === ''}
            disabled={phase !== 'question'}
            accentColor={answerBorderColor}
          />
        </View>

        {phase === 'correct' && fact && (
          <RewardBurst color="#51CF66" letter={String(fact.a * fact.b)} visible />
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

  problemArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  problem: {
    fontSize: 56,
    fontFamily: 'FredokaOne',
    color: '#E0E0FF',
    textAlign: 'center',
    letterSpacing: 2,
  },

  answerBox: {
    alignSelf: 'center',
    minWidth: 140,
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 24,
    borderWidth: 3,
    backgroundColor: '#16163A',
    marginBottom: 8,
    alignItems: 'center',
  },
  answerText:        { fontSize: 52, fontFamily: 'FredokaOne', color: '#E0E0FF' },
  answerCorrect:     { color: '#51CF66' },
  answerWrong:       { color: '#FF4444' },
  answerPlaceholder: { color: '#2A2A5A' },
  correctHint: {
    textAlign: 'center',
    fontSize: 17,
    color: '#FF8080',
    fontWeight: '700',
    marginBottom: 8,
  },

  padArea: { paddingTop: 8 },

  // Done screen
  doneBox: {
    flex: 1, paddingHorizontal: 32,
    justifyContent: 'center', alignItems: 'center', gap: 16,
  },
  doneStar:  { fontSize: 64 },
  doneTitle: { fontSize: 38, fontFamily: 'FredokaOne', color: '#F0F0FF' },
  doneScore: { fontSize: 32, fontFamily: 'FredokaOne', color: '#FFD700' },
  doneSub:   { fontSize: 17, color: '#7070B0', textAlign: 'center' },
  playAgainBtn: {
    backgroundColor: '#4040FF', borderRadius: 20,
    paddingVertical: 18, paddingHorizontal: 48,
    alignItems: 'center', marginTop: 8,
    elevation: 6,
    shadowColor: '#4040FF', shadowOpacity: 0.5,
    shadowRadius: 10, shadowOffset: { width: 0, height: 4 },
  },
  playAgainText: { fontSize: 20, fontFamily: 'FredokaOne', color: 'white' },
  setupBtn: { marginTop: -4 },
  setupText: { fontSize: 15, color: '#3A3A70' },
});
