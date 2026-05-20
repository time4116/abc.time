import React, { useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  SafeAreaView, Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { usePoints } from '../context/PointsContext';
import { useProfile } from '../context/ProfileContext';
import { useMetrics } from '../context/MetricsContext';
import { RootStackParamList } from '../types/navigation';
import { Language, LANGUAGES } from '../data/languages';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Home'>;
};

const LANG_ORDER: Language[] = ['en', 'es', 'fr'];

export function HomeScreen({ navigation }: Props) {
  const { points, availableChest, stickers } = usePoints();
  const { activeProfile }                    = useProfile();
  const { streak, checkAndFlushStreak }      = useMetrics();

  const pulseAnim   = useRef(new Animated.Value(1)).current;
  const pulseLoop   = useRef<Animated.CompositeAnimation | null>(null);
  const heroScale   = useRef(new Animated.Value(0.85)).current;
  const heroOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(heroScale,   { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }),
      Animated.timing(heroOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    if (availableChest) {
      pulseLoop.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.06, duration: 700, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1.00, duration: 700, useNativeDriver: true }),
        ])
      );
      pulseLoop.current.start();
    } else {
      pulseLoop.current?.stop();
      pulseAnim.setValue(1);
    }
    return () => pulseLoop.current?.stop();
  }, [availableChest]);

  // Flush session and update streak when returning to home
  useFocusEffect(
    React.useCallback(() => {
      checkAndFlushStreak();
    }, [checkAndFlushStreak])
  );

  const streakDays = streak.currentStreak;
  const lastActive = streak.lastActiveDate;
  const today = new Date().toISOString().split('T')[0];
  const activeToday = lastActive === today;

  return (
    <LinearGradient colors={['#0C0A1E', '#0F0F1A', '#0A1628']} style={styles.fill}>
      <SafeAreaView style={styles.safe}>

        {/* Header */}
        <View style={styles.header}>
          {/* Profile avatar — opens switcher */}
          <TouchableOpacity
            style={styles.avatarBtn}
            onPress={() => navigation.navigate('ProfileSwitcher')}
            activeOpacity={0.75}
          >
            <Text style={styles.avatarEmoji}>{activeProfile?.avatar ?? '🦊'}</Text>
          </TouchableOpacity>

          <Text style={styles.appName}>ABC Time!</Text>

          <View style={styles.ptsBadge}>
            <Text style={styles.ptsText}>{points} pts</Text>
          </View>
        </View>

        {/* Streak + profile name row */}
        <View style={styles.subHeader}>
          {activeProfile && (
            <Text style={styles.profileName}>{activeProfile.name}</Text>
          )}
          <View style={[styles.streakBadge, activeToday && styles.streakBadgeActive]}>
            <Text style={styles.streakFlame}>{activeToday ? '🔥' : '🌑'}</Text>
            <Text style={[styles.streakCount, activeToday && styles.streakCountActive]}>
              {streakDays > 0 ? `${streakDays} day${streakDays !== 1 ? 's' : ''}` : 'Start streak!'}
            </Text>
          </View>
        </View>

        <View style={styles.content}>

          <Animated.View style={{ opacity: heroOpacity, transform: [{ scale: heroScale }] }}>
            {/* Alphabet cards */}
            <Text style={styles.sectionLabel}>ALPHABETS</Text>
            <View style={styles.langRow}>
              {LANG_ORDER.map(code => {
                const lang = LANGUAGES[code];
                return (
                  <TouchableOpacity
                    key={code}
                    style={styles.langCard}
                    onPress={() => navigation.navigate('LetterGrid', { language: code })}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.langFlag}>{lang.flag}</Text>
                    <Text style={styles.langName}>{lang.nativeName}</Text>
                    <Text style={styles.langCount}>{lang.letterOrder.length} letters</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Times tables */}
            <Text style={[styles.sectionLabel, { marginTop: 24 }]}>TIMES TABLES</Text>
            <TouchableOpacity
              style={styles.mathCard}
              onPress={() => navigation.navigate('MultiplicationSetup')}
              activeOpacity={0.75}
            >
              <Text style={styles.mathIcon}>✖️</Text>
              <View style={styles.mathText}>
                <Text style={styles.mathTitle}>Multiplication</Text>
                <Text style={styles.mathSub}>Practice tables 1 – 12</Text>
              </View>
              <Text style={styles.mathChevron}>›</Text>
            </TouchableOpacity>

            {/* Counting game */}
            <TouchableOpacity
              style={[styles.mathCard, styles.countingCard]}
              onPress={() => navigation.navigate('Counting')}
              activeOpacity={0.75}
            >
              <Text style={styles.mathIcon}>🥦</Text>
              <View style={styles.mathText}>
                <Text style={styles.mathTitle}>Count It!</Text>
                <Text style={styles.mathSub}>Count fruits & veggies</Text>
              </View>
              <Text style={styles.mathChevron}>›</Text>
            </TouchableOpacity>

            {/* Recognition mode */}
            <Text style={[styles.sectionLabel, { marginTop: 24 }]}>RECOGNITION GAME</Text>
            <View style={styles.langRow}>
              {LANG_ORDER.map(code => {
                const lang = LANGUAGES[code];
                return (
                  <TouchableOpacity
                    key={code}
                    style={[styles.langCard, styles.recogCard]}
                    onPress={() => navigation.navigate('Recognition', { language: code })}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.langFlag}>{lang.flag}</Text>
                    <Text style={styles.recogLabel}>Quiz</Text>
                    <Text style={styles.langCount}>{lang.nativeName}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </Animated.View>

          {/* Sticker gallery */}
          {stickers.length > 0 && (
            <View>
              <Text style={styles.sectionLabel}>
                MY STICKERS <Text style={styles.stickerCount}>({stickers.length})</Text>
              </Text>
              <View style={styles.stickerRow}>
                {stickers.slice(-10).reverse().map((s, i) => (
                  <Text key={`${s.id}_${i}`} style={styles.stickerEmoji}>{s.emoji}</Text>
                ))}
                {stickers.length > 10 && (
                  <View style={styles.stickerMore}>
                    <Text style={styles.stickerMoreText}>+{stickers.length - 10}</Text>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* Chest banner */}
          {availableChest && (
            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
              <TouchableOpacity
                style={[styles.chestBanner, {
                  backgroundColor: availableChest.colors.base + 'CC',
                  borderColor: availableChest.colors.accent,
                }]}
                onPress={() => navigation.navigate('Chest')}
                activeOpacity={0.85}
              >
                <Text style={styles.chestIcon}>📦</Text>
                <View>
                  <Text style={[styles.chestTitle, { color: availableChest.colors.accent }]}>
                    {availableChest.label} Chest Ready!
                  </Text>
                  <Text style={[styles.chestSub, { color: availableChest.colors.accent }]}>
                    Tap to open
                  </Text>
                </View>
              </TouchableOpacity>
            </Animated.View>
          )}

        </View>

        {/* Parent dashboard — subtle footer link, out of the kid's flow */}
        <TouchableOpacity
          style={styles.parentLink}
          onPress={() => navigation.navigate('ParentDashboard')}
          activeOpacity={0.7}
        >
          <Text style={styles.parentLinkText}>🔒 For Parents</Text>
        </TouchableOpacity>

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
  avatarBtn: {
    width: 44, height: 44,
    borderRadius: 14,
    backgroundColor: '#1A1A3A',
    borderWidth: 1.5,
    borderColor: '#2A2A5A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarEmoji: { fontSize: 26 },
  appName: {
    fontSize: 38,
    fontFamily: 'FredokaOne',
    color: '#F0F0FF',
  },
  ptsBadge: {
    backgroundColor: '#1E1E3A',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FFD70066',
  },
  ptsText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  subHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 10,
    paddingTop: 2,
  },
  profileName: {
    fontSize: 16,
    fontFamily: 'FredokaOne',
    color: '#6060A0',
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#1A1A3A',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2A2A5A',
  },
  streakBadgeActive: { borderColor: '#FF6600', backgroundColor: '#2A1800' },
  streakFlame: { fontSize: 16 },
  streakCount: { fontSize: 13, fontWeight: 'bold', color: '#404080' },
  streakCountActive: { color: '#FF8C00' },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    gap: 20,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#5050A0',
    letterSpacing: 2,
    marginBottom: 10,
  },
  langRow: {
    flexDirection: 'row',
    gap: 10,
  },
  langCard: {
    flex: 1,
    backgroundColor: '#16163A',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#2A2A5A',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 6,
    gap: 5,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 3 },
  },
  recogCard: {
    borderColor: '#3A2A6A',
    backgroundColor: '#14123A',
  },
  recogLabel: {
    fontSize: 16,
    fontFamily: 'FredokaOne',
    color: '#A080FF',
  },
  langFlag: { fontSize: 32 },
  langName:  { fontSize: 14, fontFamily: 'FredokaOne', color: '#D0D0FF' },
  langCount: { fontSize: 11, color: '#5050A0' },
  chestBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 18,
    borderWidth: 2,
    gap: 14,
  },
  chestIcon:  { fontSize: 30 },
  chestTitle: { fontSize: 17, fontWeight: 'bold' },
  chestSub:   { fontSize: 12, opacity: 0.75 },
  mathCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16163A',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#2A2A5A',
    paddingVertical: 16,
    paddingHorizontal: 18,
    gap: 14,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 7,
    shadowOffset: { width: 0, height: 3 },
  },
  mathIcon:    { fontSize: 32 },
  mathText:    { flex: 1 },
  mathTitle:   { fontSize: 17, fontFamily: 'FredokaOne', color: '#D0D0FF' },
  mathSub:     { fontSize: 12, color: '#5050A0', marginTop: 2 },
  mathChevron:  { fontSize: 28, color: '#3A3A70', fontWeight: '300' },
  countingCard: { borderColor: '#2A4A2A', backgroundColor: '#12201A' },
  stickerCount: { color: '#8080C0', fontWeight: 'normal' },
  stickerRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stickerEmoji: { fontSize: 28 },
  stickerMore: {
    width: 38, height: 38,
    borderRadius: 10,
    backgroundColor: '#16163A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stickerMoreText: { fontSize: 11, color: '#8080C0', fontWeight: 'bold' },
  parentLink: {
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  parentLinkText: {
    fontSize: 13,
    color: '#3A3A6A',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});
