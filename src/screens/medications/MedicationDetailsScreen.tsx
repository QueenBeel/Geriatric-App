import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/types';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppState } from '../../state/AppContext';
import { colors, radii, spacing, typography } from '../../theme/tokens';
import { formatTimeForDisplay, formatWeekdaysSummary } from '../../utils/medicationValidation';

type Props = NativeStackScreenProps<MainStackParamList, 'MedicationDetails'>;

export function MedicationDetailsScreen({ route, navigation }: Props) {
  const { medicationId } = route.params;
  const { medications, settings, getScheduleForMedication, deactivateMedication } = useAppState();

  const medication = medications.find((m) => m.id === medicationId);
  const schedule = getScheduleForMedication(medicationId);

  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!medication) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.notFoundBox}>
          <Text style={styles.notFoundText}>This medication could not be found.</Text>
          <PrimaryButton
            label="Back to Medications"
            variant="secondary"
            onPress={() => navigation.goBack()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const handleConfirmRemove = async () => {
    setError(null);
    setRemoving(true);
    try {
      await deactivateMedication(medication.id);
      navigation.goBack();
    } catch {
      setError('Could not remove this medication. Please try again.');
      setRemoving(false);
      setConfirmingRemove(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          {error ? (
            <View style={styles.errorBanner} accessibilityLiveRegion="polite">
              <MaterialIcons name="error-outline" size={22} color={colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <View style={styles.headerRow}>
              <View style={styles.iconBadge}>
                <MaterialIcons name="medication" size={32} color={colors.primary} />
              </View>
              <View style={styles.headerText}>
                <Text style={styles.title} accessibilityRole="header">
                  {medication.name}
                </Text>
                <Text style={styles.subtitle}>
                  {medication.strength} · {medication.amountPerDose}
                </Text>
              </View>
            </View>

            {medication.instructions ? (
              <View style={styles.detailBlock}>
                <Text style={styles.detailLabel}>Instructions</Text>
                <Text style={styles.detailValue}>{medication.instructions}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionHeading}>Schedule</Text>

            <View style={styles.detailBlock}>
              <Text style={styles.detailLabel}>Days</Text>
              <Text style={styles.detailValue}>
                {schedule ? formatWeekdaysSummary(schedule.weekdays) : 'Not set'}
              </Text>
            </View>

            <View style={styles.detailBlock}>
              <Text style={styles.detailLabel}>Reminder Times</Text>
              <Text style={styles.detailValue}>
                {schedule && schedule.localTimes.length > 0
                  ? schedule.localTimes
                      .map((t) => formatTimeForDisplay(t, settings.timeFormat))
                      .join(', ')
                  : 'Not set'}
              </Text>
            </View>

            <View style={styles.detailBlock}>
              <Text style={styles.detailLabel}>Start Date</Text>
              <Text style={styles.detailValue}>{schedule?.startDate ?? 'Not set'}</Text>
            </View>

            {schedule?.endDate ? (
              <View style={styles.detailBlock}>
                <Text style={styles.detailLabel}>End Date</Text>
                <Text style={styles.detailValue}>{schedule.endDate}</Text>
              </View>
            ) : null}

            {schedule?.reminderNote ? (
              <View style={styles.noteBox}>
                <Text style={styles.detailLabel}>Custom Reminder Note</Text>
                <Text style={styles.detailValue}>{schedule.reminderNote}</Text>
              </View>
            ) : null}
          </View>

          <PrimaryButton
            label="Edit Medication"
            icon="edit"
            onPress={() =>
              navigation.navigate('MedicationForm', { medicationId: medication.id })
            }
          />

          <View style={styles.dangerCard}>
            <Text style={styles.dangerHeading}>Remove Medication</Text>
            <Text style={styles.dangerDescription}>
              Removing stops future reminders for this medication while keeping your past dose history.
            </Text>

            {confirmingRemove ? (
              <View style={styles.confirmActions}>
                <Text style={styles.confirmPrompt}>
                  Are you sure you want to remove {medication.name}?
                </Text>
                <PrimaryButton
                  label="Yes, Remove Medication"
                  icon="delete-outline"
                  variant="danger"
                  onPress={handleConfirmRemove}
                  loading={removing}
                />
                <PrimaryButton
                  label="Cancel"
                  variant="secondary"
                  onPress={() => setConfirmingRemove(false)}
                  disabled={removing}
                />
              </View>
            ) : (
              <PrimaryButton
                label="Remove Medication"
                icon="delete-outline"
                variant="danger"
                onPress={() => setConfirmingRemove(true)}
              />
            )}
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
    gap: spacing.lg,
  },
  notFoundBox: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  notFoundText: {
    fontSize: typography.bodyLarge,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerBorder,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  errorText: {
    flex: 1,
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.danger,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: typography.title,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: typography.bodyLarge,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 2,
  },
  sectionHeading: {
    fontSize: typography.heading,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  detailBlock: {
    gap: 2,
  },
  detailLabel: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  detailValue: {
    fontSize: typography.bodyLarge,
    color: colors.textPrimary,
    lineHeight: 26,
  },
  noteBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: 4,
  },
  dangerCard: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.dangerBorder,
    padding: spacing.lg,
    gap: spacing.md,
  },
  dangerHeading: {
    fontSize: typography.heading,
    fontWeight: '700',
    color: colors.danger,
  },
  dangerDescription: {
    fontSize: typography.caption,
    color: colors.textPrimary,
    lineHeight: 22,
  },
  confirmActions: {
    gap: spacing.sm,
  },
  confirmPrompt: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.danger,
  },
});
