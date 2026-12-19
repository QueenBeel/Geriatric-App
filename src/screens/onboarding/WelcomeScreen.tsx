import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/types';
import { PrimaryButton } from '../../components/PrimaryButton';
import { colors, radii, spacing, typography } from '../../theme/tokens';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'Welcome'>;

const HIGHLIGHTS: Array<{
  icon: keyof typeof MaterialIcons.glyphMap;
  title: string;
  description: string;
}> = [
  {
    icon: 'medication',
    title: 'Organize your medications',
    description: 'Keep your daily schedule in one clear, easy-to-read place.',
  },
  {
    icon: 'notifications-active',
    title: 'Stay on track with reminders',
    description: 'Record doses as taken, snooze, or skip with large buttons.',
  },
  {
    icon: 'phone-in-talk',
    title: 'Quick emergency contact',
    description: 'Reach your trusted emergency contact quickly when you need help.',
  },
];

export function WelcomeScreen({ navigation }: Props) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.heroBadge} accessible={false}>
            <MaterialIcons name="favorite" size={44} color={colors.primary} />
          </View>

          <Text style={styles.title} accessibilityRole="header">
            Welcome to Patient Assistant
          </Text>

          <Text style={styles.subtitle}>
            A simple, private way to track your medications and keep your emergency contact close at hand.
          </Text>

          <View style={styles.card}>
            {HIGHLIGHTS.map((item) => (
              <View key={item.title} style={styles.highlightRow}>
                <View style={styles.highlightIcon}>
                  <MaterialIcons name={item.icon} size={26} color={colors.primary} />
                </View>
                <View style={styles.highlightText}>
                  <Text style={styles.highlightTitle}>{item.title}</Text>
                  <Text style={styles.highlightDescription}>{item.description}</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.privacyBox}>
            <MaterialIcons name="lock-outline" size={22} color={colors.textSecondary} />
            <Text style={styles.privacyText}>
              Works offline on this device. No account or login is required.
            </Text>
          </View>

          <PrimaryButton
            label="Get Started"
            icon="arrow-forward"
            onPress={() => navigation.navigate('ProfileSetup')}
            accessibilityHint="Opens profile setup to enter your name and emergency contact"
            style={styles.ctaButton}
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
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  content: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  heroBadge: {
    width: 80,
    height: 80,
    borderRadius: radii.lg,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: typography.titleLarge,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    lineHeight: 38,
  },
  subtitle: {
    fontSize: typography.bodyLarge,
    color: colors.textSecondary,
    lineHeight: 28,
    marginBottom: spacing.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.lg,
    marginBottom: spacing.lg,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  highlightIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightText: {
    flex: 1,
  },
  highlightTitle: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  highlightDescription: {
    fontSize: typography.caption,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  privacyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.xl,
  },
  privacyText: {
    flex: 1,
    fontSize: typography.caption,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  ctaButton: {
    width: '100%',
  },
});
