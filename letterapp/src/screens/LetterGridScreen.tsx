import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, SafeAreaView, Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { LETTERS } from '../data/letters';
import { LANGUAGES, Language } from '../data/languages';
import { LETTER_ART_ASSETS } from '../data/letterArtAssets';
import { usePoints } from '../context/PointsContext';
import { RootStackParamList } from '../types/navigation';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'LetterGrid'>;
  route: RouteProp<RootStackParamList, 'LetterGrid'>;
};

const LANG_ORDER: Language[] = ['en', 'es', 'fr'];

const FALLBACK_COLORS = [
  '#FF6B6B','#4ECDC4','#45B7D1','#96CEB4','#F7DC6F','#DDA0DD',
  '#98D8C8','#FFB347','#87CEEB','#F4A460','#20B2AA','#FF69B4',
];

function letterColor(letter: string, idx: number): string {
  return LETTERS[letter]?.color ?? FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
}

export function LetterGridScreen({ navigation, route }: Props) {
  const [activeLang, setActiveLang] = useState<Language>(route.params.language);
  const { points } = usePoints();
  const lang = LANGUAGES[activeLang];

  return (
    <LinearGradient colors={['#0C0A1E', '#0F0F1A', '#0A1628']} style={styles.fill}>
      <SafeAreaView style={styles.safe}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Alphabets</Text>
          <View style={styles.ptsBadge}>
            <Text style={styles.ptsText}>{points} pts</Text>
          </View>
        </View>

        {/* Language tab bar */}
        <View style={styles.tabBar}>
          {LANG_ORDER.map(code => {
            const l = LANGUAGES[code];
            const active = code === activeLang;
            return (
              <TouchableOpacity
                key={code}
                style={[styles.tab, active && styles.tabActive]}
                onPress={() => setActiveLang(code)}
                activeOpacity={0.75}
              >
                <Text style={styles.tabFlag}>{l.flag}</Text>
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                  {l.nativeName}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.countLine}>{lang.letterOrder.length} letters</Text>

        {/* Grid */}
        <ScrollView contentContainerStyle={styles.grid}>
          {lang.letterOrder.map((letter, idx) => {
            const color  = letterColor(letter, idx);
            const artSrc = LETTER_ART_ASSETS[letter];
            return (
              <TouchableOpacity
                key={letter}
                style={[styles.cell, { backgroundColor: color }]}
                onPress={() => navigation.navigate('Trace', { letter, language: activeLang })}
                activeOpacity={0.75}
              >
                {artSrc ? (
                  <>
                    <Image source={artSrc} style={styles.animalImage} resizeMode="contain" />
                    <View style={[styles.letterBadge, { backgroundColor: color }]}>
                      <Text style={styles.badgeLetter}>{letter}</Text>
                    </View>
                  </>
                ) : (
                  <Text style={styles.cellLetter}>{letter}</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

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
    paddingTop: 12,
    paddingBottom: 8,
  },
  backBtn: { padding: 8 },
  backText: {
    fontSize: 18,
    color: '#5050A0',
  },
  title: {
    fontSize: 24,
    fontFamily: 'FredokaOne',
    color: '#F0F0FF',
  },
  ptsBadge: {
    backgroundColor: '#1E1E3A',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FFD70066',
  },
  ptsText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFD700',
  },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 4,
    backgroundColor: '#12122A',
    borderRadius: 16,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  tabActive: {
    backgroundColor: '#2A2A5A',
  },
  tabFlag: { fontSize: 18 },
  tabLabel: {
    fontSize: 13,
    fontFamily: 'FredokaOne',
    color: '#505090',
  },
  tabLabelActive: {
    color: '#C0C0FF',
  },
  countLine: {
    fontSize: 12,
    color: '#3A3A70',
    textAlign: 'center',
    marginBottom: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    paddingBottom: 24,
    paddingHorizontal: 8,
  },
  cell: {
    width: 90,
    height: 100,
    margin: 7,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  animalImage: {
    width: 72,
    height: 72,
  },
  letterBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingVertical: 2,
    opacity: 0.9,
  },
  badgeLetter: {
    fontSize: 18,
    fontFamily: 'FredokaOne',
    color: 'white',
  },
  cellLetter: {
    fontSize: 38,
    fontFamily: 'FredokaOne',
    color: 'white',
  },
});
