import { Linking, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  DoseAction,
  DoseOccurrence,
  Settings,
} from '../../models/types';
import {
  getActiveActionForOccurrence,
  getEffectiveScheduledDate,
} from '../../domain/doseScheduling';

export type NotificationPermissionStatus =
  | 'granted'
  | 'denied'
  | 'undetermined'
  | 'unavailable';

export const MEDICATION_CHANNEL_ID = 'medication-reminders';
export const DOSE_CATEGORY_ID = 'dose-reminder';

export const NOTIFICATION_ACTION_IDS = {
  taken: 'DOSE_ACTION_TAKEN',
  snooze: 'DOSE_ACTION_SNOOZE',
  skip: 'DOSE_ACTION_SKIP',
} as const;

export interface NotificationResponseHandlers {
  onOpenDose: (occurrenceId: string) => void;
  onMarkTaken: (occurrenceId: string) => Promise<void>;
  onSnooze: (occurrenceId: string) => Promise<void>;
  onSkip: (occurrenceId: string) => Promise<void>;
}

const isSupportedPlatform = Platform.OS === 'ios' || Platform.OS === 'android';

// Configure foreground notification behavior once on supported native platforms.
if (isSupportedPlatform) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

function mapPermissionStatus(
  status: Notifications.PermissionStatus
): NotificationPermissionStatus {
  if (status === Notifications.PermissionStatus.GRANTED) return 'granted';
  if (status === Notifications.PermissionStatus.DENIED) return 'denied';
  return 'undetermined';
}

export async function initializeNotifications(): Promise<void> {
  if (!isSupportedPlatform) return;

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(MEDICATION_CHANNEL_ID, {
        name: 'Medication Reminders',
        description: 'Reminders when a scheduled medication dose is due.',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#0F766E',
      });
    }

    await Notifications.setNotificationCategoryAsync(DOSE_CATEGORY_ID, [
      {
        identifier: NOTIFICATION_ACTION_IDS.taken,
        buttonTitle: 'Mark Taken',
        options: { opensAppToForeground: false },
      },
      {
        identifier: NOTIFICATION_ACTION_IDS.snooze,
        buttonTitle: 'Snooze 10 min',
        options: { opensAppToForeground: false },
      },
      {
        identifier: NOTIFICATION_ACTION_IDS.skip,
        buttonTitle: 'Skip',
        options: { opensAppToForeground: false },
      },
    ]);
  } catch {
    // Non-fatal: some environments (e.g., emulators or restricted devices)
    // may not support custom notification categories.
  }
}

export async function getNotificationPermissionStatus(): Promise<NotificationPermissionStatus> {
  if (!isSupportedPlatform) return 'unavailable';
  try {
    const perms = await Notifications.getPermissionsAsync();
    return mapPermissionStatus(perms.status);
  } catch {
    return 'unavailable';
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermissionStatus> {
  if (!isSupportedPlatform) return 'unavailable';
  try {
    const perms = await Notifications.requestPermissionsAsync();
    return mapPermissionStatus(perms.status);
  } catch {
    return 'unavailable';
  }
}

export async function openSystemNotificationSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
    // Ignore if device settings cannot be opened
  }
}

export async function cancelAllScheduledNotifications(): Promise<void> {
  if (!isSupportedPlatform) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Best-effort cleanup
  }
}

export async function cancelOccurrenceNotifications(
  notificationIds: string[]
): Promise<void> {
  if (!isSupportedPlatform || notificationIds.length === 0) return;
  await Promise.all(
    notificationIds.map(async (id) => {
      try {
        await Notifications.cancelScheduledNotificationAsync(id);
      } catch {
        // Ignore already-fired or unknown IDs
      }
    })
  );
}

function buildNotificationContent(
  occurrence: DoseOccurrence,
  hideMedicationName: boolean
): Notifications.NotificationContentInput {
  const { medicationSnapshot } = occurrence;

  if (hideMedicationName) {
    return {
      title: 'Medication Reminder',
      body: 'You have a scheduled dose to review in Patient Assistant.',
      sound: true,
      categoryIdentifier: DOSE_CATEGORY_ID,
      data: {
        doseOccurrenceId: occurrence.id,
        medicationId: occurrence.medicationId,
      },
    };
  }

  const baseBody = `${medicationSnapshot.strength} · ${medicationSnapshot.amountPerDose}`;
  const body = medicationSnapshot.reminderNote
    ? `${baseBody} — ${medicationSnapshot.reminderNote}`
    : baseBody;

  return {
    title: `Time for ${medicationSnapshot.name}`,
    body,
    sound: true,
    categoryIdentifier: DOSE_CATEGORY_ID,
    data: {
      doseOccurrenceId: occurrence.id,
      medicationId: occurrence.medicationId,
    },
  };
}

/**
 * Reconciles OS-level scheduled local notifications against the current
 * dose occurrences, actions, and settings.
 *
 * - Cancels stale notifications and reschedules all future un-acted doses.
 * - Limits scheduled count to 50 upcoming reminders to stay well under
 *   iOS's 64-notification pending queue cap.
 * - Returns updated occurrences with their current `notificationIds`.
 */
export async function syncDoseNotifications(
  occurrences: DoseOccurrence[],
  actions: DoseAction[],
  settings: Settings
): Promise<DoseOccurrence[]> {
  if (!isSupportedPlatform) {
    return occurrences;
  }

  const permission = await getNotificationPermissionStatus();
  if (!settings.remindersEnabled || permission !== 'granted') {
    await cancelAllScheduledNotifications();
    return occurrences.map((occ) =>
      occ.notificationIds.length > 0 ? { ...occ, notificationIds: [] } : occ
    );
  }

  await cancelAllScheduledNotifications();

  const nowMs = Date.now();
  const MAX_SCHEDULED = 50;
  let scheduledCount = 0;

  const updated: DoseOccurrence[] = [];

  for (const occ of occurrences) {
    const activeAction = getActiveActionForOccurrence(occ.id, actions);
    const effectiveDate = getEffectiveScheduledDate(occ);

    // Only schedule future, un-acted occurrences (at least 5s in the future)
    if (
      activeAction ||
      effectiveDate.getTime() <= nowMs + 5000 ||
      scheduledCount >= MAX_SCHEDULED
    ) {
      updated.push(
        occ.notificationIds.length > 0 ? { ...occ, notificationIds: [] } : occ
      );
      continue;
    }

    try {
      const id = await Notifications.scheduleNotificationAsync({
        content: buildNotificationContent(
          occ,
          settings.hideMedicationInNotifications
        ),
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: effectiveDate,
          ...(Platform.OS === 'android'
            ? { channelId: MEDICATION_CHANNEL_ID }
            : {}),
        },
      });
      scheduledCount += 1;
      updated.push({ ...occ, notificationIds: [id] });
    } catch {
      updated.push(
        occ.notificationIds.length > 0 ? { ...occ, notificationIds: [] } : occ
      );
    }
  }

  return updated;
}

function extractOccurrenceId(
  response: Notifications.NotificationResponse | null
): string | null {
  if (!response) return null;
  const data = response.notification.request.content.data as
    | { doseOccurrenceId?: unknown }
    | undefined;
  return typeof data?.doseOccurrenceId === 'string'
    ? data.doseOccurrenceId
    : null;
}

export function subscribeToNotificationResponses(
  handlers: NotificationResponseHandlers
): () => void {
  if (!isSupportedPlatform) {
    return () => {};
  }

  let lastHandledIdentifier: string | null = null;

  const handleResponse = async (
    response: Notifications.NotificationResponse | null
  ) => {
    if (!response) return;
    const notifId = response.notification.request.identifier;
    const actionId = response.actionIdentifier;
    const dedupeKey = `${notifId}:${actionId}`;
    if (lastHandledIdentifier === dedupeKey) return;
    lastHandledIdentifier = dedupeKey;

    const occurrenceId = extractOccurrenceId(response);
    if (!occurrenceId) return;

    if (actionId === NOTIFICATION_ACTION_IDS.taken) {
      await handlers.onMarkTaken(occurrenceId);
      return;
    }
    if (actionId === NOTIFICATION_ACTION_IDS.snooze) {
      await handlers.onSnooze(occurrenceId);
      return;
    }
    if (actionId === NOTIFICATION_ACTION_IDS.skip) {
      await handlers.onSkip(occurrenceId);
      return;
    }

    // Default tap opens the specific dose details screen
    handlers.onOpenDose(occurrenceId);
  };

  // Handle cold-start notification tap (when app was opened from a notification)
  void Notifications.getLastNotificationResponseAsync()
    .then((response) => handleResponse(response))
    .catch(() => {});

  const subscription = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      void handleResponse(response);
    }
  );

  return () => {
    subscription.remove();
  };
}
