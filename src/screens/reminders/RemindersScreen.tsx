import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/types';
import { StatusBadge } from '../../components/StatusBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppState } from '../../state/AppContext';
import {
  deriveDoseStatus,
  formatDateHeading,
  formatIsoTimeForDisplay,
  getActiveActionForOccurrence,
  getTodayOccurrences,
  getUpcomingFutureOccurrences,
} from '../../domain/doseScheduling';
import { DoseOccurrence } from '../../models/types';
import { colors, radii, spacing, touchTargets, typography } from '../../theme/tokens';
import { formatTimeForDisplay } from '../../utils/medicationValidation';

type Props = NativeStackScreenProps<MainStackParamList, 'Reminders'>;

export function RemindersScreen({ navigation }: Props) {
  const {
    activeMedications,
    doseOccurrences,
    doseActions,
    settings,
    notificationPermission,
    enableReminders,
    openNotificationSettings,
  } = useAppState();
  const now = new Date();

  const todayDoses = useMemo(
    () => getTodayOccurrences(doseOccurrences, now),
    [doseOccurrences]
  );

  const upcomingByDate = useMemo(() => {
    const future = getUpcomingFutureOccurrences(doseOccurrences, now);
    const groups: { date: string; items: DoseOccurrence[] }[] = [];
    for (const occ of future) {
      const last = groups[groups.length - 1];
      if (last && last.date === occ.date) {
        last.items.push(occ);
      } else {
        groups.push({ date: occ.date, items: [occ] });
      }
    }
    return groups.slice(0, 3);
  }, [doseOccurrences]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Notification permission / status notice */}
          {notificationPermission === 'denied' ? (
            <View style={styles.permissionWarning}>
              <View style={styles.permissionHeader}>
                <MaterialIcons name="notifications-off" size={24} color={colors.warning} />
                <Text style={styles.permissionTitle}>Notifications Are Blocked</Text>
              </View>
              <Text style={styles.permissionText}>
                You won’t receive reminder alerts until notifications are allowed in your
                device settings.
              </Text>
              <PrimaryButton
                label="Open Device Settings"
                icon="settings"
                variant="secondary"
                onPress={() => {
                  void openNotificationSettings();
                }}
              />
            </View>
          ) : notificationPermission === 'unavailable' ? (
            <View style={styles.permissionInfo}>
              <MaterialIcons name="info-outline" size={22} color={colors.info} />
              <Text style={styles.permissionInfoText}>
                Local reminder notifications are only available on Android and iOS devices.
              </Text>
            </View>
          ) : !settings.remindersEnabled ? (
            <View style={styles.permissionWarning}>
              <View style={styles.permissionHeader}>
                <MaterialIcons name="notifications-paused" size={24} color={colors.warning} />
                <Text style={styles.permissionTitle}>Reminders Are Off</Text>
              </View>
              <Text style={styles.permissionText}>
                Turn on reminders to get notified when a scheduled dose is due.
              </Text>
              <PrimaryButton
                label="Enable Reminders"
                icon="notifications-active"
                onPress={() => {
                  void enableReminders();
                }}
              />
            </View>
          ) : null}

          {/* Top action bar: Full Medication Log */}
          <View style={styles.topActions}>
            <PrimaryButton
              label="View Medication Log"
              icon="history"
              variant="secondary"
              onPress={() => navigation.navigate('DoseHistory')}
              accessibilityHint="Opens the history log of when you took your medications"
            />
          </View>

          <Text style={styles.sectionHeading} accessibilityRole="header">
            Today’s Doses
          </Text>

          {todayDoses.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <MaterialIcons name="notifications-none" size={40} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>
                {activeMedications.length === 0
                  ? 'No medications scheduled yet'
                  : 'No doses scheduled for today'}
              </Text>
              <Text style={styles.emptyText}>
                {activeMedications.length === 0
                  ? 'Add your medications and reminder times to see your daily schedule here.'
                  : 'You have no remaining doses scheduled for today. Check upcoming days below.'}
              </Text>
              {activeMedications.length === 0 ? (
                <PrimaryButton
                  label="Add Medication"
                  icon="add-circle-outline"
                  onPress={() => navigation.navigate('MedicationForm')}
                  style={styles.emptyButton}
                />
              ) : null}
            </View>
          ) : (
            todayDoses.map((occ) => {
              const activeAction = getActiveActionForOccurrence(occ.id, doseActions);
              const status = deriveDoseStatus(occ, activeAction, now);
              const timeLabel = formatTimeForDisplay(occ.localTime, settings.timeFormat);
              const recordedTimeLabel = activeAction
                ? formatIsoTimeForDisplay(activeAction.recordedAt, settings.timeFormat)
                : null;
              const snoozeLabel =
                !activeAction && occ.snoozedUntil
                  ? formatIsoTimeForDisplay(occ.snoozedUntil, settings.timeFormat)
                  : null;

              return (
                <Pressable
                  key={occ.id}
                  onPress={() =>
                    navigation.navigate('DoseDetails', { occurrenceId: occ.id })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={`${occ.medicationSnapshot.name}, ${occ.medicationSnapshot.strength}, scheduled at ${timeLabel}, status ${status}`}
                  accessibilityHint="Opens dose details to mark taken, snooze, skip, or undo"
                  style={({ pressed }) => [
                    styles.doseCard,
                    status === 'due' && styles.doseCardDue,
                    status === 'taken' && styles.doseCardTaken,
                    pressed && styles.doseCardPressed,
                  ]}
                >
                  <View style={styles.cardHeader}>
                    <View style={styles.timePill}>
                      <MaterialIcons name="schedule" size={18} color={colors.primary} />
                      <Text style={styles.timeText}>{timeLabel}</Text>
                    </View>
                    <StatusBadge status={status} />
                  </View>

                  <View style={styles.cardBody}>
                    <View style={styles.medInfo}>
                      <Text style={styles.medName}>{occ.medicationSnapshot.name}</Text>
                      <Text style={styles.medDosage}>
                        {occ.medicationSnapshot.strength} ·{' '}
                        {occ.medicationSnapshot.amountPerDose}
                      </Text>
                    </View>
                    <MaterialIcons
                      name="chevron-right"
                      size={28}
                      color={colors.textSecondary}
                    />
                  </View>

                  {occ.medicationSnapshot.reminderNote ? (
                    <View style={styles.noteBox}>
                      <MaterialIcons name="notes" size={18} color={colors.textSecondary} />
                      <Text style={styles.noteText}>
                        {occ.medicationSnapshot.reminderNote}
                      </Text>
                    </View>
                  ) : null}

                  {recordedTimeLabel && status === 'taken' ? (
                    <View style={styles.takenBanner}>
                      <MaterialIcons name="check-circle" size={18} color={colors.success} />
                      <Text style={styles.takenBannerText}>
                        Already taken at {recordedTimeLabel}
                      </Text>
                    </View>
                  ) : null}

                  {recordedTimeLabel && status === 'skipped' ? (
                    <View style={styles.skippedBanner}>
                      <MaterialIcons
                        name="remove-circle-outline"
                        size={18}
                        color={colors.textSecondary}
                      />
                      <Text style={styles.skippedBannerText}>
                        Skipped at {recordedTimeLabel}
                      </Text>
                    </View>
                  ) : null}

                  {snoozeLabel ? (
                    <View style={styles.snoozeBanner}>
                      <MaterialIcons name="snooze" size={18} color={colors.info} />
                      <Text style={styles.snoozeBannerText}>
                        Snoozed until {snoozeLabel}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })
          )}

          {/* Upcoming days */}
          {upcomingByDate.length > 0 ? (
            <View style={styles.upcomingSection}>
              <Text style={styles.sectionHeading} accessibilityRole="header">
                Upcoming Schedules
              </Text>
              {upcomingByDate.map((group) => (
                <View key={group.date} style={styles.dayGroup}>
                  <Text style={styles.dayHeading}>
                    {formatDateHeading(group.date, now)}
                  </Text>
                  {group.items.map((occ) => {
                    const timeLabel = formatTimeForDisplay(
                      occ.localTime,
                      settings.timeFormat
                    );
                    return (
                      <Pressable
                        key={occ.id}
                        onPress={() =>
                          navigation.navigate('DoseDetails', { occurrenceId: occ.id })
                        }
                        accessibilityRole="button"
                        accessibilityLabel={`${occ.medicationSnapshot.name} at ${timeLabel} on ${formatDateHeading(group.date, now)}`}
                        style={({ pressed }) => [
                          styles.upcomingRow,
                          pressed && styles.doseCardPressed,
                        ]}
                      >
                        <View style={styles.upcomingLeft}>
                          <Text style={styles.upcomingTime}>{timeLabel}</Text>
                          <View style={styles.upcomingTextBlock}>
                            <Text style={styles.upcomingName}>
                              {occ.medicationSnapshot.name}
                            </Text>
                            <Text style={styles.upcomingDosage}>
                              {occ.medicationSnapshot.strength} ·{' '}
                              {occ.medicationSnapshot.amountPerDose}
                            </Text>
                            {occ.medicationSnapshot.reminderNote ? (
                              <Text style={styles.upcomingNote} numberOfLines={2}>
                                Note: {occ.medicationSnapshot.reminderNote}
                              </Text>
                            ) : null}
                          </View>
                        </View>
                        <MaterialIcons
                          name="chevron-right"
                          size={24}
                          color={colors.textSecondary}
                        />
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>
          ) : null}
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
  topActions: {
    marginBottom: spacing.lg,
  },
  permissionWarning: {
    backgroundColor: colors.warningSoft,
    borderWidth: 2,
    borderColor: '#FCD34D',
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  permissionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  permissionTitle: {
    fontSize: typography.bodyLarge,
    fontWeight: '800',
    color: colors.warning,
  },
  permissionText: {
    fontSize: typography.caption,
    color: colors.textPrimary,
    lineHeight: 22,
  },
  permissionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.infoSoft,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  permissionInfoText: {
    flex: 1,
    fontSize: typography.caption,
    color: colors.info,
    fontWeight: '600',
    lineHeight: 22,
  },
  sectionHeading: {
    fontSize: typography.title,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  emptyIcon: {
    width: 72,
    height: 72,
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
  emptyButton: {
    marginTop: spacing.sm,
    width: '100%',
  },
  doseCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  doseCardDue: {
    borderColor: colors.primary,
  },
  doseCardTaken: {
    borderColor: '#86EFAC',
  },
  doseCardPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeText: {
    fontSize: typography.bodyLarge,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  cardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  medInfo: {
    flex: 1,
  },
  medName: {
    fontSize: typography.heading,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  medDosage: {
    fontSize: typography.body,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    padding: spacing.sm,
  },
  noteText: {
    flex: 1,
    fontSize: typography.caption,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  takenBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.successSoft,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  takenBannerText: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.success,
  },
  skippedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  skippedBannerText: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  snoozeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.infoSoft,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  snoozeBannerText: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.info,
  },
  upcomingSection: {
    marginTop: spacing.lg,
  },
  dayGroup: {
    marginBottom: spacing.md,
  },
  dayHeading: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  upcomingRow: {
    minHeight: touchTargets.min,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  upcomingLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  upcomingTime: {
    fontSize: typography.label,
    fontWeight: '800',
    color: colors.primary,
    minWidth: 78,
  },
  upcomingTextBlock: {
    flex: 1,
  },
  upcomingName: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  upcomingDosage: {
    fontSize: typography.caption,
    color: colors.textSecondary,
  },
  upcomingNote: {
    fontSize: typography.caption - 1,
    color: colors.textMuted,
    marginTop: 2,
  },
});
