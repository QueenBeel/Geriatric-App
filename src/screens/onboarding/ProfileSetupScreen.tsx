import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../../navigation/types';
import { FormField } from '../../components/FormField';
import { PrimaryButton } from '../../components/PrimaryButton';
import { TimeFormatSelector } from '../../components/TimeFormatSelector';
import { TimeFormat } from '../../models/types';
import { useAppState } from '../../state/AppContext';
import { colors, radii, spacing, typography } from '../../theme/tokens';
import {
  hasValidationErrors,
  ProfileValidationErrors,
  validateProfileInput,
} from '../../utils/validation';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'ProfileSetup'>;

export function ProfileSetupScreen({ navigation }: Props) {
  const { profile, settings, saveProfile, updateSettings } = useAppState();

  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [phoneNumber, setPhoneNumber] = useState(profile?.phoneNumber ?? '');
  const [emergencyContactName, setEmergencyContactName] = useState(
    profile?.emergencyContactName ?? ''
  );
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(
    profile?.emergencyContactPhone ?? ''
  );
  const [timeFormat, setTimeFormat] = useState<TimeFormat>(settings.timeFormat);
  const [errors, setErrors] = useState<ProfileValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const clearFieldError = (field: keyof ProfileValidationErrors) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleContinue = async () => {
    setSubmitError(null);
    const input = {
      fullName,
      phoneNumber,
      emergencyContactName,
      emergencyContactPhone,
    };

    const validationErrors = validateProfileInput(input);
    if (hasValidationErrors(validationErrors)) {
      setErrors(validationErrors);
      return;
    }

    setSaving(true);
    try {
      await Promise.all([saveProfile(input), updateSettings({ timeFormat })]);
      navigation.navigate('ReminderPermission');
    } catch {
      setSubmitError('Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.content}>
            <Text style={styles.stepLabel}>Step 1 of 2</Text>
            <Text style={styles.title} accessibilityRole="header">
              Set up your profile
            </Text>
            <Text style={styles.subtitle}>
              Enter your details and one emergency contact. All four fields are required.
            </Text>

            {submitError ? (
              <View style={styles.bannerError} accessibilityLiveRegion="polite">
                <MaterialIcons name="error-outline" size={22} color={colors.danger} />
                <Text style={styles.bannerErrorText}>{submitError}</Text>
              </View>
            ) : null}

            <View style={styles.sectionCard}>
              <Text style={styles.sectionHeading}>Your Information</Text>
              <FormField
                label="Full Name"
                required
                value={fullName}
                onChangeText={(text) => {
                  setFullName(text);
                  clearFieldError('fullName');
                }}
                placeholder="e.g., Mary Johnson"
                autoComplete="name"
                textContentType="name"
                error={errors.fullName}
              />

              <FormField
                label="Your Phone Number"
                required
                value={phoneNumber}
                onChangeText={(text) => {
                  setPhoneNumber(text);
                  clearFieldError('phoneNumber');
                }}
                placeholder="+1 555-234-5678"
                helperText="Include country code starting with + (for example, +1)."
                keyboardType="phone-pad"
                autoCapitalize="none"
                autoComplete="tel"
                textContentType="telephoneNumber"
                error={errors.phoneNumber}
              />
            </View>

            <View style={styles.sectionCard}>
              <Text style={styles.sectionHeading}>Emergency Contact</Text>
              <FormField
                label="Emergency Contact Name"
                required
                value={emergencyContactName}
                onChangeText={(text) => {
                  setEmergencyContactName(text);
                  clearFieldError('emergencyContactName');
                }}
                placeholder="e.g., David Johnson"
                error={errors.emergencyContactName}
              />

              <FormField
                label="Emergency Contact Phone"
                required
                value={emergencyContactPhone}
                onChangeText={(text) => {
                  setEmergencyContactPhone(text);
                  clearFieldError('emergencyContactPhone');
                }}
                placeholder="+1 555-987-6543"
                helperText="Used when you tap Call Emergency Contact on the SOS screen."
                keyboardType="phone-pad"
                autoCapitalize="none"
                returnKeyType="done"
                error={errors.emergencyContactPhone}
              />
            </View>

            <View style={styles.sectionCard}>
              <Text style={styles.sectionHeading}>Preferred Time Format</Text>
              <Text style={styles.helperText}>
                Choose how you prefer to enter and view medication reminder times.
              </Text>
              <View style={styles.timeFormatWrap}>
                <TimeFormatSelector value={timeFormat} onChange={setTimeFormat} />
              </View>
            </View>

            <PrimaryButton
              label="Save & Continue"
              icon="arrow-forward"
              onPress={handleContinue}
              loading={saving}
              accessibilityHint="Validates and saves your profile, then opens reminder settings"
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  content: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  stepLabel: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: typography.title,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.body,
    color: colors.textSecondary,
    lineHeight: 26,
    marginBottom: spacing.lg,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    paddingBottom: spacing.xs,
    marginBottom: spacing.lg,
  },
  sectionHeading: {
    fontSize: typography.heading,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  helperText: {
    fontSize: typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 22,
  },
  timeFormatWrap: {
    marginBottom: spacing.md,
  },
  bannerError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerBorder,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  bannerErrorText: {
    flex: 1,
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.danger,
  },
});
