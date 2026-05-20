import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { useProfile } from '../context/ProfileContext';
import { RootStackParamList } from '../types/navigation';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'ProfileSetup'>;
  route: RouteProp<RootStackParamList, 'ProfileSetup'>;
};

const AVATARS = ['🦊', '🐻', '🐼', '🐯', '🦁', '🐸', '🐧', '🐨', '🦄', '🐳', '🦋', '🐢'];

export function ProfileSetupScreen({ navigation, route }: Props) {
  const [name, setName]     = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const { createProfile }   = useProfile();
  const isOnboarding = route.params.isOnboarding;

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    await createProfile(trimmed, avatar);
    // Offer placement assessment on first profile creation
    if (isOnboarding) {
      navigation.replace('Placement', { language: 'en' });
    } else {
      navigation.goBack();
    }
  };

  return (
    <LinearGradient colors={['#0C0A1E', '#0F0F1A', '#0A1628']} style={styles.fill}>
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {!isOnboarding && (
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Text style={styles.backText}>Cancel</Text>
            </TouchableOpacity>
          )}

          <Text style={styles.title}>
            {isOnboarding ? 'Welcome to ABC Time!' : 'New Profile'}
          </Text>
          <Text style={styles.subtitle}>
            {isOnboarding
              ? "Let's set up a profile for your child."
              : 'Create another learner profile.'}
          </Text>

          <Text style={styles.label}>PICK AN AVATAR</Text>
          <View style={styles.avatarGrid}>
            {AVATARS.map(a => (
              <TouchableOpacity
                key={a}
                style={[styles.avatarBtn, avatar === a && styles.avatarBtnActive]}
                onPress={() => setAvatar(a)}
                activeOpacity={0.75}
              >
                <Text style={styles.avatarEmoji}>{a}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>CHILD'S NAME</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="e.g. Maya"
            placeholderTextColor="#3A3A70"
            maxLength={20}
            autoCapitalize="words"
          />

          <TouchableOpacity
            style={[styles.createBtn, !name.trim() && styles.createBtnDisabled]}
            onPress={handleCreate}
            disabled={!name.trim()}
            activeOpacity={0.8}
          >
            <Text style={styles.createBtnText}>
              {isOnboarding ? 'Start Learning!' : 'Create Profile'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  safe: { flex: 1 },
  content: {
    paddingHorizontal: 28,
    paddingTop: 32,
    paddingBottom: 48,
    gap: 16,
  },
  backBtn: { alignSelf: 'flex-start', marginBottom: 8 },
  backText: { fontSize: 17, color: '#5050A0' },
  title: {
    fontSize: 34,
    fontFamily: 'FredokaOne',
    color: '#F0F0FF',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#7070B0',
    textAlign: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#5050A0',
    letterSpacing: 2,
    marginTop: 4,
  },
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'center',
  },
  avatarBtn: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: '#16163A',
    borderWidth: 2,
    borderColor: '#2A2A5A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarBtnActive: {
    borderColor: '#6060FF',
    backgroundColor: '#1E1E50',
  },
  avatarEmoji: { fontSize: 32 },
  input: {
    backgroundColor: '#16163A',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#2A2A5A',
    color: '#F0F0FF',
    fontSize: 20,
    fontFamily: 'FredokaOne',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  createBtn: {
    backgroundColor: '#5050FF',
    borderRadius: 20,
    paddingVertical: 18,
    alignItems: 'center',
    marginTop: 16,
    elevation: 6,
    shadowColor: '#5050FF',
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  createBtnDisabled: {
    backgroundColor: '#2A2A50',
    shadowOpacity: 0,
    elevation: 0,
  },
  createBtnText: {
    fontSize: 20,
    fontFamily: 'FredokaOne',
    color: 'white',
  },
});
