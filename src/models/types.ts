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

export interface Settings {
  hideMedicationInNotifications: boolean;
  remindersEnabled: boolean;
  schemaVersion: number;
}

export const DEFAULT_SETTINGS: Settings = {
  hideMedicationInNotifications: false,
  remindersEnabled: false,
  schemaVersion: 1,
};
