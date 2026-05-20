import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Profile } from '../types/metrics';
import {
  loadProfileIds, saveProfileIds,
  loadProfile, saveProfile,
  loadActiveProfileId, saveActiveProfileId,
} from '../utils/metrics';

interface ProfileContextValue {
  profiles: Profile[];
  activeProfile: Profile | null;
  isProfileLoading: boolean;
  needsOnboarding: boolean;
  createProfile: (name: string, avatar: string) => Promise<Profile>;
  switchProfile: (id: string) => Promise<void>;
  updateProfile: (profile: Profile) => Promise<void>;
}

const ProfileContext = createContext<ProfileContextValue>({
  profiles: [],
  activeProfile: null,
  isProfileLoading: true,
  needsOnboarding: false,
  createProfile: async () => ({ id: '', name: '', avatar: '', createdAt: 0 }),
  switchProfile: async () => {},
  updateProfile: async () => {},
});

function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfile, setActiveProfile] = useState<Profile | null>(null);
  const [isProfileLoading, setIsProfileLoading] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  useEffect(() => {
    (async () => {
      const ids = await loadProfileIds();
      if (ids.length === 0) {
        setNeedsOnboarding(true);
        setIsProfileLoading(false);
        return;
      }
      const loaded: Profile[] = [];
      for (const id of ids) {
        const p = await loadProfile(id);
        if (p) loaded.push(p);
      }
      setProfiles(loaded);
      if (loaded.length > 0) {
        const activeId = await loadActiveProfileId();
        const active = loaded.find(p => p.id === activeId) ?? loaded[0];
        setActiveProfile(active);
      } else {
        setNeedsOnboarding(true);
      }
      setIsProfileLoading(false);
    })();
  }, []);

  const createProfile = useCallback(async (name: string, avatar: string): Promise<Profile> => {
    const profile: Profile = { id: genId(), name, avatar, createdAt: Date.now() };
    await saveProfile(profile);
    setProfiles(prev => {
      const next = [...prev, profile];
      saveProfileIds(next.map(p => p.id));
      return next;
    });
    await saveActiveProfileId(profile.id);
    setActiveProfile(profile);
    setNeedsOnboarding(false);
    return profile;
  }, []);

  const switchProfile = useCallback(async (id: string) => {
    const profile = profiles.find(p => p.id === id);
    if (!profile) return;
    await saveActiveProfileId(id);
    setActiveProfile(profile);
  }, [profiles]);

  const updateProfile = useCallback(async (profile: Profile) => {
    await saveProfile(profile);
    setProfiles(prev => prev.map(p => p.id === profile.id ? profile : p));
    if (activeProfile?.id === profile.id) setActiveProfile(profile);
  }, [activeProfile]);

  return (
    <ProfileContext.Provider value={{
      profiles, activeProfile, isProfileLoading, needsOnboarding,
      createProfile, switchProfile, updateProfile,
    }}>
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  return useContext(ProfileContext);
}
