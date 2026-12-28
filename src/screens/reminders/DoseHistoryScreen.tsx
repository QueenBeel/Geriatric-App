import React, { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/types';
import { StatusBadge } from '../../components/StatusBadge';
import { useAppState } from '../../state/AppContext';
import {
  formatDateHeading,
  formatIsoTimeForDisplay,
} from '../../domain/doseScheduling';
import { DoseAction, DoseOccurrence } from '../../models/types';
import { colors, radii, spacing, typography } from '../../theme/tokens';
import { formatTimeForDisplay } from '../../utils/medicationValidation';

type Props = NativeStackScreenProps<MainStackParamList, 'DoseHistory'>;

interface HistoryItem {
  action: DoseAction;
  occurrence: DoseOccurrence;
}

export function DoseHistoryScreen({ route, navigation }: Props) {
  const medicationId = route.params?.medicationId;
  const medicationName = route.params?.medicationName;
  const { doseOccurrences, doseActions, settings } = useAppState();

  useEffect(() => {
    if (medicationName) {
      navigation.setOptions({ title: `${medicationName} Log` });
    }
  }, [medicationName, navigation]);

  const historyItems = useMemo<HistoryItem[]>(() => {
    const occById = new Map<string, DoseOccurrence>();
    for (const occ of doseOccurrences) {
      occById.set(occ.id, occ);
    }

    const items: HistoryItem[] = [];
    for (const action of doseActions) {
      if (action.undoneAt) continue;
      const occ = occById.get(action.doseOccurrenceId);
      if (!occ) continue;
      if (medicationId && occ.medicationId !== medicationId) continue;
      items.push({ action, occurrence: occ });
    }

    return items.sort((a, b) =>
      b.action.recordedAt.localeCompare(a.action.recordedAt)
    );
  }, [doseOccurrences, doseActions, medicationId]);

  const now = new Date();

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <Text style={styles.subtitle}>
            {medicationName
              ? `Recorded doses for ${medicationName}, newest first.`
              : 'Your self-reported medication history, newest first.'}
          </Text>

          {historyItems.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <MaterialIcons name="history" size={44} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No doses recorded yet</Text>
              <Text style={styles.emptyText}>
                When you mark a scheduled medication as taken or skipped, the exact time
                you recorded it will appear here.
              </Text>
            </View>
          ) : (
            historyItems.map(({ action, occurrence }) => {
              const dateLabel = formatDateHeading(occurrence.date, now);
              const scheduledLabel = formatTimeForDisplay(
                occurrence.localTime,
                settings.timeFormat
              );
              const recordedLabel = formatIsoTimeForDisplay(
                action.recordedAt,
                settings.timeFormat
              );

              return (
                <Pressable
                  key={action.id}
                  onPress={() =>
                    navigation.navigate('DoseDetails', {
                      occurrenceId: occurrence.id,
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`${occurrence.medicationSnapshot.name}, ${action.action} at ${recordedLabel} on ${dateLabel}`}
                  accessibilityHint="Opens dose details"
                  style={({ pressed }) => [
                    styles.card,
                    pressed && styles.cardPressed,
                  ]}
                >
                  <View style={styles.topRow}>
                    <StatusBadge status={action.action} />
                    <Text style={styles.dateText}>{dateLabel}</Text>
                  </View>

                  <Text style={styles.medName}>
                    {occurrence.medicationSnapshot.name}
                  </Text>
                  <Text style={styles.medDosage}>
                    {occurrence.medicationSnapshot.strength} ·{' '}
                    {occurrence.medicationSnapshot.amountPerDose}
                  </Text>

                  <View style={styles.timeMeta}>
                    <View style={styles.metaRow}>
                      <MaterialIcons
                        name={action.action === 'taken' ? 'check-circle' : 'remove-circle-outline'}
                        size={18}
                        color={action.action === 'taken' ? colors.success : colors.textSecondary}
                      />
                      <Text style={styles.recordedText}>
                        {action.action === 'taken' ? 'Taken' : 'Skipped'} at{' '}
                        <Text style={styles.boldText}>{recordedLabel}</Text>
                      </Text>
                    </View>

                    <View style={styles.metaRow}>
                      <MaterialIcons
                        name="schedule"
                        size={18}
                        color={colors.textSecondary}
                      />
                      <Text style={styles.scheduledText}>
                        Scheduled for {scheduledLabel}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })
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
  subtitle: {
    fontSize: typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 24,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: radii.lg,
    backgroundColor: colors.primarySoft,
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: 4,
  },
  cardPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  dateText: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  medName: {
    fontSize: typography.heading,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  medDosage: {
    fontSize: typography.body,
    color: colors.textSecondary,
  },
  timeMeta: {
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
    paddingTop: spacing.sm,
    marginTop: spacing.xs,
    gap: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  recordedText: {
    fontSize: typography.caption,
    color: colors.textPrimary,
  },
  boldText: {
    fontWeight: '800',
  },
  scheduledText: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
});
