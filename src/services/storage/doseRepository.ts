import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DoseAction,
  DoseActionType,
  DoseOccurrence,
} from '../../models/types';

const STORAGE_KEYS = {
  occurrences: '@patient_assistant/dose_occurrences_v1',
  actions: '@patient_assistant/dose_actions_v1',
} as const;

export interface DoseRepository {
  getAllOccurrences(): Promise<DoseOccurrence[]>;
  saveOccurrences(occurrences: DoseOccurrence[]): Promise<void>;
  getAllActions(): Promise<DoseAction[]>;
  recordDoseAction(
    doseOccurrenceId: string,
    action: DoseActionType
  ): Promise<{ action: DoseAction; allActions: DoseAction[] }>;
  undoDoseAction(doseOccurrenceId: string): Promise<DoseAction[]>;
  snoozeOccurrence(
    doseOccurrenceId: string,
    minutes?: number
  ): Promise<{ occurrence: DoseOccurrence; allOccurrences: DoseOccurrence[] }>;
  deleteAllDoseData(): Promise<void>;
}

function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

class AsyncStorageDoseRepository implements DoseRepository {
  async getAllOccurrences(): Promise<DoseOccurrence[]> {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.occurrences);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as DoseOccurrence[]) : [];
    } catch {
      return [];
    }
  }

  async saveOccurrences(occurrences: DoseOccurrence[]): Promise<void> {
    await AsyncStorage.setItem(
      STORAGE_KEYS.occurrences,
      JSON.stringify(occurrences)
    );
  }

  async getAllActions(): Promise<DoseAction[]> {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.actions);
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as DoseAction[]) : [];
    } catch {
      return [];
    }
  }

  /**
   * Idempotent confirmation:
   * - If an active (non-undone) action of the same type already exists for this
   *   occurrence, returns it without creating a duplicate record.
   * - If an active action of a different type exists (e.g., skipped -> taken),
   *   marks the old action undone and appends the new action.
   */
  async recordDoseAction(
    doseOccurrenceId: string,
    action: DoseActionType
  ): Promise<{ action: DoseAction; allActions: DoseAction[] }> {
    const existing = await this.getAllActions();
    const activeExisting = existing.find(
      (a) => a.doseOccurrenceId === doseOccurrenceId && !a.undoneAt
    );

    if (activeExisting && activeExisting.action === action) {
      return { action: activeExisting, allActions: existing };
    }

    const nowIso = new Date().toISOString();
    const updatedExisting = existing.map((a) =>
      a.doseOccurrenceId === doseOccurrenceId && !a.undoneAt
        ? { ...a, undoneAt: nowIso }
        : a
    );

    const newAction: DoseAction = {
      id: generateId('act'),
      doseOccurrenceId,
      action,
      recordedAt: nowIso,
    };

    const nextActions = [...updatedExisting, newAction];
    await AsyncStorage.setItem(STORAGE_KEYS.actions, JSON.stringify(nextActions));
    return { action: newAction, allActions: nextActions };
  }

  async undoDoseAction(doseOccurrenceId: string): Promise<DoseAction[]> {
    const existing = await this.getAllActions();
    const nowIso = new Date().toISOString();
    let changed = false;

    const nextActions = existing.map((a) => {
      if (a.doseOccurrenceId === doseOccurrenceId && !a.undoneAt) {
        changed = true;
        return { ...a, undoneAt: nowIso };
      }
      return a;
    });

    if (changed) {
      await AsyncStorage.setItem(STORAGE_KEYS.actions, JSON.stringify(nextActions));
    }
    return nextActions;
  }

  async snoozeOccurrence(
    doseOccurrenceId: string,
    minutes = 10
  ): Promise<{ occurrence: DoseOccurrence; allOccurrences: DoseOccurrence[] }> {
    const occurrences = await this.getAllOccurrences();
    const target = occurrences.find((o) => o.id === doseOccurrenceId);
    if (!target) {
      throw new Error('Dose occurrence not found.');
    }

    const baseTime = Math.max(
      Date.now(),
      new Date(target.snoozedUntil ?? target.scheduledAt).getTime()
    );
    const snoozedUntil = new Date(baseTime + minutes * 60 * 1000).toISOString();

    const updatedOccurrence: DoseOccurrence = {
      ...target,
      snoozedUntil,
    };

    const nextOccurrences = occurrences.map((o) =>
      o.id === doseOccurrenceId ? updatedOccurrence : o
    );
    await this.saveOccurrences(nextOccurrences);
    return { occurrence: updatedOccurrence, allOccurrences: nextOccurrences };
  }

  async deleteAllDoseData(): Promise<void> {
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.occurrences,
      STORAGE_KEYS.actions,
    ]);
  }
}

export const doseRepository: DoseRepository = new AsyncStorageDoseRepository();
