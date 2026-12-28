import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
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
import {
  cancelAllScheduledNotifications,
  cancelOccurrenceNotifications,
  getNotificationPermissionStatus,
  initializeNotifications,
  NotificationPermissionStatus,
  openSystemNotificationSettings,
  requestNotificationPermission,
  syncDoseNotifications,
} from '../services/notifications/notificationService';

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
  notificationPermission: NotificationPermissionStatus;
  isOnboarded: boolean;
  reload: () => Promise<void>;
  saveProfile: (input: ProfileInput) => Promise<Profile>;
  completeOnboarding: (remindersEnabled: boolean) => Promise<NotificationPermissionStatus>;
  updateSettings: (partial: Partial<Settings>) => Promise<void>;
  enableReminders: () => Promise<NotificationPermissionStatus>;
  refreshNotificationPermission: () => Promise<NotificationPermissionStatus>;
  openNotificationSettings: () => Promise<void>;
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
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionStatus>('undetermined');

  const latestRef = useRef({
    medications,
    schedules,
    doseOccurrences,
    doseActions,
    settings,
  });
  latestRef.current = {
    medications,
    schedules,
    doseOccurrences,
    doseActions,
    settings,
  };

  const syncAndPersistOccurrences = useCallback(
    async (
      occurrences: DoseOccurrence[],
      actions: DoseAction[],
      activeSettings: Settings
    ): Promise<DoseOccurrence[]> => {
      const synced = await syncDoseNotifications(occurrences, actions, activeSettings);
      await doseRepository.saveOccurrences(synced);
      setDoseOccurrences(synced);
      return synced;
    },
    []
  );

  const loadInitialData = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      await initializeNotifications();

      const [
        loadedProfile,
        loadedSettings,
        loadedMeds,
        loadedSchedules,
        loadedOccurrences,
        loadedActions,
        permStatus,
      ] = await Promise.all([
        profileRepository.getProfile(),
        profileRepository.getSettings(),
        medicationRepository.getAllMedications(),
        medicationRepository.getAllSchedules(),
        doseRepository.getAllOccurrences(),
        doseRepository.getAllActions(),
        getNotificationPermissionStatus(),
      ]);

      const reconciled = reconcileOccurrences(
        loadedOccurrences,
        loadedActions,
        loadedMeds,
        loadedSchedules
      );
      const synced = await syncDoseNotifications(
        reconciled,
        loadedActions,
        loadedSettings
      );
      await doseRepository.saveOccurrences(synced);

      setProfile(loadedProfile);
      setSettings(loadedSettings);
      setMedications(loadedMeds);
      setSchedules(loadedSchedules);
      setDoseOccurrences(synced);
      setDoseActions(loadedActions);
      setNotificationPermission(permStatus);
      setStatus('ready');
    } catch {
      setError('We could not load your saved data. Please try again.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  // Reconcile doses, refresh OS permission status, and resync reminders when
  // returning to the foreground (covers device restarts, time changes, and
  // returning from system notification settings).
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active' || status !== 'ready') return;
      void (async () => {
        const perm = await getNotificationPermissionStatus();
        setNotificationPermission(perm);
        const current = latestRef.current;
        const reconciled = reconcileOccurrences(
          current.doseOccurrences,
          current.doseActions,
          current.medications,
          current.schedules
        );
        await syncAndPersistOccurrences(
          reconciled,
          current.doseActions,
          current.settings
        );
      })();
    });

    return () => {
      subscription.remove();
    };
  }, [status, syncAndPersistOccurrences]);

  const saveProfile = useCallback(async (input: ProfileInput): Promise<Profile> => {
    const saved = await profileRepository.saveProfile(input);
    setProfile(saved);
    return saved;
  }, []);

  const completeOnboarding = useCallback(
    async (remindersEnabled: boolean): Promise<NotificationPermissionStatus> => {
      let permStatus = await getNotificationPermissionStatus();
      if (remindersEnabled) {
        permStatus = await requestNotificationPermission();
      }
      setNotificationPermission(permStatus);

      const effectiveEnabled = remindersEnabled && permStatus === 'granted';
      const nextSettings = await profileRepository.saveSettings({
        remindersEnabled: effectiveEnabled,
      });
      const completedProfile = await profileRepository.completeOnboarding();
      setSettings(nextSettings);
      setProfile(completedProfile);
      return permStatus;
    },
    []
  );

  const updateSettings = useCallback(
    async (partial: Partial<Settings>): Promise<void> => {
      const nextSettings = await profileRepository.saveSettings(partial);
      setSettings(nextSettings);

      if (
        partial.remindersEnabled !== undefined ||
        partial.hideMedicationInNotifications !== undefined
      ) {
        const current = latestRef.current;
        await syncAndPersistOccurrences(
          current.doseOccurrences,
          current.doseActions,
          nextSettings
        );
      }
    },
    [syncAndPersistOccurrences]
  );

  const enableReminders = useCallback(async (): Promise<NotificationPermissionStatus> => {
    const permStatus = await requestNotificationPermission();
    setNotificationPermission(permStatus);
    const enabled = permStatus === 'granted';
    const nextSettings = await profileRepository.saveSettings({
      remindersEnabled: enabled,
    });
    setSettings(nextSettings);

    const current = latestRef.current;
    await syncAndPersistOccurrences(
      current.doseOccurrences,
      current.doseActions,
      nextSettings
    );
    return permStatus;
  }, [syncAndPersistOccurrences]);

  const refreshNotificationPermission =
    useCallback(async (): Promise<NotificationPermissionStatus> => {
      const permStatus = await getNotificationPermissionStatus();
      setNotificationPermission(permStatus);
      return permStatus;
    }, []);

  const openNotificationSettings = useCallback(async (): Promise<void> => {
    await openSystemNotificationSettings();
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
      setMedications(nextMeds);
      setSchedules(nextSchedules);
      await syncAndPersistOccurrences(reconciled, doseActions, settings);
      return medication;
    },
    [medications, schedules, doseOccurrences, doseActions, settings, syncAndPersistOccurrences]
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
      setMedications(nextMeds);
      setSchedules(nextSchedules);
      await syncAndPersistOccurrences(reconciled, doseActions, settings);
      return medication;
    },
    [medications, schedules, doseOccurrences, doseActions, settings, syncAndPersistOccurrences]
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
      setMedications(nextMeds);
      await syncAndPersistOccurrences(reconciled, doseActions, settings);
    },
    [medications, schedules, doseOccurrences, doseActions, settings, syncAndPersistOccurrences]
  );

  const recordDoseAction = useCallback(
    async (doseOccurrenceId: string, action: DoseActionType): Promise<DoseAction> => {
      const target = latestRef.current.doseOccurrences.find(
        (o) => o.id === doseOccurrenceId
      );
      if (target && target.notificationIds.length > 0) {
        await cancelOccurrenceNotifications(target.notificationIds);
      }

      const { action: recorded, allActions } = await doseRepository.recordDoseAction(
        doseOccurrenceId,
        action
      );
      setDoseActions(allActions);

      const current = latestRef.current;
      await syncAndPersistOccurrences(
        current.doseOccurrences,
        allActions,
        current.settings
      );
      return recorded;
    },
    [syncAndPersistOccurrences]
  );

  const undoDoseAction = useCallback(
    async (doseOccurrenceId: string): Promise<void> => {
      const allActions = await doseRepository.undoDoseAction(doseOccurrenceId);
      setDoseActions(allActions);
      const current = latestRef.current;
      await syncAndPersistOccurrences(
        current.doseOccurrences,
        allActions,
        current.settings
      );
    },
    [syncAndPersistOccurrences]
  );

  const snoozeDose = useCallback(
    async (doseOccurrenceId: string, minutes = 10): Promise<void> => {
      const { allOccurrences } = await doseRepository.snoozeOccurrence(
        doseOccurrenceId,
        minutes
      );
      const current = latestRef.current;
      await syncAndPersistOccurrences(
        allOccurrences,
        current.doseActions,
        current.settings
      );
    },
    [syncAndPersistOccurrences]
  );

  const reconcileDoses = useCallback(async (): Promise<void> => {
    const reconciled = reconcileOccurrences(
      doseOccurrences,
      doseActions,
      medications,
      schedules
    );
    await syncAndPersistOccurrences(reconciled, doseActions, settings);
  }, [doseOccurrences, doseActions, medications, schedules, settings, syncAndPersistOccurrences]);

  const deleteAllData = useCallback(async (): Promise<void> => {
    await cancelAllScheduledNotifications();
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
      notificationPermission,
      isOnboarded,
      reload: loadInitialData,
      saveProfile,
      completeOnboarding,
      updateSettings,
      enableReminders,
      refreshNotificationPermission,
      openNotificationSettings,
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
      notificationPermission,
      isOnboarded,
      loadInitialData,
      saveProfile,
      completeOnboarding,
      updateSettings,
      enableReminders,
      refreshNotificationPermission,
      openNotificationSettings,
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
