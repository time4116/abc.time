import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMath } from '../context/MathContext';
import { RootStackParamList } from '../types/navigation';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'MultiplicationSetup'>;
};

export function MultiplicationSetupScreen({ navigation }: Props) {
  const { enabledTables, toggleTable, selectAllTables, clearAllTables, factProgress } = useMath();
  const canStart = enabledTables.length > 0;

  const accuracyFor = (n: number): number | null => {
    let attempts = 0, correct = 0;
    for (let b = 1; b <= 12; b++) {
      const f = factProgress[`${n}x${b}`];
      if (f && f.attempts > 0) { attempts += f.attempts; correct += f.correct; }
    }
    return attempts > 0 ? Math.round((correct / attempts) * 100) : null;
  };

  return (
    <LinearGradient colors={['#0C0A1E', '#0F0F1A', '#0A1628']} style={styles.fill}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Times Tables</Text>
          <View style={{ width: 60 }} />
        </View>

        <Text style={styles.subtitle}>Which tables do you want to practice?</Text>

        <View style={styles.quickRow}>
          <TouchableOpacity style={styles.quickBtn} onPress={selectAllTables} activeOpacity={0.75}>
            <Text style={styles.quickText}>Select All</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickBtn} onPress={clearAllTables} activeOpacity={0.75}>
            <Text style={styles.quickText}>Clear All</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
          {[1,2,3,4,5,6,7,8,9,10,11,12].map(n => {
            const on  = enabledTables.includes(n);
            const acc = accuracyFor(n);
            return (
              <TouchableOpacity
                key={n}
                style={[styles.tableBtn, on && styles.tableBtnOn]}
                onPress={() => toggleTable(n)}
                activeOpacity={0.75}
              >
                <Text style={[styles.tableNum, on && styles.tableNumOn]}>{n}×</Text>
                {acc !== null && (
                  <Text style={[styles.tableAcc, on && styles.tableAccOn]}>{acc}%</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.startBtn, !canStart && styles.startBtnDisabled]}
            onPress={() => canStart && navigation.navigate('Multiplication')}
            activeOpacity={0.85}
          >
            <Text style={styles.startText}>
              {canStart
                ? `Start Practice  (${enabledTables.length} table${enabledTables.length !== 1 ? 's' : ''})`
                : 'Select at least one table'}
            </Text>
          </TouchableOpacity>
        </View>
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
    paddingBottom: 6,
  },
  backBtn:  { padding: 8, width: 60 },
  backText: { fontSize: 17, color: '#5050A0' },
  title:    { fontSize: 26, fontFamily: 'FredokaOne', color: '#F0F0FF' },
  subtitle: {
    textAlign: 'center', fontSize: 14, color: '#5050A0',
    marginBottom: 12, marginHorizontal: 24,
  },
  quickRow: {
    flexDirection: 'row', gap: 10,
    paddingHorizontal: 24, marginBottom: 16,
  },
  quickBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 14,
    backgroundColor: '#1A1A3A',
    borderWidth: 1, borderColor: '#2A2A5A',
    alignItems: 'center',
  },
  quickText: { fontSize: 13, fontWeight: '700', color: '#6060B0' },
  grid: {
    flexDirection: 'row', flexWrap: 'wrap',
    justifyContent: 'center', gap: 12,
    paddingHorizontal: 20, paddingBottom: 20,
  },
  tableBtn: {
    width: 80, height: 80, borderRadius: 20,
    backgroundColor: '#14123A',
    borderWidth: 2, borderColor: '#2A2A5A',
    justifyContent: 'center', alignItems: 'center',
    elevation: 3,
    shadowColor: '#000', shadowOpacity: 0.3,
    shadowRadius: 5, shadowOffset: { width: 0, height: 2 },
  },
  tableBtnOn: {
    backgroundColor: '#2A2A6A',
    borderColor: '#6060FF',
    elevation: 6,
    shadowColor: '#5050FF',
    shadowOpacity: 0.5,
  },
  tableNum:    { fontSize: 28, fontFamily: 'FredokaOne', color: '#404080' },
  tableNumOn:  { color: '#C0C0FF' },
  tableAcc:    { fontSize: 11, color: '#303060', fontWeight: '700' },
  tableAccOn:  { color: '#8080D0' },
  footer: { paddingHorizontal: 24, paddingBottom: 28, paddingTop: 8 },
  startBtn: {
    backgroundColor: '#4040FF',
    borderRadius: 22,
    paddingVertical: 18,
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#4040FF', shadowOpacity: 0.5,
    shadowRadius: 10, shadowOffset: { width: 0, height: 4 },
  },
  startBtnDisabled: { backgroundColor: '#1A1A3A', elevation: 0, shadowOpacity: 0 },
  startText: { fontSize: 18, fontFamily: 'FredokaOne', color: 'white' },
});
