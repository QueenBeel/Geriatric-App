import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/types';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppState } from '../../state/AppContext';
import { openPhoneDialer, sanitizeDialNumber } from '../../services/emergency/dialer';
import { colors, radii, spacing, touchTargets, typography } from '../../theme/tokens';

type Props = NativeStackScreenProps<MainStackParamList, 'EmergencyHelp'>;

const HOLD_DURATION_MS = 5000;
const TICK_INTERVAL_MS = 50;

type SosPhase = 'idle' | 'armed' | 'holding';

export function EmergencyHelpScreen({ navigation }: Props) {
  const { profile } = useAppState();
  const [phase, setPhase] = useState<SosPhase>('idle');
  const [holdElapsedMs, setHoldElapsedMs] = useState(0);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'info' | 'error' | 'success';
    text: string;
  } | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdStartRef = useRef<number | null>(null);
  const completedRef = useRef(false);

  const contactName = profile?.emergencyContactName?.trim() || '';
  const contactPhone = profile?.emergencyContactPhone?.trim() || '';
  const hasValidNumber = Boolean(sanitizeDialNumber(contactPhone));

  const clearHoldTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    holdStartRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      clearHoldTimer();
    };
  }, [clearHoldTimer]);

  const triggerDialer = useCallback(async () => {
    const result = await openPhoneDialer(contactPhone);
    if (result.ok) {
      setStatusMessage({
        type: 'success',
        text: 'Phone dialer opened with your emergency contact. Tap Call in your phone app to connect.',
      });
    } else {
      setStatusMessage({
        type: 'error',
        text: result.reason,
      });
    }
    setPhase('idle');
    setHoldElapsedMs(0);
  }, [contactPhone]);

  const handlePress = useCallback(() => {
    if (!hasValidNumber) {
      setStatusMessage({
        type: 'error',
        text: 'No valid emergency contact phone number is saved. Update your contact in Profile & Settings.',
      });
      return;
    }

    if (phase === 'idle') {
      setStatusMessage({
        type: 'info',
        text: 'Now press and hold the red button for 5 seconds to open your phone dialer.',
      });
      setPhase('armed');
      setHoldElapsedMs(0);
    }
  }, [hasValidNumber, phase]);

  const handlePressIn = useCallback(() => {
    if (phase !== 'armed' || !hasValidNumber) return;

    completedRef.current = false;
    setPhase('holding');
    setHoldElapsedMs(0);
    setStatusMessage(null);
    holdStartRef.current = Date.now();

    clearHoldTimer();
    holdStartRef.current = Date.now();

    timerRef.current = setInterval(() => {
      if (holdStartRef.current === null) return;
      const elapsed = Date.now() - holdStartRef.current;

      if (elapsed >= HOLD_DURATION_MS) {
        completedRef.current = true;
        clearHoldTimer();
        setHoldElapsedMs(HOLD_DURATION_MS);
        void triggerDialer();
      } else {
        setHoldElapsedMs(elapsed);
      }
    }, TICK_INTERVAL_MS);
  }, [phase, hasValidNumber, clearHoldTimer, triggerDialer]);

  const handlePressOut = useCallback(() => {
    if (phase !== 'holding') return;

    clearHoldTimer();
    if (!completedRef.current) {
      setHoldElapsedMs(0);
      setPhase('armed');
      setStatusMessage({
        type: 'info',
        text: 'Hold canceled. Press and hold for the full 5 seconds to open the phone dialer.',
      });
    }
  }, [phase, clearHoldTimer]);

  const handleCancelConfirmation = useCallback(() => {
    clearHoldTimer();
    setPhase('idle');
    setHoldElapsedMs(0);
    setStatusMessage(null);
  }, [clearHoldTimer]);

  const progressRatio = Math.min(1, holdElapsedMs / HOLD_DURATION_MS);
  const progressPercent = Math.round(progressRatio * 100);
  const secondsRemaining = Math.max(1, Math.ceil((HOLD_DURATION_MS - holdElapsedMs) / 1000));

  const buttonTitle =
    phase === 'idle'
      ? 'SOS'
      : phase === 'armed'
        ? 'Are you sure?'
        : `Hold… ${secondsRemaining}s`;

  const buttonSubtitle =
    phase === 'idle'
      ? 'Tap to Call Contact'
      : phase === 'armed'
        ? 'Press & hold 5s'
        : 'Keep holding';

  const accessibilityLabel =
    phase === 'idle'
      ? `SOS Call Emergency Contact ${contactName || ''}. Tap once to confirm.`
      : phase === 'armed'
        ? 'Are you sure? Press and hold for 5 seconds to open the phone dialer.'
        : `Holding to open phone dialer. ${secondsRemaining} seconds remaining.`;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Emergency Contact Details Card */}
          <View style={styles.contactCard}>
            <View style={styles.contactHeader}>
              <MaterialIcons name="contact-phone" size={26} color={colors.sosRed} />
              <Text style={styles.contactHeaderLabel}>Emergency Contact</Text>
            </View>

            {hasValidNumber ? (
              <>
                <Text style={styles.contactName} accessibilityRole="header">
                  {contactName || 'Saved Contact'}
                </Text>
                <Text style={styles.contactPhone} selectable>
                  {contactPhone}
                </Text>
              </>
            ) : (
              <View style={styles.missingBox}>
                <Text style={styles.missingText}>
                  No valid emergency contact number is saved yet.
                </Text>
                <PrimaryButton
                  label="Set Up Emergency Contact"
                  icon="person"
                  variant="secondary"
                  onPress={() => navigation.navigate('ProfileSettings')}
                />
              </View>
            )}
          </View>

          {/* Big Circular Bright-Red SOS Button */}
          <View style={styles.sosContainer}>
            <View
              style={[
                styles.sosOuterRing,
                phase === 'holding' && styles.sosOuterRingHolding,
              ]}
            >
              <Pressable
                onPress={handlePress}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                disabled={!hasValidNumber}
                accessibilityRole="button"
                accessibilityLabel={accessibilityLabel}
                accessibilityState={{ disabled: !hasValidNumber }}
                style={({ pressed }) => [
                  styles.sosCircle,
                  phase === 'armed' && styles.sosCircleArmed,
                  phase === 'holding' && styles.sosCircleHolding,
                  pressed && hasValidNumber && styles.sosCirclePressed,
                  !hasValidNumber && styles.sosCircleDisabled,
                ]}
              >
                <MaterialIcons
                  name={phase === 'idle' ? 'phone-in-talk' : 'touch-app'}
                  size={44}
                  color={colors.textOnDanger}
                />
                <Text style={styles.sosTitle}>{buttonTitle}</Text>
                <Text style={styles.sosSubtitle}>{buttonSubtitle}</Text>
              </Pressable>
            </View>

            {/* Hold Progress Bar (always visible when armed/holding) */}
            {phase !== 'idle' ? (
              <View
                style={styles.progressSection}
                accessibilityRole="progressbar"
                accessibilityValue={{ min: 0, max: 100, now: progressPercent }}
              >
                <View style={styles.progressTrack}>
                  <View
                    style={[styles.progressFill, { width: `${progressPercent}%` }]}
                  />
                </View>
                <Text style={styles.progressLabel}>
                  {phase === 'holding'
                    ? `Opening phone dialer in ${secondsRemaining} second${secondsRemaining === 1 ? '' : 's'}… (${progressPercent}%)`
                    : 'Step 2 of 2: Press and hold the red circle for 5 seconds'}
                </Text>

                <Pressable
                  onPress={handleCancelConfirmation}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel emergency call confirmation"
                  style={({ pressed }) => [
                    styles.cancelButton,
                    pressed && styles.cancelButtonPressed,
                  ]}
                >
                  <MaterialIcons name="close" size={22} color={colors.textPrimary} />
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </Pressable>
              </View>
            ) : (
              <Text style={styles.stepHint}>
                Two-step safety check: tap once, then press and hold for 5 seconds to open the phone dialer.
              </Text>
            )}
          </View>

          {/* Feedback / Status Banner */}
          {statusMessage ? (
            <View
              accessibilityRole="alert"
              style={[
                styles.statusBanner,
                statusMessage.type === 'error' && styles.statusBannerError,
                statusMessage.type === 'success' && styles.statusBannerSuccess,
                statusMessage.type === 'info' && styles.statusBannerInfo,
              ]}
            >
              <MaterialIcons
                name={
                  statusMessage.type === 'error'
                    ? 'error-outline'
                    : statusMessage.type === 'success'
                      ? 'check-circle-outline'
                      : 'info-outline'
                }
                size={24}
                color={
                  statusMessage.type === 'error'
                    ? colors.danger
                    : statusMessage.type === 'success'
                      ? colors.success
                      : colors.info
                }
              />
              <Text style={styles.statusBannerText}>{statusMessage.text}</Text>
            </View>
          ) : null}

          {/* Honest Safety Notice */}
          <View style={styles.noticeCard}>
            <MaterialIcons name="info-outline" size={22} color={colors.textSecondary} />
            <Text style={styles.noticeText}>
              Holding SOS opens your phone’s dialer with your saved contact’s number. It does not automatically connect a call or notify your contact—calling depends on your phone service.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  content: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    gap: spacing.lg,
  },
  contactCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.dangerBorder,
    padding: spacing.lg,
  },
  contactHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  contactHeaderLabel: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.sosRed,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  contactName: {
    fontSize: typography.title,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  contactPhone: {
    fontSize: typography.heading,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  missingBox: {
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  missingText: {
    fontSize: typography.body,
    color: colors.textSecondary,
    lineHeight: 26,
  },
  sosContainer: {
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  sosOuterRing: {
    width: 224,
    height: 224,
    borderRadius: 112,
    backgroundColor: colors.sosHalo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosOuterRingHolding: {
    backgroundColor: colors.dangerBorder,
  },
  sosCircle: {
    width: 196,
    height: 196,
    borderRadius: 98,
    backgroundColor: colors.sosRed,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    shadowColor: colors.sosRed,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  sosCircleArmed: {
    backgroundColor: colors.sosRedPressed,
  },
  sosCircleHolding: {
    backgroundColor: colors.dangerPressed,
    transform: [{ scale: 0.97 }],
  },
  sosCirclePressed: {
    backgroundColor: colors.sosRedPressed,
  },
  sosCircleDisabled: {
    opacity: 0.5,
  },
  sosTitle: {
    fontSize: typography.title,
    fontWeight: '900',
    color: colors.textOnDanger,
    textAlign: 'center',
    marginTop: 6,
  },
  sosSubtitle: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: '#FEE2E2',
    textAlign: 'center',
    marginTop: 2,
  },
  progressSection: {
    width: '100%',
    alignItems: 'center',
    gap: spacing.sm,
  },
  progressTrack: {
    width: '100%',
    height: 16,
    borderRadius: radii.full,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.sosRed,
    borderRadius: radii.full,
  },
  progressLabel: {
    fontSize: typography.label,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    lineHeight: 24,
  },
  cancelButton: {
    minHeight: touchTargets.min,
    minWidth: 140,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xs,
  },
  cancelButtonPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  cancelButtonText: {
    fontSize: typography.label,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  stepHint: {
    fontSize: typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: spacing.sm,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  statusBannerError: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerBorder,
  },
  statusBannerSuccess: {
    backgroundColor: colors.successSoft,
    borderColor: '#86EFAC',
  },
  statusBannerInfo: {
    backgroundColor: colors.infoSoft,
    borderColor: '#93C5FD',
  },
  statusBannerText: {
    flex: 1,
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.textPrimary,
    lineHeight: 23,
  },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  noticeText: {
    flex: 1,
    fontSize: typography.caption,
    color: colors.textSecondary,
    lineHeight: 23,
  },
});
