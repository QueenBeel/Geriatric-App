import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/types';
import { PrimaryButton } from '../../components/PrimaryButton';
import { StatusBadge } from '../../components/StatusBadge';
import { useAppState } from '../../state/AppContext';
import {
  deriveDoseStatus,
  formatDateHeading,
  formatIsoTimeForDisplay,
  getActiveActionForOccurrence,
} from '../../domain/doseScheduling';
import { colors, radii, spacing, typography } from '../../theme/tokens';
import { formatTimeForDisplay } from '../../utils/medicationValidation';

type Props = NativeStackScreenProps<MainStackParamList, 'DoseDetails'>;

export function DoseDetailsScreen({ route, navigation }: Props) {
  const { occurrenceId } = route.params;
  const {
    doseOccurrences,
    doseActions,
    settings,
    recordDoseAction,
    undoDoseAction,
    snoozeDose,
  } = useAppState();

  const [busyAction, setBusyAction] = useState<'taken' | 'skipped' | 'undo' | 'snooze' | null>(
    null
  );
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const occurrence = useMemo(
    () => doseOccurrences.find((o) => o.id === occurrenceId),
    [doseOccurrences, occurrenceId]
  );

  const activeAction = useMemo(
    () => (occurrence ? getActiveActionForOccurrence(occurrence.id, doseActions) : undefined),
    [occurrence, doseActions]
  );

  if (!occurrence) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <View style={styles.notFoundContainer}>
          <MaterialIcons name="error-outline" size={48} color={colors.textSecondary} />
          <Text style={styles.notFoundTitle}>Dose not found</Text>
          <Text style={styles.notFoundText}>
            This scheduled dose may have been replaced after a schedule edit.
          </Text>
          <PrimaryButton
            label="Back to Reminders"
            onPress={() => navigation.goBack()}
            style={styles.notFoundButton}
          />
        </View>
      </SafeAreaView>
    );
  }

  const now = new Date();
  const status = deriveDoseStatus(occurrence, activeAction, now);
  const scheduledTimeLabel = formatTimeForDisplay(occurrence.localTime, settings.timeFormat);
  const dateHeading = formatDateHeading(occurrence.date, now);
  const recordedTimeLabel = activeAction
    ? formatIsoTimeForDisplay(activeAction.recordedAt, settings.timeFormat)
    : null;
  const snoozedTimeLabel =
    !activeAction && occurrence.snoozedUntil
      ? formatIsoTimeForDisplay(occurrence.snoozedUntil, settings.timeFormat)
      : null;

  const handleMarkTaken = async () => {
    if (busyAction) return;
    setBusyAction('taken');
    setFeedbackMessage(null);
    try {
      const recorded = await recordDoseAction(occurrence.id, 'taken');
      const timeStr = formatIsoTimeForDisplay(recorded.recordedAt, settings.timeFormat);
      setFeedbackMessage(`Recorded as taken at ${timeStr}.`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSkip = async () => {
    if (busyAction) return;
    setBusyAction('skipped');
    setFeedbackMessage(null);
    try {
      const recorded = await recordDoseAction(occurrence.id, 'skipped');
      const timeStr = formatIsoTimeForDisplay(recorded.recordedAt, settings.timeFormat);
      setFeedbackMessage(`Marked as skipped at ${timeStr}.`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleUndo = async () => {
    if (busyAction) return;
    setBusyAction('undo');
    setFeedbackMessage(null);
    try {
      await undoDoseAction(occurrence.id);
      setFeedbackMessage('Action undone. Reminder status has been restored.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSnooze = async () => {
    if (busyAction) return;
    setBusyAction('snooze');
    setFeedbackMessage(null);
    try {
      await snoozeDose(occurrence.id, 10);
      setFeedbackMessage(
        'Snoozed for 10 minutes. Your recurring schedule was not changed.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Main medication snapshot card */}
          <View style={styles.card}>
            <View style={styles.statusRow}>
              <StatusBadge status={status} />
              <Text style={styles.dateLabel}>{dateHeading}</Text>
            </View>

            <Text style={styles.medName} accessibilityRole="header">
              {occurrence.medicationSnapshot.name}
            </Text>
            <Text style={styles.medDosage}>
              {occurrence.medicationSnapshot.strength} ·{' '}
              {occurrence.medicationSnapshot.amountPerDose}
            </Text>

            <View style={styles.detailDivider} />

            <View style={styles.detailRow}>
              <MaterialIcons name="schedule" size={22} color={colors.primary} />
              <Text style={styles.detailText}>
                Scheduled time: <Text style={styles.detailStrong}>{scheduledTimeLabel}</Text>
              </Text>
            </View>

            {snoozedTimeLabel ? (
              <View style={styles.detailRow}>
                <MaterialIcons name="snooze" size={22} color={colors.info} />
                <Text style={styles.detailText}>
                  Snoozed until: <Text style={styles.detailStrong}>{snoozedTimeLabel}</Text>
                </Text>
              </View>
            ) : null}

            {occurrence.medicationSnapshot.reminderNote ? (
              <View style={styles.noteBox}>
                <MaterialIcons name="notes" size={20} color={colors.primary} />
                <View style={styles.noteContent}>
                  <Text style={styles.noteHeading}>Reminder Note</Text>
                  <Text style={styles.noteBody}>
                    {occurrence.medicationSnapshot.reminderNote}
                  </Text>
                </View>
              </View>
            ) : null}

            {occurrence.medicationSnapshot.instructions ? (
              <View style={styles.noteBox}>
                <MaterialIcons name="info-outline" size={20} color={colors.textSecondary} />
                <View style={styles.noteContent}>
                  <Text style={styles.noteHeading}>Instructions</Text>
                  <Text style={styles.noteBody}>
                    {occurrence.medicationSnapshot.instructions}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>

          {/* Taken / Skipped confirmation status box */}
          {status === 'taken' && recordedTimeLabel ? (
            <View style={styles.takenCard} accessibilityLiveRegion="polite">
              <MaterialIcons name="check-circle" size={32} color={colors.success} />
              <View style={styles.takenTextBlock}>
                <Text style={styles.takenTitle}>Already Taken</Text>
                <Text style={styles.takenSubtitle}>
                  You marked this dose as taken at {recordedTimeLabel}.
                </Text>
              </View>
            </View>
          ) : null}

          {status === 'skipped' && recordedTimeLabel ? (
            <View style={styles.skippedCard} accessibilityLiveRegion="polite">
              <MaterialIcons
                name="remove-circle-outline"
                size={32}
                color={colors.textSecondary}
              />
              <View style={styles.takenTextBlock}>
                <Text style={styles.skippedTitle}>Dose Skipped</Text>
                <Text style={styles.skippedSubtitle}>
                  You marked this dose as skipped at {recordedTimeLabel}.
                </Text>
              </View>
            </View>
          ) : null}

          {feedbackMessage ? (
            <View style={styles.feedbackBox} accessibilityLiveRegion="polite">
              <Text style={styles.feedbackText}>{feedbackMessage}</Text>
            </View>
          ) : null}

          {/* Action buttons */}
          <View style={styles.actionsBlock}>
            {status === 'taken' ? (
              <PrimaryButton
                label="Undo Taken Confirmation"
                icon="undo"
                variant="secondary"
                loading={busyAction === 'undo'}
                disabled={Boolean(busyAction)}
                onPress={handleUndo}
                accessibilityHint="Reverses this confirmation and restores the dose status"
              />
            ) : status === 'skipped' ? (
              <>
                <PrimaryButton
                  label="Mark as Taken Instead"
                  icon="check-circle"
                  loading={busyAction === 'taken'}
                  disabled={Boolean(busyAction)}
                  onPress={handleMarkTaken}
                />
                <PrimaryButton
                  label="Undo Skip"
                  icon="undo"
                  variant="secondary"
                  loading={busyAction === 'undo'}
                  disabled={Boolean(busyAction)}
                  onPress={handleUndo}
                />
              </>
            ) : (
              <>
                <PrimaryButton
                  label="Mark as Taken"
                  icon="check-circle"
                  loading={busyAction === 'taken'}
                  disabled={Boolean(busyAction)}
                  onPress={handleMarkTaken}
                  accessibilityHint="Records this scheduled dose as taken right now"
                />
                <PrimaryButton
                  label="Snooze 10 Minutes"
                  icon="snooze"
                  variant="secondary"
                  loading={busyAction === 'snooze'}
                  disabled={Boolean(busyAction)}
                  onPress={handleSnooze}
                  accessibilityHint="Delays only this dose by 10 minutes without changing your schedule"
                />
                <PrimaryButton
                  label="Skip This Dose"
                  icon="remove-circle-outline"
                  variant="ghost"
                  loading={busyAction === 'skipped'}
                  disabled={Boolean(busyAction)}
                  onPress={handleSkip}
                  accessibilityHint="Records that you skipped this scheduled dose"
                />
              </>
            )}

            <PrimaryButton
              label={`View ${occurrence.medicationSnapshot.name} Log`}
              icon="history"
              variant="secondary"
              onPress={() =>
                navigation.navigate('DoseHistory', {
                  medicationId: occurrence.medicationId,
                  medicationName: occurrence.medicationSnapshot.name,
                })
              }
              style={styles.logButton}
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
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    gap: spacing.md,
  },
  notFoundContainer: {
    flex: 1,
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  notFoundTitle: {
    fontSize: typography.title,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  notFoundText: {
    fontSize: typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  notFoundButton: {
    minWidth: 220,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: 4,
  },
  dateLabel: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  medName: {
    fontSize: typography.title,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  medDosage: {
    fontSize: typography.bodyLarge,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  detailDivider: {
    height: 1,
    backgroundColor: colors.surfaceMuted,
    marginVertical: spacing.xs,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  detailText: {
    fontSize: typography.body,
    color: colors.textSecondary,
  },
  detailStrong: {
    fontWeight: '800',
    color: colors.textPrimary,
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    padding: spacing.md,
    marginTop: spacing.xs,
  },
  noteContent: {
    flex: 1,
  },
  noteHeading: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 2,
  },
  noteBody: {
    fontSize: typography.body,
    color: colors.textPrimary,
    lineHeight: 24,
  },
  takenCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.successSoft,
    borderWidth: 2,
    borderColor: '#86EFAC',
    borderRadius: radii.lg,
    padding: spacing.md,
  },
  takenTextBlock: {
    flex: 1,
  },
  takenTitle: {
    fontSize: typography.heading,
    fontWeight: '800',
    color: colors.success,
  },
  takenSubtitle: {
    fontSize: typography.body,
    color: colors.textPrimary,
    marginTop: 2,
    lineHeight: 24,
  },
  skippedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.md,
  },
  skippedTitle: {
    fontSize: typography.heading,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  skippedSubtitle: {
    fontSize: typography.body,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 24,
  },
  feedbackBox: {
    backgroundColor: colors.infoSoft,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  feedbackText: {
    fontSize: typography.body,
    fontWeight: '600',
    color: colors.info,
  },
  actionsBlock: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  logButton: {
    marginTop: spacing.sm,
  },
});
