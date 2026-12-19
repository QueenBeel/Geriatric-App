import { ProfileInput } from '../models/types';

export interface ProfileValidationErrors {
  fullName?: string;
  phoneNumber?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
}

/**
 * Validates international-style phone numbers with a country code (e.g. +1 555-123-4567)
 * or 10-15 digits. Keeps error messages clear and helpful for older adults.
 */
export function validatePhoneNumber(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) {
    return 'Please enter a phone number.';
  }

  // Must start with + and country code per README rule
  if (!trimmed.startsWith('+')) {
    return 'Include a country code starting with + (for example, +1 555-123-4567).';
  }

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return 'Enter a valid phone number with 10 to 15 digits including country code.';
  }

  return undefined;
}

export function validateProfileInput(input: ProfileInput): ProfileValidationErrors {
  const errors: ProfileValidationErrors = {};

  if (!input.fullName.trim()) {
    errors.fullName = 'Please enter your full name.';
  } else if (input.fullName.trim().length < 2) {
    errors.fullName = 'Name must be at least 2 characters.';
  }

  const phoneError = validatePhoneNumber(input.phoneNumber);
  if (phoneError) {
    errors.phoneNumber = phoneError;
  }

  if (!input.emergencyContactName.trim()) {
    errors.emergencyContactName = 'Please enter your emergency contact’s name.';
  } else if (input.emergencyContactName.trim().length < 2) {
    errors.emergencyContactName = 'Emergency contact name must be at least 2 characters.';
  }

  const emergencyPhoneError = validatePhoneNumber(input.emergencyContactPhone);
  if (emergencyPhoneError) {
    errors.emergencyContactPhone = emergencyPhoneError;
  }

  return errors;
}

export function hasValidationErrors(errors: ProfileValidationErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function formatTodayDate(date: Date = new Date()): string {
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function getTimeGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
