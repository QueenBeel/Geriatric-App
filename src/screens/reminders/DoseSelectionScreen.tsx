import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/types';
import { PrimaryButton } from '../../components/PrimaryButton';
import { StatusBadge } from '../../components/StatusBadge';
import { useAppState } from '../../state/AppContext';
import {
  deriveDoseStatus,
  formatIsoTimeForDisplay,
  getActionableDueOccurrences,
  getActiveActionForOccurrence,
} from '../../domain/doseScheduling';
import { colors, radii, spacing, typography } from '../../theme/tokens';
import { formatTimeForDisplay } from '../../utils/medicationValidation';

type Props = NativeStackScreenProps<MainStackParamList, 'DoseSelection'>;

interface RecentConfirmation {
  occurrenceId: string;
  medicationName: string;
  recordedAt: string;
}

export function DoseSelectionScreen({ navigation }: Props) {
  const { doseOccurrences, doseActions, settings, recordDoseAction, undoDoseAction } =
    useAppState();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [lastConfirmed, setLastConfirmed] = useState<RecentConfirmation | null>(null);

  const now = new Date();
  const dueOccurrences = useMemo(
    () => getActionableDueOccurrences(doseOccurrences, doseActions, now),
    [doseOccurrences, doseActions]
  );

  const handleMarkTaken = async (occurrenceId: string, medicationName: string) => {
    if (busyId) return;
    setBusyId(occurrenceId);
    try {
      const recorded = await recordDoseAction(occurrenceId, 'taken');
      setLastConfirmed({
        occurrenceId,
        medicationName,
        recordedAt: recorded.recordedAt,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleUndoLast = async () => {
    if (!lastConfirmed || busyId) return;
    setBusyId(lastConfirmed.occurrenceId);
    try {
      await undoDoseAction(lastConfirmed.occurrenceId);
      setLastConfirmed(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {lastConfirmed ? (
            <View style={styles.confirmBanner} accessibilityLiveRegion="polite">
              <View style={styles.confirmRow}>
                <MaterialIcons name="check-circle" size={24} color={colors.success} />
                <Text style={styles.confirmText}>
                  Marked {lastConfirmed.medicationName} as taken at{' '}
                  {formatIsoTimeForDisplay(lastConfirmed.recordedAt, settings.timeFormat)}.
                </Text>
              </View>
              <PrimaryButton
                label="Undo"
                icon="undo"
                variant="secondary"
                onPress={handleUndoLast}
                loading={busyId === lastConfirmed.occurrenceId}
                style={styles.undoButton}
              />
            </View>
          ) : null}

          {dueOccurrences.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <MaterialIcons name="check-circle" size={44} color={colors.success} />
              </View>
              <Text style={styles.emptyTitle}>No medication is due right now.</Text>
              <Text style={styles.emptyText}>
                You’re all caught up for the current dose window. You can view your full
                schedule or medication log anytime.
              </Text>
              <PrimaryButton
                label="View Today’s Reminders"
                icon="notifications-active"
                onPress={() => navigation.navigate('Reminders')}
                style={styles.fullWidthButton}
              />
              <PrimaryButton
                label="View Medication Log"
                icon="history"
                variant="secondary"
                onPress={() => navigation.navigate('DoseHistory')}
                style={styles.fullWidthButton}
              />
            </View>
          ) : (
            <View>
              <Text style={styles.introText}>
                Select each medication below to record it as taken, or tap a card for
                snooze and skip options.
              </Text>

              {dueOccurrences.map((occ) => {
                const activeAction = getActiveActionForOccurrence(occ.id, doseActions);
                const status = deriveDoseStatus(occ, activeAction, now);
                const timeLabel = formatTimeForDisplay(occ.localTime, settings.timeFormat);

                return (
                  <View key={occ.id} style={styles.card}>
                    <Pressable
                      onPress={() =>
                        navigation.navigate('DoseDetails', { occurrenceId: occ.id })
                      }
                      accessibilityRole="button"
                      accessibilityLabel={`Open details for ${occ.medicationSnapshot.name}, scheduled at ${timeLabel}`}
                      style={styles.cardHeaderPress}
                    >
                      <View style={styles.cardTopRow}>
                        <Text style={styles.timeText}>{timeLabel}</Text>
                        <StatusBadge status={status} />
                      </View>

                      <Text style={styles.medName}>{occ.medicationSnapshot.name}</Text>
                      <Text style={styles.medDosage}>
                        {occ.medicationSnapshot.strength} ·{' '}
                        {occ.medicationSnapshot.amountPerDose}
                      </Text>

                      {occ.medicationSnapshot.reminderNote ? (
                        <Text style={styles.noteText}>
                          Note: {occ.medicationSnapshot.reminderNote}
                        </Text>
                      ) : null}
                    </Pressable>

                    <View style={styles.cardActions}>
                      <PrimaryButton
                        label="Mark as Taken"
                        icon="check-circle"
                        loading={busyId === occ.id}
                        disabled={Boolean(busyId) && busyId !== occ.id}
                        onPress={() =>
                          handleMarkTaken(occ.id, occ.medicationSnapshot.name)
                        }
                      />
                      <PrimaryButton
                        label="Details / Snooze / Skip"
                        variant="secondary"
                        onPress={() =>
                          navigation.navigate('DoseDetails', { occurrenceId: occ.id })
                        }
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          )}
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
  },
  confirmBanner: {
    backgroundColor: colors.successSoft,
    borderWidth: 2,
    borderColor: '#86EFAC',
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  confirmText: {
    flex: 1,
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.success,
    lineHeight: 24,
  },
  undoButton: {
    alignSelf: 'flex-start',
  },
  introText: {
    fontSize: typography.body,
    color: colors.textSecondary,
    lineHeight: 26,
    marginBottom: spacing.md,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: radii.lg,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: typography.heading,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 26,
  },
  fullWidthButton: {
    width: '100%',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.primary,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  cardHeaderPress: {
    gap: 4,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: 4,
  },
  timeText: {
    fontSize: typography.bodyLarge,
    fontWeight: '800',
    color: colors.primary,
  },
  medName: {
    fontSize: typography.heading,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  medDosage: {
    fontSize: typography.body,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  noteText: {
    fontSize: typography.caption,
    color: colors.textSecondary,
    marginTop: 4,
  },
  cardActions: {
    gap: spacing.sm,
  },
});
