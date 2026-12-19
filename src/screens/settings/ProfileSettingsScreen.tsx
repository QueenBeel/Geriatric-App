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

export function ProfileSettingsScreen() {
  const { profile, settings, saveProfile, updateSettings, deleteAllData } = useAppState();

  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [phoneNumber, setPhoneNumber] = useState(profile?.phoneNumber ?? '');
  const [emergencyContactName, setEmergencyContactName] = useState(
    profile?.emergencyContactName ?? ''
  );
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(
    profile?.emergencyContactPhone ?? ''
  );
  const [errors, setErrors] = useState<ProfileValidationErrors>({});
  const [saving, setSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const clearFieldError = (field: keyof ProfileValidationErrors) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSave = async () => {
    setStatusBanner(null);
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
      await saveProfile(input);
      setStatusBanner({
        type: 'success',
        text: 'Your profile changes have been saved.',
      });
    } catch {
      setStatusBanner({
        type: 'error',
        text: 'Could not save your changes. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteAllData();
    } catch {
      setStatusBanner({
        type: 'error',
        text: 'Could not delete your data. Please try again.',
      });
      setDeleting(false);
      setConfirmingDelete(false);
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
            {statusBanner ? (
              <View
                style={[
                  styles.banner,
                  statusBanner.type === 'success' ? styles.bannerSuccess : styles.bannerError,
                ]}
                accessibilityLiveRegion="polite"
              >
                <MaterialIcons
                  name={statusBanner.type === 'success' ? 'check-circle' : 'error-outline'}
                  size={22}
                  color={statusBanner.type === 'success' ? colors.success : colors.danger}
                />
                <Text
                  style={[
                    styles.bannerText,
                    {
                      color:
                        statusBanner.type === 'success' ? colors.success : colors.danger,
                    },
                  ]}
                >
                  {statusBanner.text}
                </Text>
              </View>
            ) : null}

            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Profile & Emergency Contact</Text>

              <FormField
                label="Full Name"
                required
                value={fullName}
                onChangeText={(text) => {
                  setFullName(text);
                  clearFieldError('fullName');
                }}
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
                keyboardType="phone-pad"
                autoCapitalize="none"
                error={errors.phoneNumber}
              />

              <FormField
                label="Emergency Contact Name"
                required
                value={emergencyContactName}
                onChangeText={(text) => {
                  setEmergencyContactName(text);
                  clearFieldError('emergencyContactName');
                }}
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
                keyboardType="phone-pad"
                autoCapitalize="none"
                returnKeyType="done"
                error={errors.emergencyContactPhone}
              />

              <PrimaryButton
                label="Save Changes"
                icon="save"
                onPress={handleSave}
                loading={saving}
              />
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionHeading}>Preferences</Text>
              <Text style={styles.infoText}>
                Medication Reminders:{' '}
                <Text style={styles.infoBold}>
                  {settings.remindersEnabled ? 'Enabled' : 'Not enabled yet'}
                </Text>
              </Text>

              <View style={styles.timeFormatBlock}>
                <Text style={styles.subHeading}>Time Format</Text>
                <TimeFormatSelector
                  value={settings.timeFormat}
                  onChange={(next: TimeFormat) => {
                    void updateSettings({ timeFormat: next });
                  }}
                />
              </View>
            </View>

            <View style={styles.dangerCard}>
              <Text style={styles.dangerHeading}>Delete All My Data</Text>
              <Text style={styles.dangerDescription}>
                Removes your profile and saved preferences from this device and returns to the Welcome screen.
              </Text>

              {confirmingDelete ? (
                <View style={styles.confirmBox}>
                  <Text style={styles.confirmPrompt}>
                    Are you sure you want to delete all saved data? This cannot be undone.
                  </Text>
                  <PrimaryButton
                    label="Yes, Delete All Data"
                    icon="delete-forever"
                    variant="danger"
                    onPress={handleConfirmDelete}
                    loading={deleting}
                  />
                  <PrimaryButton
                    label="Cancel"
                    variant="secondary"
                    onPress={() => setConfirmingDelete(false)}
                    disabled={deleting}
                  />
                </View>
              ) : (
                <PrimaryButton
                  label="Delete All My Data"
                  icon="delete-outline"
                  variant="danger"
                  onPress={() => setConfirmingDelete(true)}
                />
              )}
            </View>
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
    gap: spacing.lg,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  bannerSuccess: {
    backgroundColor: colors.successSoft,
    borderColor: colors.success,
  },
  bannerError: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerBorder,
  },
  bannerText: {
    flex: 1,
    fontSize: typography.caption,
    fontWeight: '700',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  sectionHeading: {
    fontSize: typography.heading,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  infoText: {
    fontSize: typography.body,
    color: colors.textSecondary,
    lineHeight: 26,
  },
  infoBold: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  timeFormatBlock: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  subHeading: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.textPrimary,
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
  confirmBox: {
    gap: spacing.sm,
  },
  confirmPrompt: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.danger,
    marginBottom: spacing.xs,
    lineHeight: 24,
  },
});
