import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/types';
import { ActionRow } from '../../components/ActionRow';
import { StatusBadge } from '../../components/StatusBadge';
import { useAppState } from '../../state/AppContext';
import {
  deriveDoseStatus,
  formatDateHeading,
  getActionableDueOccurrences,
  getActiveActionForOccurrence,
  getNextScheduledDose,
  getTodayOccurrences,
} from '../../domain/doseScheduling';
import { colors, radii, spacing, touchTargets, typography } from '../../theme/tokens';
import { formatTimeForDisplay } from '../../utils/medicationValidation';
import { formatTodayDate, getTimeGreeting } from '../../utils/validation';

type Props = NativeStackScreenProps<MainStackParamList, 'Home'>;

export function HomeScreen({ navigation }: Props) {
  const { profile, activeMedications, doseOccurrences, doseActions, settings } =
    useAppState();
  const firstName = profile?.fullName.trim().split(/\s+/)[0] || 'there';
  const greeting = `${getTimeGreeting()}, ${firstName}`;
  const todayLabel = formatTodayDate();
  const now = new Date();

  const todayDoses = useMemo(
    () => getTodayOccurrences(doseOccurrences, now),
    [doseOccurrences]
  );

  const dueDoses = useMemo(
    () => getActionableDueOccurrences(doseOccurrences, doseActions, now),
    [doseOccurrences, doseActions]
  );

  const nextDose = useMemo(
    () => getNextScheduledDose(doseOccurrences, doseActions, now),
    [doseOccurrences, doseActions]
  );

  const todayTakenCount = useMemo(() => {
    let count = 0;
    for (const occ of todayDoses) {
      const action = getActiveActionForOccurrence(occ.id, doseActions);
      if (deriveDoseStatus(occ, action, now) === 'taken') {
        count += 1;
      }
    }
    return count;
  }, [todayDoses, doseActions]);

  const medCountSubtitle =
    activeMedications.length === 0
      ? 'Add, view, edit, or remove medications'
      : activeMedications.length === 1
        ? '1 active medication'
        : `${activeMedications.length} active medications`;

  const remindersSubtitle =
    todayDoses.length === 0
      ? 'View today’s doses and upcoming schedules'
      : `${todayTakenCount} of ${todayDoses.length} doses taken today`;

  const markAsTakenSubtitle =
    dueDoses.length === 0
      ? 'No medication is due right now.'
      : dueDoses.length === 1
        ? `${dueDoses[0].medicationSnapshot.name} is due now`
        : `${dueDoses.length} doses are due right now`;

  const handleMarkAsTakenPress = () => {
    if (dueDoses.length === 1) {
      navigation.navigate('DoseDetails', { occurrenceId: dueDoses[0].id });
    } else {
      navigation.navigate('DoseSelection');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Top Bar: Profile (top-left) and Feeling Overview Calendar (top-right) */}
          <View style={styles.topBar}>
            <Pressable
              onPress={() => navigation.navigate('ProfileSettings')}
              accessibilityRole="button"
              accessibilityLabel="Profile and Settings"
              accessibilityHint="Edit your name, contacts, phone number, and preferences"
              style={({ pressed }) => [
                styles.topBarButton,
                pressed && styles.topBarButtonPressed,
              ]}
            >
              <MaterialIcons name="person" size={24} color={colors.primary} />
              <Text style={styles.topBarButtonText}>Profile</Text>
            </Pressable>

            <Pressable
              onPress={() =>
                navigation.navigate('FeaturePlaceholder', {
                  title: 'Feeling Overview',
                  message:
                    'Your daily symptom & pain check-in and monthly doctor summary calendar will be implemented next.',
                  phaseLabel: 'Symptom & Feeling Overview',
                })
              }
              accessibilityRole="button"
              accessibilityLabel="Feeling Overview Calendar"
              accessibilityHint="Opens the calendar overview of how you have been feeling"
              style={({ pressed }) => [
                styles.topBarButton,
                pressed && styles.topBarButtonPressed,
              ]}
            >
              <MaterialIcons name="calendar-month" size={24} color={colors.primary} />
              <Text style={styles.topBarButtonText}>Feeling</Text>
            </Pressable>
          </View>

          {/* Greeting and Date */}
          <View style={styles.greetingBlock}>
            <Text style={styles.dateText}>{todayLabel}</Text>
            <Text style={styles.greetingText} accessibilityRole="header">
              {greeting}
            </Text>
          </View>

          {/* Big Circular Bright-Red SOS Button */}
          <View style={styles.sosSection}>
            <View style={styles.sosHalo}>
              <Pressable
                onPress={() => navigation.navigate('EmergencyHelp')}
                accessibilityRole="button"
                accessibilityLabel="SOS Emergency Help"
                accessibilityHint="Opens the emergency contact screen with two-step call confirmation"
                style={({ pressed }) => [
                  styles.sosCircle,
                  pressed && styles.sosCirclePressed,
                ]}
              >
                <MaterialIcons name="emergency" size={40} color={colors.textOnDanger} />
                <Text style={styles.sosLabel}>SOS</Text>
                <Text style={styles.sosSubLabel}>Emergency Help</Text>
              </Pressable>
            </View>
            {profile?.emergencyContactName ? (
              <Text style={styles.sosContactCaption}>
                Emergency Contact: {profile.emergencyContactName}
              </Text>
            ) : null}
          </View>

          {/* Next Dose summary card */}
          {nextDose ? (
            <Pressable
              onPress={() =>
                navigation.navigate('DoseDetails', {
                  occurrenceId: nextDose.occurrence.id,
                })
              }
              accessibilityRole="button"
              accessibilityLabel={`Next scheduled dose: ${nextDose.occurrence.medicationSnapshot.name} at ${formatTimeForDisplay(nextDose.occurrence.localTime, settings.timeFormat)}`}
              accessibilityHint="Opens dose details"
              style={({ pressed }) => [
                styles.nextDoseCard,
                nextDose.status === 'due' && styles.nextDoseCardDue,
                pressed && styles.nextDoseCardPressed,
              ]}
            >
              <View style={styles.nextDoseTopRow}>
                <View style={styles.nextDoseHeader}>
                  <MaterialIcons name="schedule" size={24} color={colors.primary} />
                  <Text style={styles.nextDoseLabel}>Next Scheduled Dose</Text>
                </View>
                <StatusBadge status={nextDose.status} />
              </View>
              <Text style={styles.nextDoseValue}>
                {nextDose.occurrence.medicationSnapshot.name} ·{' '}
                {formatTimeForDisplay(nextDose.occurrence.localTime, settings.timeFormat)}
              </Text>
              <Text style={styles.nextDoseSubtext}>
                {formatDateHeading(nextDose.occurrence.date, now)} ·{' '}
                {nextDose.occurrence.medicationSnapshot.strength} (
                {nextDose.occurrence.medicationSnapshot.amountPerDose})
              </Text>
              {nextDose.occurrence.medicationSnapshot.reminderNote ? (
                <Text style={styles.nextDoseNote} numberOfLines={2}>
                  Note: {nextDose.occurrence.medicationSnapshot.reminderNote}
                </Text>
              ) : null}
            </Pressable>
          ) : (
            <View style={styles.nextDoseCard}>
              <View style={styles.nextDoseHeader}>
                <MaterialIcons name="schedule" size={24} color={colors.primary} />
                <Text style={styles.nextDoseLabel}>Next Scheduled Dose</Text>
              </View>
              <Text style={styles.nextDoseValue}>No medication is due right now.</Text>
              <Text style={styles.nextDoseSubtext}>
                {activeMedications.length === 0
                  ? 'Once you add your medications, your upcoming doses will appear here.'
                  : 'You have no upcoming scheduled doses in the next 7 days.'}
              </Text>
            </View>
          )}

          {/* Main Medication Actions */}
          <Text style={styles.actionsHeading}>Medications</Text>

          <ActionRow
            title="Medication Reminders"
            subtitle={remindersSubtitle}
            icon="notifications-active"
            accessibilityHint="Opens today's medication reminders"
            onPress={() => navigation.navigate('Reminders')}
          />

          <ActionRow
            title="Manage Medications"
            subtitle={medCountSubtitle}
            icon="medication"
            accessibilityHint="Opens your medication list"
            onPress={() => navigation.navigate('MedicationList')}
          />

          <ActionRow
            title="Mark as Taken"
            subtitle={markAsTakenSubtitle}
            icon="check-circle"
            accessibilityHint="Confirm a scheduled medication dose as taken"
            onPress={handleMarkAsTakenPress}
          />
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  topBarButton: {
    minHeight: touchTargets.min,
    minWidth: touchTargets.min,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  topBarButtonPressed: {
    backgroundColor: colors.primarySoft,
  },
  topBarButtonText: {
    fontSize: typography.label,
    fontWeight: '700',
    color: colors.primary,
  },
  greetingBlock: {
    marginBottom: spacing.lg,
  },
  dateText: {
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  greetingText: {
    fontSize: typography.title,
    fontWeight: '800',
    color: colors.textPrimary,
    lineHeight: 32,
  },
  sosSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  sosHalo: {
    width: 184,
    height: 184,
    borderRadius: 92,
    backgroundColor: colors.sosHalo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosCircle: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: colors.sosRed,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    shadowColor: colors.sosRed,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
    paddingHorizontal: spacing.sm,
  },
  sosCirclePressed: {
    backgroundColor: colors.sosRedPressed,
    transform: [{ scale: 0.97 }],
  },
  sosLabel: {
    fontSize: typography.titleLarge,
    fontWeight: '900',
    color: colors.textOnDanger,
    letterSpacing: 1,
    marginTop: 2,
  },
  sosSubLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FEE2E2',
    textAlign: 'center',
  },
  sosContactCaption: {
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  nextDoseCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  nextDoseCardDue: {
    borderColor: colors.primary,
  },
  nextDoseCardPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  nextDoseTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  nextDoseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  nextDoseLabel: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  nextDoseValue: {
    fontSize: typography.heading,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  nextDoseSubtext: {
    fontSize: typography.caption,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  nextDoseNote: {
    fontSize: typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
    lineHeight: 22,
  },
  actionsHeading: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
});
