import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/types';
import { MedicationCard } from '../../components/MedicationCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppState } from '../../state/AppContext';
import { colors, radii, spacing, typography } from '../../theme/tokens';

type Props = NativeStackScreenProps<MainStackParamList, 'MedicationList'>;

export function MedicationListScreen({ navigation }: Props) {
  const { activeMedications, settings, getScheduleForMedication } = useAppState();

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <PrimaryButton
            label="Add Medication"
            icon="add-circle-outline"
            onPress={() => navigation.navigate('MedicationForm')}
            accessibilityHint="Opens the form to add a new medication and schedule"
            style={styles.addButton}
          />

          {activeMedications.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <MaterialIcons name="medication" size={44} color={colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>No medications added yet</Text>
              <Text style={styles.emptyText}>
                Tap “Add Medication” above to record your medication name, dose amount, days, and reminder times.
              </Text>
            </View>
          ) : (
            <View>
              <Text style={styles.countHeading}>
                Active Medications ({activeMedications.length})
              </Text>
              {activeMedications.map((med) => (
                <MedicationCard
                  key={med.id}
                  medication={med}
                  schedule={getScheduleForMedication(med.id)}
                  timeFormat={settings.timeFormat}
                  onPress={() =>
                    navigation.navigate('MedicationDetails', { medicationId: med.id })
                  }
                  onPressLog={() =>
                    navigation.navigate('DoseHistory', {
                      medicationId: med.id,
                      medicationName: med.name,
                    })
                  }
                />
              ))}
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
  addButton: {
    marginBottom: spacing.lg,
  },
  countHeading: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: spacing.sm,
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
    marginBottom: spacing.xs,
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
});
