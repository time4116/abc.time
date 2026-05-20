import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { AnimalData } from '../data/animals';
import { Language } from '../data/languages';
import { playAnimalName } from '../utils/sounds';
import { LETTER_ART_ASSETS } from '../data/letterArtAssets';

interface Props {
  animal: AnimalData;
  letter: string;
  language: Language;
  letterColor: string;
  onDone: () => void;
}

export function AnimalReveal({ animal, letter, language, letterColor, onDone }: Props) {
  const bg     = useRef(new Animated.Value(0)).current;
  const scale  = useRef(new Animated.Value(0)).current;
  const nameY  = useRef(new Animated.Value(30)).current;
  const nameOp = useRef(new Animated.Value(0)).current;
  const exitOp = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // bg drives backgroundColor — cannot use native driver
    Animated.timing(bg, { toValue: 1, duration: 220, useNativeDriver: false }).start();

    // scale, name slide — native driver fine (transform + opacity)
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 4.5, tension: 100, useNativeDriver: true }),
      Animated.sequence([
        Animated.delay(180),
        Animated.parallel([
          Animated.timing(nameOp, { toValue: 1, duration: 280, useNativeDriver: true }),
          Animated.timing(nameY,  { toValue: 0, duration: 280, useNativeDriver: true }),
        ]),
      ]),
    ]).start();

    // Say the animal name after it's fully visible
    const speakTimer = setTimeout(() => playAnimalName(language, letter), 500);

    // Hold then exit
    const exitTimer = setTimeout(() => {
      Animated.timing(exitOp, { toValue: 0, duration: 380, useNativeDriver: true }).start(() => {
        onDone();
      });
    }, 2600);

    return () => {
      clearTimeout(speakTimer);
      clearTimeout(exitTimer);
    };
  }, []);

  const bgColor = bg.interpolate({
    inputRange:  [0, 1],
    outputRange: ['rgba(0,0,0,0)', 'rgba(0,0,0,0.72)'],
  });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.overlay, { opacity: exitOp }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: bgColor as any }]} />

      <Animated.View style={[styles.content, { transform: [{ scale }] }]}>
        {LETTER_ART_ASSETS[letter] ? (
          <Image source={LETTER_ART_ASSETS[letter]} style={styles.animalImage} resizeMode="contain" />
        ) : (
          <Text style={styles.emoji}>{animal.emoji}</Text>
        )}
      </Animated.View>

      <Animated.View style={[styles.nameWrap, { opacity: nameOp, transform: [{ translateY: nameY }] }]}>
        <Text style={[styles.name, { color: letterColor }]}>{animal.name}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 160,
    lineHeight: 190,
    textAlign: 'center',
  },
  animalImage: {
    width: 240,
    height: 240,
  },
  nameWrap: {
    position: 'absolute',
    bottom: '18%',
    alignItems: 'center',
  },
  name: {
    fontSize: 42,
    fontFamily: 'FredokaOne',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
});
