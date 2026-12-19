import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_SETTINGS, Profile, ProfileInput, Settings } from '../models/types';
import { profileRepository } from '../services/storage/profileRepository';

export type AppInitStatus = 'loading' | 'ready' | 'error';

interface AppContextValue {
  status: AppInitStatus;
  error: string | null;
  profile: Profile | null;
  settings: Settings;
  isOnboarded: boolean;
  reload: () => Promise<void>;
  saveProfile: (input: ProfileInput) => Promise<Profile>;
  completeOnboarding: (remindersEnabled: boolean) => Promise<void>;
  updateSettings: (partial: Partial<Settings>) => Promise<void>;
  deleteAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AppInitStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  const loadInitialData = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const [loadedProfile, loadedSettings] = await Promise.all([
        profileRepository.getProfile(),
        profileRepository.getSettings(),
      ]);
      setProfile(loadedProfile);
      setSettings(loadedSettings);
      setStatus('ready');
    } catch {
      setError('We could not load your saved data. Please try again.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  const saveProfile = useCallback(async (input: ProfileInput): Promise<Profile> => {
    const saved = await profileRepository.saveProfile(input);
    setProfile(saved);
    return saved;
  }, []);

  const completeOnboarding = useCallback(async (remindersEnabled: boolean): Promise<void> => {
    const nextSettings = await profileRepository.saveSettings({ remindersEnabled });
    const completedProfile = await profileRepository.completeOnboarding();
    setSettings(nextSettings);
    setProfile(completedProfile);
  }, []);

  const updateSettings = useCallback(async (partial: Partial<Settings>): Promise<void> => {
    const nextSettings = await profileRepository.saveSettings(partial);
    setSettings(nextSettings);
  }, []);

  const deleteAllData = useCallback(async (): Promise<void> => {
    await profileRepository.deleteAllData();
    setProfile(null);
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const isOnboarded = Boolean(profile?.onboardingCompletedAt);

  const value = useMemo<AppContextValue>(
    () => ({
      status,
      error,
      profile,
      settings,
      isOnboarded,
      reload: loadInitialData,
      saveProfile,
      completeOnboarding,
      updateSettings,
      deleteAllData,
    }),
    [
      status,
      error,
      profile,
      settings,
      isOnboarded,
      loadInitialData,
      saveProfile,
      completeOnboarding,
      updateSettings,
      deleteAllData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppState(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppState must be used within an AppProvider');
  }
  return ctx;
}
