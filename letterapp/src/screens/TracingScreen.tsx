import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Animated, ImageBackground,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { LETTERS } from '../data/letters';
import { POINTS_PER_LETTER } from '../data/chests';
import { getPhonics, LANGUAGES } from '../data/languages';
import { ANIMALS } from '../data/animals';
import { LETTER_SCENE } from '../data/backgrounds';
import { BACKGROUND_ASSETS } from '../data/backgroundAssets';
import { LetterTrace } from '../components/LetterTrace';
import { RewardBurst } from '../components/RewardBurst';
import { AnimalReveal } from '../components/AnimalReveal';
import { BrushPicker } from '../components/BrushPicker';
import { usePoints } from '../context/PointsContext';
import { useProfile } from '../context/ProfileContext';
import { useMetrics } from '../context/MetricsContext';
import { RootStackParamList } from '../types/navigation';
import { playLetterDone, playLetterPhonics } from '../utils/sounds';
import { BrushStyle } from '../data/brushes';
import { loadBrush, saveBrush } from '../utils/storage';
import { useSwipe } from '../utils/useSwipe';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Trace'>;
  route: RouteProp<RootStackParamList, 'Trace'>;
};

export function TracingScreen({ navigation, route }: Props) {
  const { letter, language } = route.params;
  const letterData  = LETTERS[letter];
  const langConfig  = LANGUAGES[language];
  const letterOrder = langConfig.letterOrder;
  const animal      = ANIMALS[language]?.[letter];
  const { addPoints, availableChest, points } = usePoints();
  const { activeProfile }                     = useProfile();
  const { recordTraceDone }                   = useMetrics();
  const profileId = activeProfile?.id ?? '';

  const [completed,  setCompleted]  = useState(false);
  const [showReward, setShowReward] = useState(false);
  const [showAnimal, setShowAnimal] = useState(false);
  const [brush,      setBrush]      = useState<BrushStyle>('classic');
  const completedRef   = useRef(false);
  const traceStartRef  = useRef(Date.now());

  useEffect(() => {
    if (profileId) loadBrush(profileId).then(setBrush);
  }, [profileId]);

  const handleBrushSelect = (b: BrushStyle) => {
    setBrush(b);
    if (profileId) saveBrush(profileId, b);
  };

  const availableChestRef = useRef(availableChest);
  availableChestRef.current = availableChest;

  const ptsFadeY   = useRef(new Animated.Value(0)).current;
  const ptsOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    completedRef.current = false;
    traceStartRef.current = Date.now();
    setCompleted(false);
    setShowReward(false);
    setShowAnimal(false);

    const timer = setTimeout(() => playLetterPhonics(language, letter), 350);
    return () => clearTimeout(timer);
  }, [letter, language]);

  const handleComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setCompleted(true);
    setShowReward(true);
    playLetterDone();
    addPoints(POINTS_PER_LETTER);
    recordTraceDone(language, letter, Date.now() - traceStartRef.current);

    ptsFadeY.setValue(0);
    ptsOpacity.setValue(1);
    Animated.parallel([
      Animated.timing(ptsFadeY,    { toValue: -60, duration: 1000, useNativeDriver: true }),
      Animated.sequence([
        Animated.delay(500),
        Animated.timing(ptsOpacity, { toValue: 0, duration: 500, useNativeDriver: true }),
      ]),
    ]).start();

    if (availableChestRef.current) {
      setTimeout(() => navigation.navigate('Chest'), 800);
    } else if (animal) {
      setTimeout(() => setShowAnimal(true), 400);
    }
  }, [addPoints, animal, language, letter, navigation, recordTraceDone]);

  const handleAnimalDone = useCallback(() => {
    setShowAnimal(false);
    if (availableChestRef.current) setTimeout(() => navigation.navigate('Chest'), 200);
  }, [navigation]);

  const goToLetter = useCallback((target: string) => {
    navigation.replace('Trace', { letter: target, language });
  }, [navigation, language]);

  const idx        = letterOrder.indexOf(letter);
  const len        = letterOrder.length;
  const prevLetter = letterOrder[(idx - 1 + len) % len];
  const nextLetter = letterOrder[(idx + 1) % len];
  const bgSource   = BACKGROUND_ASSETS[LETTER_SCENE[letter] ?? 'forest'];

  const swipeHandlers = useSwipe({
    onSwipeLeft:  () => goToLetter(nextLetter),
    onSwipeRight: () => goToLetter(prevLetter),
    enabled: completed,
  });

  return (
    <View style={styles.fill} {...swipeHandlers}>
      {bgSource ? (
        <ImageBackground source={bgSource} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <LinearGradient colors={['#0C0A1E', '#0F0F1A', '#0A1628']} style={StyleSheet.absoluteFill} />
      )}
      <View style={[StyleSheet.absoluteFill, styles.bgOverlay]} />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          <View style={styles.headerRight}>
            <Text style={styles.ptsLabel}>{points} pts</Text>
            <Text style={[styles.phonicsHint, { color: letterData.color }]}>
              "{getPhonics(language, letter)}"
            </Text>
          </View>
        </View>

        <View style={styles.canvas}>
          <LetterTrace
            key={letter}
            letterData={letterData}
            brushStyle={brush}
            onComplete={handleComplete}
          />
          {showReward && (
            <RewardBurst color={letterData.color} letter={letter} visible={showReward} />
          )}
          {showAnimal && animal && (
            <AnimalReveal
              animal={animal}
              letter={letter}
              language={language}
              letterColor={letterData.color}
              onDone={handleAnimalDone}
            />
          )}
          <Animated.View
            pointerEvents="none"
            style={[styles.ptsFloat, { opacity: ptsOpacity, transform: [{ translateY: ptsFadeY }] }]}
          >
            <Text style={styles.ptsFloatText}>+{POINTS_PER_LETTER} pts</Text>
          </Animated.View>
        </View>

        <BrushPicker
          selected={brush}
          accentColor={letterData.color}
          onSelect={handleBrushSelect}
        />

        <View style={styles.footer}>
          <TouchableOpacity style={styles.navBtn} onPress={() => goToLetter(prevLetter)}>
            <Text style={styles.navBtnText}>{prevLetter}</Text>
          </TouchableOpacity>

          {completed && (
            <View style={styles.centerButtons}>
              <TouchableOpacity
                style={[styles.nextBtn, { backgroundColor: letterData.color }]}
                onPress={() => goToLetter(nextLetter)}
              >
                <Text style={styles.nextBtnText}>Next: {nextLetter}</Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity style={styles.navBtn} onPress={() => goToLetter(nextLetter)}>
            <Text style={styles.navBtnText}>{nextLetter}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

    </View>
  );
}

const styles = StyleSheet.create({
  fill:      { flex: 1 },
  bgOverlay: { backgroundColor: 'rgba(0,0,0,0.42)' },
  safeArea:  { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
  },
  headerRight: { alignItems: 'flex-end', gap: 2 },
  backBtn:    { padding: 8 },
  backText:   { fontSize: 18, color: '#5050A0' },
  ptsLabel:   { fontSize: 14, color: '#FFD700', fontWeight: '600' },
  phonicsHint: { fontSize: 24, fontFamily: 'FredokaOne', fontStyle: 'italic' },
  canvas: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  ptsFloat: { position: 'absolute', bottom: 30 },
  ptsFloatText: { fontSize: 28, fontFamily: 'FredokaOne', color: '#50EE70' },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 24,
    paddingBottom: 28,
    paddingTop: 12,
  },
  navBtn: {
    width: 52, height: 52, borderRadius: 14,
    backgroundColor: '#1E1E32',
    justifyContent: 'center', alignItems: 'center',
  },
  navBtnText:    { fontSize: 24, fontFamily: 'FredokaOne', color: '#8080C0' },
  centerButtons: { flex: 1, marginHorizontal: 12, gap: 10 },
  nextBtn: {
    paddingVertical: 16, borderRadius: 30, alignItems: 'center',
    elevation: 6, shadowColor: '#000', shadowOpacity: 0.4,
    shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
  },
  nextBtnText: { fontSize: 22, fontWeight: 'bold', color: 'white' },
});
