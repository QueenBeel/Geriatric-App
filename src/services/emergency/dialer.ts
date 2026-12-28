import { Linking, Platform } from 'react-native';

export type DialerResult =
  | { ok: true }
  | { ok: false; reason: string };

/**
 * Strips formatting characters while preserving a leading '+' and digits.
 * Returns null if the number is missing or does not contain enough digits.
 */
export function sanitizeDialNumber(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const hasLeadingPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 3 || digits.length > 15) {
    return null;
  }

  return hasLeadingPlus ? `+${digits}` : digits;
}

/**
 * Opens the device phone dialer pre-filled with the emergency contact number.
 * Never claims a call connected or help was dispatched.
 */
export async function openPhoneDialer(rawPhoneNumber: string | undefined | null): Promise<DialerResult> {
  const sanitized = sanitizeDialNumber(rawPhoneNumber);
  if (!sanitized) {
    return {
      ok: false,
      reason: 'No valid emergency phone number is saved. Please update it in Profile & Settings.',
    };
  }

  const telUrl = `tel:${sanitized}`;

  try {
    if (Platform.OS !== 'web') {
      const supported = await Linking.canOpenURL(telUrl);
      if (!supported) {
        return {
          ok: false,
          reason: 'This device cannot open a phone dialer app. Please dial your emergency contact manually.',
        };
      }
    }

    await Linking.openURL(telUrl);
    return { ok: true };
  } catch {
    return {
      ok: false,
      reason: 'Could not open the phone dialer. Please dial your emergency contact manually.',
    };
  }
}
