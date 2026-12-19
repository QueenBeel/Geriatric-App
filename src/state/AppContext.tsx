import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  Medication,
  MedicationFormInput,
  Profile,
  ProfileInput,
  Schedule,
  Settings,
} from '../models/types';
import { profileRepository } from '../services/storage/profileRepository';
import { medicationRepository } from '../services/storage/medicationRepository';

export type AppInitStatus = 'loading' | 'ready' | 'error';

interface AppContextValue {
  status: AppInitStatus;
  error: string | null;
  profile: Profile | null;
  settings: Settings;
  medications: Medication[];
  activeMedications: Medication[];
  schedules: Schedule[];
  isOnboarded: boolean;
  reload: () => Promise<void>;
  saveProfile: (input: ProfileInput) => Promise<Profile>;
  completeOnboarding: (remindersEnabled: boolean) => Promise<void>;
  updateSettings: (partial: Partial<Settings>) => Promise<void>;
  getScheduleForMedication: (medicationId: string) => Schedule | undefined;
  addMedication: (input: MedicationFormInput) => Promise<Medication>;
  updateMedication: (medicationId: string, input: MedicationFormInput) => Promise<Medication>;
  deactivateMedication: (medicationId: string) => Promise<void>;
  deleteAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AppInitStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);

  const loadInitialData = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const [loadedProfile, loadedSettings, loadedMeds, loadedSchedules] = await Promise.all([
        profileRepository.getProfile(),
        profileRepository.getSettings(),
        medicationRepository.getAllMedications(),
        medicationRepository.getAllSchedules(),
      ]);
      setProfile(loadedProfile);
      setSettings(loadedSettings);
      setMedications(loadedMeds);
      setSchedules(loadedSchedules);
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

  const getScheduleForMedication = useCallback(
    (medicationId: string): Schedule | undefined => {
      return schedules.find((s) => s.medicationId === medicationId);
    },
    [schedules]
  );

  const addMedication = useCallback(async (input: MedicationFormInput): Promise<Medication> => {
    const { medication, schedule } = await medicationRepository.createMedicationWithSchedule(input);
    setMedications((prev) => [...prev, medication]);
    setSchedules((prev) => [...prev, schedule]);
    return medication;
  }, []);

  const updateMedication = useCallback(
    async (medicationId: string, input: MedicationFormInput): Promise<Medication> => {
      const { medication, schedule } = await medicationRepository.updateMedicationWithSchedule(
        medicationId,
        input
      );
      setMedications((prev) => prev.map((m) => (m.id === medicationId ? medication : m)));
      setSchedules((prev) => {
        const exists = prev.some((s) => s.medicationId === medicationId);
        return exists
          ? prev.map((s) => (s.medicationId === medicationId ? schedule : s))
          : [...prev, schedule];
      });
      return medication;
    },
    []
  );

  const deactivateMedication = useCallback(async (medicationId: string): Promise<void> => {
    const updated = await medicationRepository.deactivateMedication(medicationId);
    setMedications((prev) => prev.map((m) => (m.id === medicationId ? updated : m)));
  }, []);

  const deleteAllData = useCallback(async (): Promise<void> => {
    await Promise.all([
      profileRepository.deleteAllData(),
      medicationRepository.deleteAllMedicationData(),
    ]);
    setProfile(null);
    setSettings(DEFAULT_SETTINGS);
    setMedications([]);
    setSchedules([]);
  }, []);

  const activeMedications = useMemo(
    () => medications.filter((m) => m.isActive),
    [medications]
  );

  const isOnboarded = Boolean(profile?.onboardingCompletedAt);

  const value = useMemo<AppContextValue>(
    () => ({
      status,
      error,
      profile,
      settings,
      medications,
      activeMedications,
      schedules,
      isOnboarded,
      reload: loadInitialData,
      saveProfile,
      completeOnboarding,
      updateSettings,
      getScheduleForMedication,
      addMedication,
      updateMedication,
      deactivateMedication,
      deleteAllData,
    }),
    [
      status,
      error,
      profile,
      settings,
      medications,
      activeMedications,
      schedules,
      isOnboarded,
      loadInitialData,
      saveProfile,
      completeOnboarding,
      updateSettings,
      getScheduleForMedication,
      addMedication,
      updateMedication,
      deactivateMedication,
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
