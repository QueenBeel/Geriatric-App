import AsyncStorage from '@react-native-async-storage/async-storage';
import { Medication, MedicationFormInput, Schedule } from '../../models/types';
import { getDeviceTimeZone, normalizeLocalTime } from '../../utils/medicationValidation';

const STORAGE_KEYS = {
  medications: '@patient_assistant/medications_v1',
  schedules: '@patient_assistant/schedules_v1',
} as const;

export interface MedicationRepository {
  getAllMedications(): Promise<Medication[]>;
  getAllSchedules(): Promise<Schedule[]>;
  createMedicationWithSchedule(
    input: MedicationFormInput
  ): Promise<{ medication: Medication; schedule: Schedule }>;
  updateMedicationWithSchedule(
    medicationId: string,
    input: MedicationFormInput
  ): Promise<{ medication: Medication; schedule: Schedule }>;
  deactivateMedication(medicationId: string): Promise<Medication>;
  deleteAllMedicationData(): Promise<void>;
}

function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function sortUniqueTimes(times: string[]): string[] {
  const set = new Set<string>();
  for (const t of times) {
    const normalized = normalizeLocalTime(t);
    if (normalized) set.add(normalized);
  }
  return [...set].sort();
}

class AsyncStorageMedicationRepository implements MedicationRepository {
  async getAllMedications(): Promise<Medication[]> {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.medications);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as Medication[]) : [];
    } catch {
      return [];
    }
  }

  async getAllSchedules(): Promise<Schedule[]> {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.schedules);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as Schedule[]) : [];
    } catch {
      return [];
    }
  }

  async createMedicationWithSchedule(
    input: MedicationFormInput
  ): Promise<{ medication: Medication; schedule: Schedule }> {
    const [medications, schedules] = await Promise.all([
      this.getAllMedications(),
      this.getAllSchedules(),
    ]);

    const now = new Date().toISOString();
    const medication: Medication = {
      id: generateId('med'),
      name: input.name.trim(),
      strength: input.strength.trim(),
      amountPerDose: input.amountPerDose.trim(),
      instructions: input.instructions?.trim() || undefined,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const schedule: Schedule = {
      id: generateId('sched'),
      medicationId: medication.id,
      weekdays: [...new Set(input.weekdays)].sort((a, b) => a - b),
      localTimes: sortUniqueTimes(input.localTimes),
      startDate: input.startDate.trim(),
      endDate: input.endDate?.trim() || undefined,
      reminderNote: input.reminderNote?.trim() || undefined,
      timeZone: getDeviceTimeZone(),
      revision: 1,
    };

    await AsyncStorage.multiSet([
      [STORAGE_KEYS.medications, JSON.stringify([...medications, medication])],
      [STORAGE_KEYS.schedules, JSON.stringify([...schedules, schedule])],
    ]);

    return { medication, schedule };
  }

  async updateMedicationWithSchedule(
    medicationId: string,
    input: MedicationFormInput
  ): Promise<{ medication: Medication; schedule: Schedule }> {
    const [medications, schedules] = await Promise.all([
      this.getAllMedications(),
      this.getAllSchedules(),
    ]);

    const existingMed = medications.find((m) => m.id === medicationId);
    if (!existingMed) {
      throw new Error('Medication not found.');
    }

    const now = new Date().toISOString();
    const updatedMed: Medication = {
      ...existingMed,
      name: input.name.trim(),
      strength: input.strength.trim(),
      amountPerDose: input.amountPerDose.trim(),
      instructions: input.instructions?.trim() || undefined,
      updatedAt: now,
    };

    const existingSchedule = schedules.find((s) => s.medicationId === medicationId);
    const updatedSchedule: Schedule = {
      id: existingSchedule?.id ?? generateId('sched'),
      medicationId,
      weekdays: [...new Set(input.weekdays)].sort((a, b) => a - b),
      localTimes: sortUniqueTimes(input.localTimes),
      startDate: input.startDate.trim(),
      endDate: input.endDate?.trim() || undefined,
      reminderNote: input.reminderNote?.trim() || undefined,
      timeZone: getDeviceTimeZone(),
      revision: (existingSchedule?.revision ?? 0) + 1,
    };

    const nextMedications = medications.map((m) =>
      m.id === medicationId ? updatedMed : m
    );
    const nextSchedules = existingSchedule
      ? schedules.map((s) => (s.medicationId === medicationId ? updatedSchedule : s))
      : [...schedules, updatedSchedule];

    await AsyncStorage.multiSet([
      [STORAGE_KEYS.medications, JSON.stringify(nextMedications)],
      [STORAGE_KEYS.schedules, JSON.stringify(nextSchedules)],
    ]);

    return { medication: updatedMed, schedule: updatedSchedule };
  }

  async deactivateMedication(medicationId: string): Promise<Medication> {
    const medications = await this.getAllMedications();
    const existing = medications.find((m) => m.id === medicationId);
    if (!existing) {
      throw new Error('Medication not found.');
    }

    const updated: Medication = {
      ...existing,
      isActive: false,
      updatedAt: new Date().toISOString(),
    };

    const nextMedications = medications.map((m) =>
      m.id === medicationId ? updated : m
    );
    await AsyncStorage.setItem(STORAGE_KEYS.medications, JSON.stringify(nextMedications));
    return updated;
  }

  async deleteAllMedicationData(): Promise<void> {
    await AsyncStorage.multiRemove([STORAGE_KEYS.medications, STORAGE_KEYS.schedules]);
  }
}

export const medicationRepository: MedicationRepository =
  new AsyncStorageMedicationRepository();
