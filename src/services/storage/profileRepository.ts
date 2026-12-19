import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS, Profile, ProfileInput, Settings } from '../../models/types';

const STORAGE_KEYS = {
  profile: '@patient_assistant/profile_v1',
  settings: '@patient_assistant/settings_v1',
} as const;

export interface ProfileRepository {
  getProfile(): Promise<Profile | null>;
  saveProfile(input: ProfileInput): Promise<Profile>;
  completeOnboarding(): Promise<Profile>;
  getSettings(): Promise<Settings>;
  saveSettings(settings: Partial<Settings>): Promise<Settings>;
  deleteAllData(): Promise<void>;
}

function generateId(): string {
  return `profile_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function isValidProfile(value: unknown): value is Profile {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.fullName === 'string' &&
    typeof record.phoneNumber === 'string' &&
    typeof record.emergencyContactName === 'string' &&
    typeof record.emergencyContactPhone === 'string'
  );
}

class AsyncStorageProfileRepository implements ProfileRepository {
  async getProfile(): Promise<Profile | null> {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.profile);
    if (!raw) return null;

    try {
      const parsed: unknown = JSON.parse(raw);
      return isValidProfile(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  async saveProfile(input: ProfileInput): Promise<Profile> {
    const existing = await this.getProfile();
    const now = new Date().toISOString();

    const profile: Profile = {
      id: existing?.id ?? generateId(),
      fullName: input.fullName.trim(),
      phoneNumber: input.phoneNumber.trim(),
      emergencyContactName: input.emergencyContactName.trim(),
      emergencyContactPhone: input.emergencyContactPhone.trim(),
      onboardingCompletedAt: existing?.onboardingCompletedAt ?? null,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    await AsyncStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    return profile;
  }

  async completeOnboarding(): Promise<Profile> {
    const existing = await this.getProfile();
    if (!existing) {
      throw new Error('Cannot complete onboarding before a profile is saved.');
    }

    const now = new Date().toISOString();
    const updated: Profile = {
      ...existing,
      onboardingCompletedAt: existing.onboardingCompletedAt ?? now,
      updatedAt: now,
    };

    await AsyncStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(updated));
    return updated;
  }

  async getSettings(): Promise<Settings> {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;

    try {
      const parsed = JSON.parse(raw) as Partial<Settings>;
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
      };
    } catch {
      return DEFAULT_SETTINGS;
    }
  }

  async saveSettings(partial: Partial<Settings>): Promise<Settings> {
    const current = await this.getSettings();
    const next: Settings = {
      ...current,
      ...partial,
    };
    await AsyncStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(next));
    return next;
  }

  async deleteAllData(): Promise<void> {
    await AsyncStorage.multiRemove([STORAGE_KEYS.profile, STORAGE_KEYS.settings]);
  }
}

export const profileRepository: ProfileRepository = new AsyncStorageProfileRepository();
