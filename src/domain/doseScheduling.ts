import {
  DoseAction,
  DoseOccurrence,
  DoseStatus,
  Medication,
  Schedule,
  TimeFormat,
  Weekday,
} from '../models/types';
import {
  formatTimeForDisplay,
  getTodayDateString,
  normalizeLocalTime,
} from '../utils/medicationValidation';

/**
 * Due-window policy:
 * - A dose becomes "due" 30 minutes before its effective scheduled time
 *   and remains "due" until 60 minutes after its effective scheduled time.
 * - More than 60 minutes past the effective scheduled time with no recorded
 *   action, it is derived as "overdue" (Overdue / Not Recorded).
 * - More than 30 minutes before the effective scheduled time, it is "upcoming".
 *
 * Occurrence-generation horizon:
 * - Generate occurrences from today through today + 7 days (8 days total).
 * - Past occurrences and any occurrence with a recorded action are preserved
 *   with their medicationSnapshot so later edits or removals never rewrite history.
 */
export const DUE_BEFORE_MINUTES = 30;
export const DUE_AFTER_MINUTES = 60;
export const OCCURRENCE_HORIZON_DAYS = 7;

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function addDaysToDateString(dateStr: string, days: number): string {
  const date = parseLocalDate(dateStr);
  date.setDate(date.getDate() + days);
  return getTodayDateString(date);
}

export function buildScheduledAtIso(dateStr: string, localTime: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = localTime.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm, 0, 0).toISOString();
}

export function buildOccurrenceId(
  scheduleId: string,
  dateStr: string,
  localTime: string
): string {
  return `occ_${scheduleId}_${dateStr}_${localTime.replace(':', '')}`;
}

export function getEffectiveScheduledDate(occurrence: DoseOccurrence): Date {
  return new Date(occurrence.snoozedUntil ?? occurrence.scheduledAt);
}

export function getActiveActionForOccurrence(
  occurrenceId: string,
  actions: DoseAction[]
): DoseAction | undefined {
  // Find the most recent non-undone action for this occurrence
  let latest: DoseAction | undefined;
  for (const action of actions) {
    if (action.doseOccurrenceId === occurrenceId && !action.undoneAt) {
      if (!latest || action.recordedAt > latest.recordedAt) {
        latest = action;
      }
    }
  }
  return latest;
}

export function deriveDoseStatus(
  occurrence: DoseOccurrence,
  activeAction: DoseAction | undefined,
  now: Date = new Date()
): DoseStatus {
  if (activeAction) {
    return activeAction.action;
  }

  const effectiveMs = getEffectiveScheduledDate(occurrence).getTime();
  const nowMs = now.getTime();
  const dueStartMs = effectiveMs - DUE_BEFORE_MINUTES * 60 * 1000;
  const dueEndMs = effectiveMs + DUE_AFTER_MINUTES * 60 * 1000;

  if (nowMs < dueStartMs) {
    return 'upcoming';
  }
  if (nowMs <= dueEndMs) {
    return 'due';
  }
  return 'overdue';
}

export function generateOccurrencesForRange(
  medications: Medication[],
  schedules: Schedule[],
  startDateStr: string,
  endDateStr: string
): DoseOccurrence[] {
  const medById = new Map<string, Medication>();
  for (const med of medications) {
    medById.set(med.id, med);
  }

  const generated: DoseOccurrence[] = [];
  const start = parseLocalDate(startDateStr);
  const end = parseLocalDate(endDateStr);

  for (const schedule of schedules) {
    const med = medById.get(schedule.medicationId);
    if (!med || !med.isActive) continue;

    const weekdaySet = new Set<Weekday>(schedule.weekdays);
    const cursor = new Date(start.getTime());

    while (cursor.getTime() <= end.getTime()) {
      const dateStr = getTodayDateString(cursor);
      const weekday = cursor.getDay() as Weekday;

      const withinStart = dateStr >= schedule.startDate;
      const withinEnd = !schedule.endDate || dateStr <= schedule.endDate;

      if (withinStart && withinEnd && weekdaySet.has(weekday)) {
        for (const rawTime of schedule.localTimes) {
          const localTime = normalizeLocalTime(rawTime);
          if (!localTime) continue;

          generated.push({
            id: buildOccurrenceId(schedule.id, dateStr, localTime),
            medicationId: med.id,
            scheduleId: schedule.id,
            scheduleRevision: schedule.revision,
            date: dateStr,
            localTime,
            scheduledAt: buildScheduledAtIso(dateStr, localTime),
            medicationSnapshot: {
              name: med.name,
              strength: med.strength,
              amountPerDose: med.amountPerDose,
              instructions: med.instructions,
              reminderNote: schedule.reminderNote,
            },
            notificationIds: [],
          });
        }
      }

      cursor.setDate(cursor.getDate() + 1);
    }
  }

  return generated.sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
}

/**
 * Reconciles persisted occurrences against current active medications & schedules:
 * - Keeps all historical occurrences (date < today) untouched.
 * - Keeps any occurrence that already has an active recorded action (taken/skipped)
 *   untouched so history is never rewritten.
 * - Replaces un-acted occurrences for today through today + horizon using current
 *   active schedules, preserving snoozedUntil and notificationIds when the schedule
 *   revision matches.
 */
export function reconcileOccurrences(
  existingOccurrences: DoseOccurrence[],
  actions: DoseAction[],
  medications: Medication[],
  schedules: Schedule[],
  now: Date = new Date()
): DoseOccurrence[] {
  const todayStr = getTodayDateString(now);
  const endDateStr = addDaysToDateString(todayStr, OCCURRENCE_HORIZON_DAYS);

  const activeActionOccurrenceIds = new Set<string>();
  for (const action of actions) {
    if (!action.undoneAt) {
      activeActionOccurrenceIds.add(action.doseOccurrenceId);
    }
  }

  const existingById = new Map<string, DoseOccurrence>();
  const kept: DoseOccurrence[] = [];

  for (const occ of existingOccurrences) {
    existingById.set(occ.id, occ);
    const isPastDay = occ.date < todayStr;
    const hasActiveAction = activeActionOccurrenceIds.has(occ.id);
    if (isPastDay || hasActiveAction) {
      kept.push(occ);
    }
  }

  const keptIds = new Set(kept.map((o) => o.id));
  const fresh = generateOccurrencesForRange(
    medications,
    schedules,
    todayStr,
    endDateStr
  );

  for (const occ of fresh) {
    if (keptIds.has(occ.id)) {
      continue;
    }

    const prev = existingById.get(occ.id);
    if (prev && prev.scheduleRevision === occ.scheduleRevision) {
      kept.push({
        ...occ,
        snoozedUntil: prev.snoozedUntil,
        notificationIds: prev.notificationIds,
      });
    } else {
      kept.push(occ);
    }
  }

  return kept.sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
}

export function getTodayOccurrences(
  occurrences: DoseOccurrence[],
  now: Date = new Date()
): DoseOccurrence[] {
  const todayStr = getTodayDateString(now);
  return occurrences
    .filter((occ) => occ.date === todayStr)
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
}

export function getUpcomingFutureOccurrences(
  occurrences: DoseOccurrence[],
  now: Date = new Date()
): DoseOccurrence[] {
  const todayStr = getTodayDateString(now);
  return occurrences
    .filter((occ) => occ.date > todayStr)
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
}

export function getActionableDueOccurrences(
  occurrences: DoseOccurrence[],
  actions: DoseAction[],
  now: Date = new Date()
): DoseOccurrence[] {
  const today = getTodayOccurrences(occurrences, now);
  return today.filter((occ) => {
    const activeAction = getActiveActionForOccurrence(occ.id, actions);
    const status = deriveDoseStatus(occ, activeAction, now);
    return status === 'due' || status === 'overdue';
  });
}

export interface NextDoseSummary {
  occurrence: DoseOccurrence;
  status: DoseStatus;
}

export function getNextScheduledDose(
  occurrences: DoseOccurrence[],
  actions: DoseAction[],
  now: Date = new Date()
): NextDoseSummary | null {
  const todayStr = getTodayDateString(now);
  const candidates = occurrences
    .filter((occ) => occ.date >= todayStr)
    .map((occ) => {
      const activeAction = getActiveActionForOccurrence(occ.id, actions);
      const status = deriveDoseStatus(occ, activeAction, now);
      return { occurrence: occ, status };
    })
    .filter((item) => item.status !== 'taken' && item.status !== 'skipped');

  if (candidates.length === 0) return null;

  // Prioritize due, then overdue (most recent first or earliest), then upcoming
  const due = candidates.find((c) => c.status === 'due');
  if (due) return due;

  const overdue = candidates.find((c) => c.status === 'overdue');
  if (overdue) return overdue;

  return candidates[0];
}

export function formatIsoTimeForDisplay(
  isoTimestamp: string,
  timeFormat: TimeFormat = '12h'
): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return formatTimeForDisplay(`${hh}:${mm}`, timeFormat);
}

export function formatDateHeading(
  dateStr: string,
  now: Date = new Date()
): string {
  const todayStr = getTodayDateString(now);
  const tomorrowStr = addDaysToDateString(todayStr, 1);
  const yesterdayStr = addDaysToDateString(todayStr, -1);

  if (dateStr === todayStr) return 'Today';
  if (dateStr === tomorrowStr) return 'Tomorrow';
  if (dateStr === yesterdayStr) return 'Yesterday';

  const date = parseLocalDate(dateStr);
  try {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}
