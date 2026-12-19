import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppState } from '../../state/AppContext';
import { colors, radii, spacing, typography } from '../../theme/tokens';

export function ReminderPermissionScreen() {
  const { completeOnboarding } = useAppState();
  const [submitting, setSubmitting] = useState<'enable' | 'skip' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleChoice = async (enableReminders: boolean) => {
    setError(null);
    setSubmitting(enableReminders ? 'enable' : 'skip');
    try {
      await completeOnboarding(enableReminders);
    } catch {
      setError('Could not finish setup. Please try again.');
      setSubmitting(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <Text style={styles.stepLabel}>Step 2 of 2</Text>

          <View style={styles.iconBadge} accessible={false}>
            <MaterialIcons name="notifications-active" size={44} color={colors.primary} />
          </View>

          <Text style={styles.title} accessibilityRole="header">
            Medication Reminders
          </Text>

          <Text style={styles.subtitle}>
            Patient Assistant can notify you when it is time to take a scheduled dose. You can change this anytime in Settings.
          </Text>

          <View style={styles.infoCard}>
            <View style={styles.bulletRow}>
              <MaterialIcons name="check-circle" size={24} color={colors.primary} />
              <Text style={styles.bulletText}>
                See which medication is due and mark it as taken or snooze for 10 minutes.
              </Text>
            </View>
            <View style={styles.bulletRow}>
              <MaterialIcons name="visibility-off" size={24} color={colors.primary} />
              <Text style={styles.bulletText}>
                You can hide medication names on the lock screen in Settings.
              </Text>
            </View>
          </View>

          {error ? (
            <View style={styles.errorBox} accessibilityLiveRegion="polite">
              <MaterialIcons name="error-outline" size={22} color={colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.actions}>
            <PrimaryButton
              label="Enable Reminders"
              icon="notifications"
              onPress={() => handleChoice(true)}
              loading={submitting === 'enable'}
              disabled={submitting !== null}
              accessibilityHint="Enables medication reminder preference and opens the Home screen"
            />
            <PrimaryButton
              label="Not Now"
              variant="secondary"
              onPress={() => handleChoice(false)}
              loading={submitting === 'skip'}
              disabled={submitting !== null}
              accessibilityHint="Skips reminders for now and opens the Home screen"
            />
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
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  content: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  stepLabel: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  iconBadge: {
    width: 80,
    height: 80,
    borderRadius: radii.lg,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: typography.title,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: typography.bodyLarge,
    color: colors.textSecondary,
    lineHeight: 28,
    marginBottom: spacing.lg,
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  bulletText: {
    flex: 1,
    fontSize: typography.body,
    color: colors.textPrimary,
    lineHeight: 26,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    flex: 1,
    fontSize: typography.caption,
    color: colors.danger,
    fontWeight: '600',
  },
  actions: {
    gap: spacing.md,
  },
});
