import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Medication, Schedule, TimeFormat } from '../models/types';
import { colors, radii, spacing, touchTargets, typography } from '../theme/tokens';
import { formatTimeForDisplay, formatWeekdaysSummary } from '../utils/medicationValidation';

interface MedicationCardProps {
  medication: Medication;
  schedule?: Schedule;
  timeFormat?: TimeFormat;
  onPress: () => void;
  onPressLog?: () => void;
}

export function MedicationCard({
  medication,
  schedule,
  timeFormat = '12h',
  onPress,
  onPressLog,
}: MedicationCardProps) {
  const daysSummary = schedule ? formatWeekdaysSummary(schedule.weekdays) : 'No schedule';
  const timesSummary =
    schedule && schedule.localTimes.length > 0
      ? schedule.localTimes.map((t) => formatTimeForDisplay(t, timeFormat)).join(', ')
      : 'No times set';

  return (
    <View style={styles.cardRow}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${medication.name}, ${medication.strength}, ${medication.amountPerDose}. ${daysSummary} at ${timesSummary}`}
        accessibilityHint="Opens medication details"
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      >
        <View style={styles.topRow}>
          <View style={styles.iconBadge}>
            <MaterialIcons name="medication" size={28} color={colors.primary} />
          </View>

          <View style={styles.headerText}>
            <Text style={styles.name}>{medication.name}</Text>
            <Text style={styles.dosage}>
              {medication.strength} · {medication.amountPerDose}
            </Text>
          </View>

          <MaterialIcons name="chevron-right" size={28} color={colors.textSecondary} />
        </View>

        <View style={styles.scheduleSection}>
          <View style={styles.metaRow}>
            <MaterialIcons name="calendar-today" size={18} color={colors.primary} />
            <Text style={styles.metaText}>{daysSummary}</Text>
          </View>

          <View style={styles.metaRow}>
            <MaterialIcons name="schedule" size={18} color={colors.primary} />
            <Text style={styles.metaText}>{timesSummary}</Text>
          </View>

          {schedule?.reminderNote ? (
            <View style={styles.noteRow}>
              <MaterialIcons name="notes" size={18} color={colors.textSecondary} />
              <Text style={styles.noteText} numberOfLines={2}>
                {schedule.reminderNote}
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>

      {onPressLog ? (
        <Pressable
          onPress={onPressLog}
          accessibilityRole="button"
          accessibilityLabel={`View taken log for ${medication.name}`}
          accessibilityHint="Opens the history log of when you took this medication"
          style={({ pressed }) => [
            styles.logButton,
            pressed && styles.logButtonPressed,
          ]}
        >
          <MaterialIcons name="history" size={26} color={colors.primary} />
          <Text style={styles.logButtonText}>Log</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cardRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  card: {
    flex: 1,
    minHeight: touchTargets.actionRow,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.md,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  logButton: {
    minWidth: 68,
    minHeight: touchTargets.actionRow,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    gap: 4,
  },
  logButtonPressed: {
    backgroundColor: colors.primarySoft,
  },
  logButtonText: {
    fontSize: typography.caption,
    fontWeight: '800',
    color: colors.primary,
  },
  cardPressed: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.primary,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  name: {
    fontSize: typography.heading,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  dosage: {
    fontSize: typography.body,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  scheduleSection: {
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
    paddingTop: spacing.sm,
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  metaText: {
    flex: 1,
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    padding: spacing.xs,
    marginTop: 2,
  },
  noteText: {
    flex: 1,
    fontSize: typography.caption,
    color: colors.textSecondary,
    lineHeight: 22,
  },
});
