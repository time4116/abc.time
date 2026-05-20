import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Sticker } from '../data/stickers';
import { ChestRarity } from '../data/chests';

const RARITY_COLORS: Record<ChestRarity, string> = {
  common:    '#A0A0C0',
  rare:      '#6CA0E8',
  epic:      '#C46CF0',
  legendary: '#FFD700',
};

interface Props {
  stickers: Sticker[];
}

export function StickerReveal({ stickers }: Props) {
  const anims = useRef(
    stickers.map(() => ({
      scale:   new Animated.Value(0),
      opacity: new Animated.Value(0),
      translateY: new Animated.Value(30),
    }))
  ).current;

  useEffect(() => {
    const animations = stickers.map((_, i) =>
      Animated.sequence([
        Animated.delay(i * 220),
        Animated.parallel([
          Animated.spring(anims[i].scale, {
            toValue: 1, friction: 4, tension: 140, useNativeDriver: true,
          }),
          Animated.timing(anims[i].opacity, {
            toValue: 1, duration: 180, useNativeDriver: true,
          }),
          Animated.spring(anims[i].translateY, {
            toValue: 0, friction: 6, tension: 100, useNativeDriver: true,
          }),
        ]),
      ])
    );
    Animated.parallel(animations).start();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>You got stickers!</Text>
      <View style={styles.grid}>
        {stickers.map((sticker, i) => (
          <Animated.View
            key={sticker.id}
            style={[
              styles.card,
              {
                opacity: anims[i].opacity,
                transform: [
                  { scale: anims[i].scale },
                  { translateY: anims[i].translateY },
                ],
              },
            ]}
          >
            <Text style={styles.emoji}>{sticker.emoji}</Text>
            <Text style={styles.name}>{sticker.name}</Text>
            <Text style={[styles.rarity, { color: RARITY_COLORS[sticker.rarity] }]}>
              {sticker.rarity}
            </Text>
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#F0F0FF',
    marginBottom: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
  },
  card: {
    backgroundColor: '#16163A',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#2A2A5A',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    minWidth: 80,
    gap: 4,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  emoji: {
    fontSize: 36,
  },
  name: {
    fontSize: 12,
    fontWeight: '600',
    color: '#D0D0FF',
    textAlign: 'center',
  },
  rarity: {
    fontSize: 10,
    textTransform: 'capitalize',
    fontWeight: '600',
  },
});
