import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/types';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppState } from '../../state/AppContext';
import { colors, radii, spacing, typography } from '../../theme/tokens';

type Props = NativeStackScreenProps<MainStackParamList, 'FeaturePlaceholder'>;

export function FeaturePlaceholderScreen({ route, navigation }: Props) {
  const { title, message, phaseLabel, showEmergencyPreview } = route.params;
  const { profile } = useAppState();

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          {showEmergencyPreview && profile ? (
            <View style={styles.emergencyCard}>
              <View style={styles.emergencyHeader}>
                <MaterialIcons name="emergency" size={30} color={colors.danger} />
                <Text style={styles.emergencyHeading}>Saved Emergency Contact</Text>
              </View>
              <Text style={styles.contactName}>{profile.emergencyContactName}</Text>
              <Text style={styles.contactPhone}>{profile.emergencyContactPhone}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Upcoming: {phaseLabel}</Text>
            </View>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>
          </View>

          <PrimaryButton
            label="Back to Home"
            icon="arrow-back"
            variant="secondary"
            onPress={() => navigation.goBack()}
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
  },
  content: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    gap: spacing.lg,
  },
  emergencyCard: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerBorder,
    borderWidth: 2,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  emergencyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  emergencyHeading: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.danger,
  },
  contactName: {
    fontSize: typography.title,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  contactPhone: {
    fontSize: typography.heading,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.sm,
    marginBottom: spacing.sm,
  },
  badgeText: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.primary,
  },
  title: {
    fontSize: typography.title,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  message: {
    fontSize: typography.body,
    color: colors.textSecondary,
    lineHeight: 26,
  },
});
