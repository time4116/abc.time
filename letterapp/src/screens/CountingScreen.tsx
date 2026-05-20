import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { PRODUCE, ProduceItem, randomProduce } from '../data/produce';
import { LetterChoiceGrid } from '../components/LetterChoiceGrid';
import { RewardBurst } from '../components/RewardBurst';
import { useCounting } from '../context/CountingContext';
import { usePoints } from '../context/PointsContext';
import { RootStackParamList } from '../types/navigation';
import { playLetterDone, playWrongAnswer } from '../utils/sounds';
import { COUNTING_RANGES, buildCountingQueue, pickCountingChoices } from '../utils/gameLogic';

const POINTS_PER_CORRECT = 3;

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Counting'>;
};

type Phase = 'question' | 'correct' | 'wrong' | 'done';
type Difficulty = 'easy' | 'medium' | 'hard';

// Stable scatter positions so the pile doesn't re-render on each keystroke
function useScatterPositions(count: number) {
  return useMemo(() => (
    Array.from({ length: count }, (_, i) => ({
      rot:   ((i * 47) % 50) - 25,
      scale: 0.85 + ((i * 31) % 30) / 100,
    }))
  ), [count]);
}

function ProducePile({ item, count }: { item: ProduceItem; count: number }) {
  const positions = useScatterPositions(count);
  const fontSize = count <= 5 ? 48 : count <= 10 ? 40 : 32;

  return (
    <View style={pile.container}>
      {positions.map((pos, i) => (
        <View
          key={i}
          style={{ transform: [{ rotate: `${pos.rot}deg` }, { scale: pos.scale }] }}
        >
          <Text style={{ fontSize }}>{item.emoji}</Text>
        </View>
      ))}
    </View>
  );
}

export function CountingScreen({ navigation }: Props) {
  const { recordAnswer }               = useCounting();
  const { addPoints, availableChest }  = usePoints();

  const [difficulty,  setDifficulty]  = useState<Difficulty>('easy');
  const [queue,       setQueue]       = useState<number[]>([]);
  const [queueIndex,  setQueueIndex]  = useState(0);
  const [produce,     setProduce]     = useState<ProduceItem>(PRODUCE[0]);
  const [choices,     setChoices]     = useState<string[]>([]);
  const [phase,       setPhase]       = useState<Phase>('question');
  const [wrongChoice, setWrongChoice] = useState<string | null>(null);
  const [score,       setScore]       = useState(0);

  const availableChestRef    = useRef(availableChest);
  availableChestRef.current  = availableChest;
  const pendingAfterChestRef = useRef(false);

  const buildRound = useCallback((q: number[], idx: number, diff: Difficulty) => {
    const [min, max] = COUNTING_RANGES[diff];
    setChoices(pickCountingChoices(q[idx], min, max));
    setProduce(randomProduce());
    setPhase('question');
    setWrongChoice(null);
  }, []);

  useEffect(() => {
    const q = buildCountingQueue(...COUNTING_RANGES['easy']);
    setQueue(q);
    setQueueIndex(0);
    setScore(0);
    buildRound(q, 0, 'easy');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChangeDifficulty = useCallback((diff: Difficulty) => {
    const q = buildCountingQueue(...COUNTING_RANGES[diff]);
    setDifficulty(diff);
    setQueue(q);
    setQueueIndex(0);
    setScore(0);
    buildRound(q, 0, diff);
  }, [buildRound]);

  const handleChoose = useCallback((choice: string) => {
    if (phase !== 'question' || queue.length === 0) return;
    const correct  = queue[queueIndex];
    const nextIdx  = queueIndex + 1;

    if (parseInt(choice, 10) === correct) {
      setPhase('correct');
      setScore(s => s + 1);
      addPoints(POINTS_PER_CORRECT);
      recordAnswer(correct, true);
      playLetterDone();

      if (availableChestRef.current) {
        pendingAfterChestRef.current = true;
        setTimeout(() => navigation.navigate('Chest'), 800);
        return;
      }

      setTimeout(() => {
        if (nextIdx >= queue.length) { setPhase('done'); }
        else { setQueueIndex(nextIdx); buildRound(queue, nextIdx, difficulty); }
      }, 1200);

    } else {
      setPhase('wrong');
      setWrongChoice(choice);
      recordAnswer(correct, false);
      setTimeout(() => playWrongAnswer(), 200);
      setTimeout(() => {
        setWrongChoice(null);
        if (nextIdx >= queue.length) { setPhase('done'); }
        else { setQueueIndex(nextIdx); buildRound(queue, nextIdx, difficulty); }
      }, 1600);
    }
  }, [phase, queue, queueIndex, difficulty, addPoints, recordAnswer, buildRound, navigation]);

  useFocusEffect(
    useCallback(() => {
      if (!pendingAfterChestRef.current) return;
      pendingAfterChestRef.current = false;
      const nextIdx = queueIndex + 1;
      if (nextIdx >= queue.length) { setPhase('done'); }
      else { setQueueIndex(nextIdx); buildRound(queue, nextIdx, difficulty); }
    }, [queueIndex, queue, difficulty, buildRound]),
  );

  const handlePlayAgain = useCallback(() => {
    const q = buildCountingQueue(...COUNTING_RANGES[difficulty]);
    setQueue(q);
    setQueueIndex(0);
    setScore(0);
    buildRound(q, 0, difficulty);
  }, [difficulty, buildRound]);

  const count = queue[queueIndex] ?? 0;
  const total = queue.length;
  const pct   = total > 0 ? Math.round((score / total) * 100) : 0;

  // Done screen
  if (phase === 'done') {
    return (
      <LinearGradient colors={['#0C0A1E', '#0F0F1A', '#0A1628']} style={styles.fill}>
        <SafeAreaView style={styles.safe}>
          <View style={styles.doneBox}>
            <Text style={styles.doneStar}>{pct === 100 ? '🌟' : pct >= 80 ? '⭐' : '💪'}</Text>
            <Text style={styles.doneTitle}>Round Complete!</Text>
            <Text style={styles.doneScore}>{score} / {total}</Text>
            <Text style={styles.doneSub}>
              {pct === 100 ? 'Perfect counting!' :
               pct >= 80   ? 'Great job!' :
               pct >= 60   ? 'Getting better!' :
               'Keep counting!'}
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
          <Text style={styles.progress}>{queue.length > 0 ? `${queueIndex + 1} / ${total}` : ''}</Text>
          <View style={styles.scoreBox}>
            <Text style={styles.scoreLabel}>SCORE</Text>
            <Text style={styles.scoreValue}>{score}</Text>
          </View>
        </View>

        {/* Difficulty selector */}
        <View style={styles.diffRow}>
          <Text style={styles.diffLabel}>Level:</Text>
          <View style={styles.diffSegment}>
            {(['easy','medium','hard'] as Difficulty[]).map(d => (
              <TouchableOpacity
                key={d}
                style={[styles.diffOption, difficulty === d && styles.diffOptionActive]}
                onPress={() => handleChangeDifficulty(d)}
                activeOpacity={0.8}
              >
                <Text style={[styles.diffText, difficulty === d && styles.diffTextActive]}>
                  {d === 'easy' ? '1–5' : d === 'medium' ? '1–10' : '1–20'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Prompt */}
        {queue.length > 0 && (
          <Text style={styles.prompt}>
            How many {produce.name} do you see?
          </Text>
        )}

        {/* Emoji pile */}
        <View style={styles.pileArea}>
          {queue.length > 0 && (
            <ProducePile item={produce} count={count} />
          )}
        </View>

        {/* Choices */}
        <View style={styles.choicesArea}>
          {choices.length > 0 && (
            <LetterChoiceGrid
              choices={choices}
              onChoose={handleChoose}
              wrongLetter={wrongChoice}
              correctLetter={phase === 'wrong' ? String(count) : null}
              disabled={phase !== 'question'}
            />
          )}
        </View>

        {phase === 'correct' && (
          <RewardBurst color="#51CF66" letter={String(count)} visible />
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

  diffRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  diffLabel:   { fontSize: 13, fontWeight: 'bold', color: '#5050A0', letterSpacing: 1 },
  diffSegment: {
    flexDirection: 'row',
    backgroundColor: '#12122A',
    borderRadius: 14,
    padding: 3,
    gap: 2,
  },
  diffOption: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 11,
  },
  diffOptionActive: { backgroundColor: '#2A2A6A' },
  diffText:         { fontSize: 13, fontWeight: '700', color: '#404080' },
  diffTextActive:   { color: '#A0A0FF' },

  prompt: {
    textAlign: 'center',
    fontSize: 20,
    fontFamily: 'FredokaOne',
    color: '#C0C0FF',
    paddingHorizontal: 24,
    marginBottom: 4,
  },

  pileArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },

  choicesArea: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },

  // Done screen
  doneBox: {
    flex: 1, paddingHorizontal: 32,
    justifyContent: 'center', alignItems: 'center', gap: 16,
  },
  doneStar:     { fontSize: 64 },
  doneTitle:    { fontSize: 38, fontFamily: 'FredokaOne', color: '#F0F0FF' },
  doneScore:    { fontSize: 32, fontFamily: 'FredokaOne', color: '#FFD700' },
  doneSub:      { fontSize: 17, color: '#7070B0', textAlign: 'center' },
  playAgainBtn: {
    backgroundColor: '#2A6A2A', borderRadius: 20,
    paddingVertical: 18, paddingHorizontal: 48,
    alignItems: 'center', marginTop: 8,
    elevation: 6,
    shadowColor: '#2A6A2A', shadowOpacity: 0.5,
    shadowRadius: 10, shadowOffset: { width: 0, height: 4 },
  },
  playAgainText: { fontSize: 20, fontFamily: 'FredokaOne', color: 'white' },
  backLink:      { marginTop: -4 },
  backLinkText:  { fontSize: 15, color: '#3A3A70' },
});

const pile = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    padding: 16,
    maxWidth: 340,
  },
});
