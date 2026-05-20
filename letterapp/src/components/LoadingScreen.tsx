import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const BAR_WIDTH = Dimensions.get('window').width * 0.72;

interface Props {
  progress: number; // 0–1
  status: string;
}

export function LoadingScreen({ progress, status }: Props) {
  return (
    <LinearGradient colors={['#0C0A1E', '#0F0F1A', '#0A1628']} style={styles.container}>
      <Text style={styles.title}>ABC Time!</Text>
      <Text style={styles.status}>{status}</Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: BAR_WIDTH * Math.min(progress, 1) }]} />
      </View>
      <Text style={styles.pct}>{Math.min(Math.round(progress * 100), 100)}%</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  title:     { fontFamily: 'FredokaOne', fontSize: 42, color: '#F0F0FF', marginBottom: 32 },
  status:    { fontFamily: 'FredokaOne', fontSize: 18, color: '#8080C0', marginBottom: 20, textAlign: 'center' },
  track:     { width: BAR_WIDTH, height: 14, backgroundColor: '#16163A', borderRadius: 7, overflow: 'hidden', marginBottom: 10, borderWidth: 1, borderColor: '#2A2A5A' },
  fill:      { height: '100%', backgroundColor: '#FFD700', borderRadius: 7 },
  pct:       { fontFamily: 'FredokaOne', fontSize: 14, color: '#5050A0' },
});
