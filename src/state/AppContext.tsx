import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  DoseAction,
  DoseActionType,
  DoseOccurrence,
  Medication,
  MedicationFormInput,
  Profile,
  ProfileInput,
  Schedule,
  Settings,
} from '../models/types';
import { profileRepository } from '../services/storage/profileRepository';
import { medicationRepository } from '../services/storage/medicationRepository';
import { doseRepository } from '../services/storage/doseRepository';
import { reconcileOccurrences } from '../domain/doseScheduling';

export type AppInitStatus = 'loading' | 'ready' | 'error';

interface AppContextValue {
  status: AppInitStatus;
  error: string | null;
  profile: Profile | null;
  settings: Settings;
  medications: Medication[];
  activeMedications: Medication[];
  schedules: Schedule[];
  doseOccurrences: DoseOccurrence[];
  doseActions: DoseAction[];
  isOnboarded: boolean;
  reload: () => Promise<void>;
  saveProfile: (input: ProfileInput) => Promise<Profile>;
  completeOnboarding: (remindersEnabled: boolean) => Promise<void>;
  updateSettings: (partial: Partial<Settings>) => Promise<void>;
  getScheduleForMedication: (medicationId: string) => Schedule | undefined;
  addMedication: (input: MedicationFormInput) => Promise<Medication>;
  updateMedication: (medicationId: string, input: MedicationFormInput) => Promise<Medication>;
  deactivateMedication: (medicationId: string) => Promise<void>;
  recordDoseAction: (doseOccurrenceId: string, action: DoseActionType) => Promise<DoseAction>;
  undoDoseAction: (doseOccurrenceId: string) => Promise<void>;
  snoozeDose: (doseOccurrenceId: string, minutes?: number) => Promise<void>;
  reconcileDoses: () => Promise<void>;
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
  const [doseOccurrences, setDoseOccurrences] = useState<DoseOccurrence[]>([]);
  const [doseActions, setDoseActions] = useState<DoseAction[]>([]);

  const loadInitialData = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const [
        loadedProfile,
        loadedSettings,
        loadedMeds,
        loadedSchedules,
        loadedOccurrences,
        loadedActions,
      ] = await Promise.all([
        profileRepository.getProfile(),
        profileRepository.getSettings(),
        medicationRepository.getAllMedications(),
        medicationRepository.getAllSchedules(),
        doseRepository.getAllOccurrences(),
        doseRepository.getAllActions(),
      ]);

      const reconciled = reconcileOccurrences(
        loadedOccurrences,
        loadedActions,
        loadedMeds,
        loadedSchedules
      );
      await doseRepository.saveOccurrences(reconciled);

      setProfile(loadedProfile);
      setSettings(loadedSettings);
      setMedications(loadedMeds);
      setSchedules(loadedSchedules);
      setDoseOccurrences(reconciled);
      setDoseActions(loadedActions);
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

  const addMedication = useCallback(
    async (input: MedicationFormInput): Promise<Medication> => {
      const { medication, schedule } =
        await medicationRepository.createMedicationWithSchedule(input);
      const nextMeds = [...medications, medication];
      const nextSchedules = [...schedules, schedule];
      const reconciled = reconcileOccurrences(
        doseOccurrences,
        doseActions,
        nextMeds,
        nextSchedules
      );
      await doseRepository.saveOccurrences(reconciled);
      setMedications(nextMeds);
      setSchedules(nextSchedules);
      setDoseOccurrences(reconciled);
      return medication;
    },
    [medications, schedules, doseOccurrences, doseActions]
  );

  const updateMedication = useCallback(
    async (medicationId: string, input: MedicationFormInput): Promise<Medication> => {
      const { medication, schedule } =
        await medicationRepository.updateMedicationWithSchedule(medicationId, input);
      const nextMeds = medications.map((m) => (m.id === medicationId ? medication : m));
      const exists = schedules.some((s) => s.medicationId === medicationId);
      const nextSchedules = exists
        ? schedules.map((s) => (s.medicationId === medicationId ? schedule : s))
        : [...schedules, schedule];
      const reconciled = reconcileOccurrences(
        doseOccurrences,
        doseActions,
        nextMeds,
        nextSchedules
      );
      await doseRepository.saveOccurrences(reconciled);
      setMedications(nextMeds);
      setSchedules(nextSchedules);
      setDoseOccurrences(reconciled);
      return medication;
    },
    [medications, schedules, doseOccurrences, doseActions]
  );

  const deactivateMedication = useCallback(
    async (medicationId: string): Promise<void> => {
      const updated = await medicationRepository.deactivateMedication(medicationId);
      const nextMeds = medications.map((m) => (m.id === medicationId ? updated : m));
      const reconciled = reconcileOccurrences(
        doseOccurrences,
        doseActions,
        nextMeds,
        schedules
      );
      await doseRepository.saveOccurrences(reconciled);
      setMedications(nextMeds);
      setDoseOccurrences(reconciled);
    },
    [medications, schedules, doseOccurrences, doseActions]
  );

  const recordDoseAction = useCallback(
    async (doseOccurrenceId: string, action: DoseActionType): Promise<DoseAction> => {
      const { action: recorded, allActions } = await doseRepository.recordDoseAction(
        doseOccurrenceId,
        action
      );
      setDoseActions(allActions);
      return recorded;
    },
    []
  );

  const undoDoseAction = useCallback(async (doseOccurrenceId: string): Promise<void> => {
    const allActions = await doseRepository.undoDoseAction(doseOccurrenceId);
    setDoseActions(allActions);
  }, []);

  const snoozeDose = useCallback(
    async (doseOccurrenceId: string, minutes = 10): Promise<void> => {
      const { allOccurrences } = await doseRepository.snoozeOccurrence(
        doseOccurrenceId,
        minutes
      );
      setDoseOccurrences(allOccurrences);
    },
    []
  );

  const reconcileDoses = useCallback(async (): Promise<void> => {
    const reconciled = reconcileOccurrences(
      doseOccurrences,
      doseActions,
      medications,
      schedules
    );
    await doseRepository.saveOccurrences(reconciled);
    setDoseOccurrences(reconciled);
  }, [doseOccurrences, doseActions, medications, schedules]);

  const deleteAllData = useCallback(async (): Promise<void> => {
    await Promise.all([
      profileRepository.deleteAllData(),
      medicationRepository.deleteAllMedicationData(),
      doseRepository.deleteAllDoseData(),
    ]);
    setProfile(null);
    setSettings(DEFAULT_SETTINGS);
    setMedications([]);
    setSchedules([]);
    setDoseOccurrences([]);
    setDoseActions([]);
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
      doseOccurrences,
      doseActions,
      isOnboarded,
      reload: loadInitialData,
      saveProfile,
      completeOnboarding,
      updateSettings,
      getScheduleForMedication,
      addMedication,
      updateMedication,
      deactivateMedication,
      recordDoseAction,
      undoDoseAction,
      snoozeDose,
      reconcileDoses,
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
      doseOccurrences,
      doseActions,
      isOnboarded,
      loadInitialData,
      saveProfile,
      completeOnboarding,
      updateSettings,
      getScheduleForMedication,
      addMedication,
      updateMedication,
      deactivateMedication,
      recordDoseAction,
      undoDoseAction,
      snoozeDose,
      reconcileDoses,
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
