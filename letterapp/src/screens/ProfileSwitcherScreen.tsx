import React from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useProfile } from '../context/ProfileContext';
import { RootStackParamList } from '../types/navigation';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'ProfileSwitcher'>;
};

export function ProfileSwitcherScreen({ navigation }: Props) {
  const { profiles, activeProfile, switchProfile } = useProfile();

  const handleSwitch = async (id: string) => {
    await switchProfile(id);
    navigation.goBack();
  };

  return (
    <LinearGradient colors={['#0C0A1E', '#0F0F1A', '#0A1628']} style={styles.fill}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.doneBtn}>
            <Text style={styles.doneText}>Done</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Profiles</Text>
          <View style={{ width: 60 }} />
        </View>

        <ScrollView contentContainerStyle={styles.list}>
          {profiles.map(p => {
            const isActive = p.id === activeProfile?.id;
            return (
              <TouchableOpacity
                key={p.id}
                style={[styles.row, isActive && styles.rowActive]}
                onPress={() => handleSwitch(p.id)}
                activeOpacity={0.75}
              >
                <Text style={styles.avatar}>{p.avatar}</Text>
                <Text style={[styles.name, isActive && styles.nameActive]}>{p.name}</Text>
                {isActive && <Text style={styles.badge}>Active</Text>}
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => navigation.navigate('ProfileSetup', { isOnboarding: false })}
            activeOpacity={0.75}
          >
            <Text style={styles.addText}>+ Add Profile</Text>
          </TouchableOpacity>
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
    paddingBottom: 16,
  },
  doneBtn: { padding: 8, width: 60 },
  doneText: { fontSize: 17, color: '#5050A0' },
  title: { fontSize: 24, fontFamily: 'FredokaOne', color: '#F0F0FF' },
  list: { paddingHorizontal: 20, paddingBottom: 40, gap: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16163A',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#2A2A5A',
    padding: 16,
    gap: 14,
  },
  rowActive: { borderColor: '#6060FF', backgroundColor: '#1E1E50' },
  avatar: { fontSize: 36 },
  name: { flex: 1, fontSize: 20, fontFamily: 'FredokaOne', color: '#D0D0FF' },
  nameActive: { color: '#A0A0FF' },
  badge: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#6060FF',
    backgroundColor: '#1A1A3A',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  addBtn: {
    backgroundColor: '#16163A',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#2A2A5A',
    borderStyle: 'dashed',
    padding: 18,
    alignItems: 'center',
  },
  addText: { fontSize: 16, fontFamily: 'FredokaOne', color: '#5050A0' },
});
