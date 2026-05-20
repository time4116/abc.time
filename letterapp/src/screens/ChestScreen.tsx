import React, { useState, useCallback, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import * as Haptics from 'expo-haptics';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { usePoints } from '../context/PointsContext';
import { playChestPoke, playChestOpen, playChestCelebration } from '../utils/sounds';
import { ChestView, ChestPhase } from '../components/ChestView';
import { StickerReveal } from '../components/StickerReveal';
import { rollStickers, Sticker } from '../data/stickers';
import { RootStackParamList } from '../types/navigation';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Chest'>;
};

export function ChestScreen({ navigation }: Props) {
  const { availableChest, collectChest, addStickers, stickers, points } = usePoints();
  // Snapshot on mount so the chest definition doesn't change mid-session when
  // collectChest updates points and availableChest shifts to the next rarity.
  const [chest] = useState(availableChest);

  const [phase,     setPhase]     = useState<ChestPhase>('poke');
  const [pokeCount, setPokeCount] = useState(0);
  const [rolledStickers, setRolledStickers] = useState<Sticker[]>([]);
  const collected = useRef(false);

  if (!chest) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.empty}>
          <Text style={styles.emptyText}>No chest available yet.</Text>
          <Text style={styles.emptySubtext}>Keep tracing letters to earn points!</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const handlePoke = useCallback(() => {
    if (phase !== 'poke') return;

    const next = pokeCount + 1;

    if (next < chest.pokesRequired) {
      if (next === 1) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      else if (next === 2) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 80);
      setTimeout(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 160);
    }

    playChestPoke(chest.rarity);
    setPokeCount(next);

    if (next >= chest.pokesRequired) {
      // Roll stickers now so they're ready when reward phase shows
      const newStickers = rollStickers(chest.rarity, stickers);
      setRolledStickers(newStickers);

      setPhase('opening');
      playChestOpen(chest.rarity);

      let i = 0;
      const interval = setInterval(() => {
        Haptics.notificationAsync(chest.haptic.openType);
        i++;
        if (i >= chest.haptic.openBursts) clearInterval(interval);
      }, 140);

      setTimeout(() => {
        setPhase('reward');
        playChestCelebration();
      }, 1200);
    }
  }, [phase, pokeCount, chest, stickers]);

  const handleCollect = useCallback(() => {
    if (collected.current) return;
    collected.current = true;
    collectChest(chest);
    addStickers(rolledStickers);
    navigation.goBack();
  }, [chest, collectChest, addStickers, rolledStickers, navigation]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBackBtn}>
          <Text style={styles.headerBackText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.pointsDisplay}>{points} pts</Text>
      </View>

      <View style={styles.prompt}>
        {phase === 'poke' && (
          <Text style={styles.promptText}>
            Poke the chest {chest.pokesRequired - pokeCount} {chest.pokesRequired - pokeCount === 1 ? 'time' : 'times'}!
          </Text>
        )}
        {phase === 'opening' && <Text style={styles.promptText}>Opening!</Text>}
        {phase === 'reward' && rolledStickers.length === 0 && (
          <Text style={styles.promptText}>You got a reward!</Text>
        )}
      </View>

      <View style={styles.chestArea}>
        <ChestView
          chest={chest}
          phase={phase}
          pokeCount={pokeCount}
          onPoke={handlePoke}
        />
      </View>

      {phase === 'reward' && (
        <>
          <StickerReveal stickers={rolledStickers} />
          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.collectBtn, { backgroundColor: chest.colors.accent }]}
              onPress={handleCollect}
            >
              <Text style={[styles.collectText, { color: chest.colors.label }]}>Collect!</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#1A1A2E',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  headerBackBtn: {
    padding: 8,
  },
  headerBackText: {
    fontSize: 18,
    color: '#AAA',
  },
  pointsDisplay: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  prompt: {
    alignItems: 'center',
    marginBottom: 8,
  },
  promptText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#EEE',
    textAlign: 'center',
  },
  chestArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    padding: 20,
    alignItems: 'center',
  },
  collectBtn: {
    paddingHorizontal: 60,
    paddingVertical: 18,
    borderRadius: 32,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  collectText: {
    fontSize: 26,
    fontWeight: 'bold',
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    gap: 12,
  },
  emptyText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#EEE',
  },
  emptySubtext: {
    fontSize: 16,
    color: '#AAA',
    textAlign: 'center',
  },
  backBtn: {
    marginTop: 20,
    paddingHorizontal: 32,
    paddingVertical: 14,
    backgroundColor: '#333',
    borderRadius: 20,
  },
  backBtnText: {
    fontSize: 18,
    color: '#EEE',
  },
});
