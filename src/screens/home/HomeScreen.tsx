import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/types';
import { ActionRow } from '../../components/ActionRow';
import { useAppState } from '../../state/AppContext';
import { colors, radii, spacing, touchTargets, typography } from '../../theme/tokens';
import { formatTodayDate, getTimeGreeting } from '../../utils/validation';

type Props = NativeStackScreenProps<MainStackParamList, 'Home'>;

export function HomeScreen({ navigation }: Props) {
  const { profile } = useAppState();
  const firstName = profile?.fullName.trim().split(/\s+/)[0] || 'there';
  const greeting = `${getTimeGreeting()}, ${firstName}`;
  const todayLabel = formatTodayDate();

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Header: Greeting, date, and Profile button */}
          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <Text style={styles.dateText}>{todayLabel}</Text>
              <Text style={styles.greetingText} accessibilityRole="header">
                {greeting}
              </Text>
            </View>

            <Pressable
              onPress={() => navigation.navigate('ProfileSettings')}
              accessibilityRole="button"
              accessibilityLabel="Profile and Settings"
              accessibilityHint="Edit your profile, emergency contact, and app preferences"
              style={({ pressed }) => [
                styles.profileButton,
                pressed && styles.profileButtonPressed,
              ]}
            >
              <MaterialIcons name="person" size={24} color={colors.primary} />
              <Text style={styles.profileButtonText}>Profile</Text>
            </Pressable>
          </View>

          {/* Next Dose summary card */}
          <View style={styles.nextDoseCard}>
            <View style={styles.nextDoseHeader}>
              <MaterialIcons name="schedule" size={24} color={colors.primary} />
              <Text style={styles.nextDoseLabel}>Next Scheduled Dose</Text>
            </View>
            <Text style={styles.nextDoseValue}>No medication is due right now.</Text>
            <Text style={styles.nextDoseSubtext}>
              Once you add your medications, your upcoming doses will appear here.
            </Text>
          </View>

          {/* Four main Home actions in exact README order */}
          <Text style={styles.actionsHeading}>Main Actions</Text>

          <ActionRow
            title="SOS / Emergency Help"
            subtitle={
              profile
                ? `Contact: ${profile.emergencyContactName}`
                : 'View and call your emergency contact'
            }
            icon="emergency"
            variant="danger"
            accessibilityHint="Opens the emergency contact screen"
            onPress={() =>
              navigation.navigate('FeaturePlaceholder', {
                title: 'Emergency Help',
                message:
                  'Full dialer integration is planned for Phase 7. Your saved emergency contact details are shown below.',
                phaseLabel: 'Phase 7',
                showEmergencyPreview: true,
              })
            }
          />

          <ActionRow
            title="Medication Reminders"
            subtitle="View today’s doses and upcoming schedules"
            icon="notifications-active"
            accessibilityHint="Opens today's medication reminders"
            onPress={() =>
              navigation.navigate('FeaturePlaceholder', {
                title: 'Medication Reminders',
                message:
                  'Today’s dose list and local notification scheduling will be implemented in Phases 5 and 6.',
                phaseLabel: 'Phases 5–6',
              })
            }
          />

          <ActionRow
            title="Manage Medications"
            subtitle="Add, view, edit, or remove medications"
            icon="medication"
            accessibilityHint="Opens your medication list"
            onPress={() =>
              navigation.navigate('FeaturePlaceholder', {
                title: 'Manage Medications',
                message:
                  'Adding, editing, and scheduling medications will be implemented in Phase 4.',
                phaseLabel: 'Phase 4',
              })
            }
          />

          <ActionRow
            title="Mark as Taken"
            subtitle="No medication is due right now."
            icon="check-circle"
            accessibilityHint="Confirm a scheduled medication dose as taken"
            onPress={() =>
              navigation.navigate('FeaturePlaceholder', {
                title: 'Mark as Taken',
                message:
                  'No medication is due right now. Dose confirmation and Undo actions will be implemented in Phase 5.',
                phaseLabel: 'Phase 5',
              })
            }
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  headerText: {
    flex: 1,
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
  profileButton: {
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
  profileButtonPressed: {
    backgroundColor: colors.primarySoft,
  },
  profileButtonText: {
    fontSize: typography.label,
    fontWeight: '700',
    color: colors.primary,
  },
  nextDoseCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  nextDoseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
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
  actionsHeading: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
});
