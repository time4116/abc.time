import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { ChestDefinition } from '../data/chests';
import { CHEST_ASSETS } from '../data/chestAssets';
import { playChestReveal, playChestPoke } from '../utils/sounds';

interface Props {
  chest: ChestDefinition;
  onDone: () => void;
}

export function ChestAnnouncement({ chest, onDone }: Props) {
  const scale  = useRef(new Animated.Value(0.4)).current;
  const pulse  = useRef(new Animated.Value(0.5)).current;
  const exitOp = useRef(new Animated.Value(1)).current;
  const loop   = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    // Treasure chest reveal sound, then two quick poke sounds as anticipation knocks
    playChestReveal();
    const t1 = setTimeout(() => playChestPoke(chest.rarity), 700);
    const t2 = setTimeout(() => playChestPoke(chest.rarity), 1080);

    Animated.spring(scale, { toValue: 1, friction: 4.5, tension: 90, useNativeDriver: true }).start();

    loop.current = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1,   duration: 550, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.4, duration: 550, useNativeDriver: true }),
      ])
    );
    loop.current.start();

    const exitTimer = setTimeout(() => {
      loop.current?.stop();
      Animated.timing(exitOp, { toValue: 0, duration: 350, useNativeDriver: true }).start(() => onDone());
    }, 3000);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(exitTimer);
      loop.current?.stop();
    };
  }, []);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.overlay, { opacity: exitOp }]}>
      <View style={[StyleSheet.absoluteFill, styles.bg]} />

      <Animated.View style={[styles.glow, { backgroundColor: chest.colors.glow, opacity: pulse, transform: [{ scale }] }]} />

      <Animated.View style={[styles.content, { transform: [{ scale }] }]}>
        <Image source={CHEST_ASSETS[chest.rarity]?.closed} style={styles.chestImage} resizeMode="contain" />
        <Animated.Text style={[styles.rarityText, { color: chest.colors.accent, opacity: pulse }]}>
          {chest.label} Chest!
        </Animated.Text>
        <Text style={styles.hintText}>Get ready to open it!</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay:   { zIndex: 20, elevation: 20, alignItems: 'center', justifyContent: 'center' },
  bg:        { backgroundColor: 'rgba(0,0,0,0.88)' },
  glow: {
    position: 'absolute',
    width: 280, height: 280, borderRadius: 140,
  },
  content:   { alignItems: 'center' },
  chestImage:{ width: 200, height: 200 },
  rarityText:{ fontSize: 36, fontFamily: 'FredokaOne', marginTop: 16 },
  hintText:  { fontSize: 18, fontFamily: 'FredokaOne', color: '#AAAACC', marginTop: 8 },
});
