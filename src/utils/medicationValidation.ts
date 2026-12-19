import { MedicationFormInput, TimeFormat, Weekday } from '../models/types';

export const ALL_WEEKDAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

export const WEEKDAY_LABELS: Record<Weekday, { short: string; full: string }> = {
  0: { short: 'Sun', full: 'Sunday' },
  1: { short: 'Mon', full: 'Monday' },
  2: { short: 'Tue', full: 'Tuesday' },
  3: { short: 'Wed', full: 'Wednesday' },
  4: { short: 'Thu', full: 'Thursday' },
  5: { short: 'Fri', full: 'Friday' },
  6: { short: 'Sat', full: 'Saturday' },
};

export interface MedicationValidationErrors {
  name?: string;
  strength?: string;
  amountPerDose?: string;
  weekdays?: string;
  localTimes?: string;
  startDate?: string;
  endDate?: string;
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_24H_REGEX = /^([01]?\d|2[0-3]):([0-5]\d)$/;

export function getTodayDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isValidDateString(value: string): boolean {
  const trimmed = value.trim();
  if (!DATE_REGEX.test(trimmed)) return false;

  const [y, m, d] = trimmed.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  return (
    parsed.getFullYear() === y &&
    parsed.getMonth() === m - 1 &&
    parsed.getDate() === d
  );
}

/**
 * Normalizes "8:05" -> "08:05" or returns null if invalid.
 */
export function normalizeLocalTime(raw: string): string | null {
  const trimmed = raw.trim();
  const match = TIME_24H_REGEX.exec(trimmed);
  if (!match) return null;
  const hours = String(Number(match[1])).padStart(2, '0');
  const minutes = match[2];
  return `${hours}:${minutes}`;
}

export function formatTime12h(localTime: string): string {
  const normalized = normalizeLocalTime(localTime);
  if (!normalized) return localTime;
  const [hStr, mStr] = normalized.split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const displayHour = h % 12 === 0 ? 12 : h % 12;
  return `${displayHour}:${mStr} ${period}`;
}

export function formatTimeForDisplay(
  localTime: string,
  timeFormat: TimeFormat = '12h'
): string {
  const normalized = normalizeLocalTime(localTime);
  if (!normalized) return localTime;
  return timeFormat === '24h' ? normalized : formatTime12h(normalized);
}

/**
 * Parses a custom time typed by the user in either 12h or 24h mode
 * and returns a canonical 24-hour "HH:MM" string, or null if invalid.
 */
export function parseCustomTimeInput(
  raw: string,
  timeFormat: TimeFormat,
  meridiem: 'AM' | 'PM' = 'AM'
): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (timeFormat === '24h') {
    return normalizeLocalTime(trimmed);
  }

  // 12-hour mode: allow optional inline AM/PM or use the selected meridiem toggle
  const match12 = /^(1[0-2]|0?[1-9]):([0-5]\d)(?:\s*(am|pm))?$/i.exec(trimmed);
  if (!match12) return null;

  const hour12 = Number(match12[1]);
  const minutes = match12[2];
  const period = (match12[3]?.toUpperCase() as 'AM' | 'PM' | undefined) ?? meridiem;

  let hour24 = hour12 % 12;
  if (period === 'PM') {
    hour24 += 12;
  }

  return `${String(hour24).padStart(2, '0')}:${minutes}`;
}

export function formatWeekdaysSummary(weekdays: Weekday[]): string {
  if (weekdays.length === 0) return 'No days selected';
  const sorted = [...new Set(weekdays)].sort((a, b) => a - b);
  if (sorted.length === 7) return 'Every day';
  return sorted.map((d) => WEEKDAY_LABELS[d].short).join(', ');
}

export function getDeviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function validateMedicationInput(
  input: MedicationFormInput
): MedicationValidationErrors {
  const errors: MedicationValidationErrors = {};

  if (!input.name.trim()) {
    errors.name = 'Please enter the medication name.';
  }

  if (!input.strength.trim()) {
    errors.strength = 'Please enter the strength (for example, 10 mg).';
  }

  if (!input.amountPerDose.trim()) {
    errors.amountPerDose = 'Please enter the amount per dose (for example, 1 tablet).';
  }

  if (!input.weekdays || input.weekdays.length === 0) {
    errors.weekdays = 'Please select at least one day of the week.';
  }

  if (!input.localTimes || input.localTimes.length === 0) {
    errors.localTimes = 'Please add at least one reminder time.';
  } else {
    const normalizedTimes: string[] = [];
    let hasInvalid = false;
    let hasDuplicate = false;

    for (const time of input.localTimes) {
      const normalized = normalizeLocalTime(time);
      if (!normalized) {
        hasInvalid = true;
      } else if (normalizedTimes.includes(normalized)) {
        hasDuplicate = true;
      } else {
        normalizedTimes.push(normalized);
      }
    }

    if (hasInvalid) {
      errors.localTimes = 'One or more reminder times are invalid. Use HH:MM (for example, 08:00).';
    } else if (hasDuplicate) {
      errors.localTimes = 'Duplicate reminder times are not allowed.';
    }
  }

  if (!input.startDate.trim()) {
    errors.startDate = 'Please enter a start date (YYYY-MM-DD).';
  } else if (!isValidDateString(input.startDate)) {
    errors.startDate = 'Enter a valid start date in YYYY-MM-DD format.';
  }

  if (input.endDate && input.endDate.trim()) {
    if (!isValidDateString(input.endDate)) {
      errors.endDate = 'Enter a valid end date in YYYY-MM-DD format.';
    } else if (
      isValidDateString(input.startDate) &&
      input.endDate.trim() < input.startDate.trim()
    ) {
      errors.endDate = 'End date must be on or after the start date.';
    }
  }

  return errors;
}

export function hasMedicationValidationErrors(
  errors: MedicationValidationErrors
): boolean {
  return Object.keys(errors).length > 0;
}
