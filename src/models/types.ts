export interface Profile {
  id: string;
  fullName: string;
  phoneNumber: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  onboardingCompletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileInput {
  fullName: string;
  phoneNumber: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
}

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sun ... 6 = Sat

export interface Medication {
  id: string;
  name: string;
  strength: string;
  amountPerDose: string;
  instructions?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Schedule {
  id: string;
  medicationId: string;
  weekdays: Weekday[];
  localTimes: string[]; // Sorted unique "HH:MM" (24-hour) strings
  startDate: string; // "YYYY-MM-DD"
  endDate?: string; // "YYYY-MM-DD"
  reminderNote?: string;
  timeZone: string;
  revision: number;
}

export interface MedicationFormInput {
  name: string;
  strength: string;
  amountPerDose: string;
  instructions?: string;
  weekdays: Weekday[];
  localTimes: string[];
  startDate: string;
  endDate?: string;
  reminderNote?: string;
}

export interface MedicationSnapshot {
  name: string;
  strength: string;
  amountPerDose: string;
  instructions?: string;
  reminderNote?: string;
}

export interface DoseOccurrence {
  id: string;
  medicationId: string;
  scheduleId: string;
  scheduleRevision: number;
  date: string; // Local "YYYY-MM-DD"
  localTime: string; // "HH:MM" (24-hour)
  scheduledAt: string; // ISO-8601 timestamp
  medicationSnapshot: MedicationSnapshot;
  notificationIds: string[];
  snoozedUntil?: string; // ISO-8601 timestamp
}

export type DoseActionType = 'taken' | 'skipped';

export interface DoseAction {
  id: string;
  doseOccurrenceId: string;
  action: DoseActionType;
  recordedAt: string; // ISO-8601 timestamp
  undoneAt?: string; // ISO-8601 timestamp
}

export type DoseStatus = 'upcoming' | 'due' | 'overdue' | 'taken' | 'skipped';

export type TimeFormat = '12h' | '24h';

export interface Settings {
  hideMedicationInNotifications: boolean;
  remindersEnabled: boolean;
  timeFormat: TimeFormat;
  schemaVersion: number;
}

export const DEFAULT_SETTINGS: Settings = {
  hideMedicationInNotifications: false,
  remindersEnabled: false,
  timeFormat: '12h',
  schemaVersion: 1,
};
