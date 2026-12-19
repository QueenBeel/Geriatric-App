import React, { useLayoutEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MainStackParamList } from '../../navigation/types';
import { FormField } from '../../components/FormField';
import { PrimaryButton } from '../../components/PrimaryButton';
import {
  CommonMedicationOption,
  searchCommonMedications,
} from '../../data/commonMedications';
import { Weekday } from '../../models/types';
import { useAppState } from '../../state/AppContext';
import { colors, radii, spacing, touchTargets, typography } from '../../theme/tokens';
import {
  ALL_WEEKDAYS,
  formatTimeForDisplay,
  getTodayDateString,
  hasMedicationValidationErrors,
  MedicationValidationErrors,
  parseCustomTimeInput,
  validateMedicationInput,
  WEEKDAY_LABELS,
} from '../../utils/medicationValidation';

type Props = NativeStackScreenProps<MainStackParamList, 'MedicationForm'>;

const PRESET_TIMES = ['08:00', '12:00', '18:00', '21:00'] as const;

export function MedicationFormScreen({ route, navigation }: Props) {
  const medicationId = route.params?.medicationId;
  const isEditing = Boolean(medicationId);

  const { medications, settings, getScheduleForMedication, addMedication, updateMedication } =
    useAppState();
  const timeFormat = settings.timeFormat;

  const existingMed = medicationId
    ? medications.find((m) => m.id === medicationId)
    : undefined;
  const existingSchedule = medicationId
    ? getScheduleForMedication(medicationId)
    : undefined;

  const [name, setName] = useState(existingMed?.name ?? '');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [autofillHint, setAutofillHint] = useState<string | null>(null);
  const [strength, setStrength] = useState(existingMed?.strength ?? '');
  const [amountPerDose, setAmountPerDose] = useState(existingMed?.amountPerDose ?? '');
  const [instructions, setInstructions] = useState(existingMed?.instructions ?? '');
  const [weekdays, setWeekdays] = useState<Weekday[]>(
    existingSchedule?.weekdays ?? [...ALL_WEEKDAYS]
  );
  const [localTimes, setLocalTimes] = useState<string[]>(
    existingSchedule?.localTimes ?? ['08:00']
  );
  const [customTimeInput, setCustomTimeInput] = useState('');
  const [customMeridiem, setCustomMeridiem] = useState<'AM' | 'PM'>('AM');
  const [customTimeError, setCustomTimeError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(
    existingSchedule?.startDate ?? getTodayDateString()
  );
  const [endDate, setEndDate] = useState(existingSchedule?.endDate ?? '');
  const [reminderNote, setReminderNote] = useState(
    existingSchedule?.reminderNote ?? ''
  );
  const [errors, setErrors] = useState<MedicationValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: isEditing ? 'Edit Medication' : 'Add Medication',
    });
  }, [navigation, isEditing]);

  const clearFieldError = (field: keyof MedicationValidationErrors) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const suggestions = useMemo(
    () => (showSuggestions ? searchCommonMedications(name, 6) : []),
    [name, showSuggestions]
  );

  const handleSelectSuggestion = (option: CommonMedicationOption) => {
    setName(option.name);
    clearFieldError('name');

    if (!strength.trim()) {
      setStrength(option.commonStrength);
      clearFieldError('strength');
    }
    if (!amountPerDose.trim()) {
      setAmountPerDose(option.commonAmountPerDose);
      clearFieldError('amountPerDose');
    }

    setShowSuggestions(false);
    setAutofillHint(
      `Selected ${option.name}. Please verify strength and dose against your prescription label.`
    );
  };

  const isEveryDay = weekdays.length === 7;

  const toggleEveryDay = () => {
    setWeekdays(isEveryDay ? [] : [...ALL_WEEKDAYS]);
    clearFieldError('weekdays');
  };

  const toggleWeekday = (day: Weekday) => {
    setWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b)
    );
    clearFieldError('weekdays');
  };

  const togglePresetTime = (time: string) => {
    setCustomTimeError(null);
    setLocalTimes((prev) =>
      prev.includes(time) ? prev.filter((t) => t !== time) : [...prev, time].sort()
    );
    clearFieldError('localTimes');
  };

  const handleAddCustomTime = () => {
    setCustomTimeError(null);
    const normalized = parseCustomTimeInput(customTimeInput, timeFormat, customMeridiem);
    if (!normalized) {
      setCustomTimeError(
        timeFormat === '24h'
          ? 'Enter a valid 24-hour time like 09:30 or 14:15.'
          : 'Enter a valid 12-hour time like 9:30 or 2:15 and choose AM or PM.'
      );
      return;
    }
    if (localTimes.includes(normalized)) {
      setCustomTimeError(
        `${formatTimeForDisplay(normalized, timeFormat)} is already added.`
      );
      return;
    }
    setLocalTimes((prev) => [...prev, normalized].sort());
    setCustomTimeInput('');
    clearFieldError('localTimes');
  };

  const handleRemoveTime = (time: string) => {
    setLocalTimes((prev) => prev.filter((t) => t !== time));
  };

  const handleSave = async () => {
    setSubmitError(null);
    const input = {
      name,
      strength,
      amountPerDose,
      instructions,
      weekdays,
      localTimes,
      startDate,
      endDate,
      reminderNote,
    };

    const validationErrors = validateMedicationInput(input);
    if (hasMedicationValidationErrors(validationErrors)) {
      setErrors(validationErrors);
      return;
    }

    setSaving(true);
    try {
      if (isEditing && medicationId) {
        await updateMedication(medicationId, input);
      } else {
        await addMedication(input);
      }
      navigation.goBack();
    } catch {
      setSubmitError('Could not save this medication. Please try again.');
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
            {submitError ? (
              <View style={styles.bannerError} accessibilityLiveRegion="polite">
                <MaterialIcons name="error-outline" size={22} color={colors.danger} />
                <Text style={styles.bannerErrorText}>{submitError}</Text>
              </View>
            ) : null}

            {/* Medication details */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionHeading}>Medication Details</Text>

              <FormField
                label="Medication Name"
                required
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  setShowSuggestions(text.trim().length > 0);
                  if (autofillHint) setAutofillHint(null);
                  clearFieldError('name');
                }}
                placeholder="Start typing (e.g., Lisinopril, Metformin...)"
                helperText="Type to see common medications you can tap to autofill."
                error={errors.name}
              />

              {suggestions.length > 0 ? (
                <View style={styles.suggestionsBox} accessibilityRole="list">
                  <View style={styles.suggestionsHeader}>
                    <Text style={styles.suggestionsHeaderText}>
                      Common Medications
                    </Text>
                    <Pressable
                      onPress={() => setShowSuggestions(false)}
                      accessibilityRole="button"
                      accessibilityLabel="Hide medication suggestions"
                      hitSlop={8}
                    >
                      <Text style={styles.dismissSuggestionsText}>Hide</Text>
                    </Pressable>
                  </View>

                  {suggestions.map((option, index) => (
                    <Pressable
                      key={option.name}
                      onPress={() => handleSelectSuggestion(option)}
                      accessibilityRole="button"
                      accessibilityLabel={`Select ${option.name}${option.brandName ? `, brand name ${option.brandName}` : ''}`}
                      accessibilityHint="Autofills the medication name and common strength"
                      style={({ pressed }) => [
                        styles.suggestionRow,
                        index > 0 && styles.suggestionDivider,
                        pressed && styles.suggestionRowPressed,
                      ]}
                    >
                      <MaterialIcons
                        name="medication"
                        size={22}
                        color={colors.primary}
                      />
                      <View style={styles.suggestionTextWrap}>
                        <Text style={styles.suggestionName}>
                          {option.name}
                          {option.brandName ? (
                            <Text style={styles.suggestionBrand}>
                              {' '}
                              ({option.brandName})
                            </Text>
                          ) : null}
                        </Text>
                        <Text style={styles.suggestionMeta}>
                          Common: {option.commonStrength} · {option.commonAmountPerDose}
                        </Text>
                      </View>
                      <MaterialIcons
                        name="north-west"
                        size={20}
                        color={colors.textSecondary}
                      />
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {autofillHint ? (
                <View style={styles.autofillBanner} accessibilityLiveRegion="polite">
                  <MaterialIcons name="info-outline" size={20} color={colors.primary} />
                  <Text style={styles.autofillBannerText}>{autofillHint}</Text>
                </View>
              ) : null}

              <FormField
                label="Strength"
                required
                value={strength}
                onChangeText={(text) => {
                  setStrength(text);
                  clearFieldError('strength');
                }}
                placeholder="e.g., 10 mg"
                autoCapitalize="none"
                error={errors.strength}
              />

              <FormField
                label="Amount per Dose"
                required
                value={amountPerDose}
                onChangeText={(text) => {
                  setAmountPerDose(text);
                  clearFieldError('amountPerDose');
                }}
                placeholder="e.g., 1 tablet"
                autoCapitalize="none"
                error={errors.amountPerDose}
              />

              <FormField
                label="Instructions (Optional)"
                value={instructions}
                onChangeText={setInstructions}
                placeholder="e.g., Take with food and a glass of water"
                autoCapitalize="sentences"
              />
            </View>

            {/* Schedule days */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionHeading}>Days of the Week *</Text>
              <Text style={styles.helperText}>
                Choose “Every day” or select specific days.
              </Text>

              <Pressable
                onPress={toggleEveryDay}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isEveryDay }}
                style={[styles.everyDayChip, isEveryDay && styles.chipSelected]}
              >
                <MaterialIcons
                  name={isEveryDay ? 'check-box' : 'check-box-outline-blank'}
                  size={24}
                  color={isEveryDay ? colors.textOnPrimary : colors.primary}
                />
                <Text
                  style={[styles.everyDayText, isEveryDay && styles.chipTextSelected]}
                >
                  Every day
                </Text>
              </Pressable>

              <View style={styles.weekdayGrid}>
                {ALL_WEEKDAYS.map((day) => {
                  const selected = weekdays.includes(day);
                  return (
                    <Pressable
                      key={day}
                      onPress={() => toggleWeekday(day)}
                      accessibilityRole="checkbox"
                      accessibilityLabel={WEEKDAY_LABELS[day].full}
                      accessibilityState={{ checked: selected }}
                      style={[styles.dayChip, selected && styles.chipSelected]}
                    >
                      <Text style={[styles.dayChipText, selected && styles.chipTextSelected]}>
                        {WEEKDAY_LABELS[day].short}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {errors.weekdays ? (
                <View style={styles.errorRow} accessibilityLiveRegion="polite">
                  <MaterialIcons name="error-outline" size={20} color={colors.danger} />
                  <Text style={styles.errorText}>{errors.weekdays}</Text>
                </View>
              ) : null}
            </View>

            {/* Reminder times */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionHeading}>Reminder Times *</Text>
              <Text style={styles.helperText}>
                {timeFormat === '24h'
                  ? 'Tap common times or enter a custom 24-hour time (for example, 14:30).'
                  : 'Tap common times or enter a custom 12-hour time (for example, 2:30) and choose AM or PM.'}
              </Text>

              <View style={styles.presetRow}>
                {PRESET_TIMES.map((time) => {
                  const selected = localTimes.includes(time);
                  return (
                    <Pressable
                      key={time}
                      onPress={() => togglePresetTime(time)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: selected }}
                      style={[styles.presetChip, selected && styles.chipSelected]}
                    >
                      <MaterialIcons
                        name={selected ? 'check' : 'add'}
                        size={18}
                        color={selected ? colors.textOnPrimary : colors.primary}
                      />
                      <Text
                        style={[styles.presetChipText, selected && styles.chipTextSelected]}
                      >
                        {formatTimeForDisplay(time, timeFormat)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.customTimeRow}>
                <TextInput
                  value={customTimeInput}
                  onChangeText={(text) => {
                    setCustomTimeInput(text);
                    if (customTimeError) setCustomTimeError(null);
                  }}
                  placeholder={timeFormat === '24h' ? 'e.g., 14:30' : 'e.g., 2:30'}
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numbers-and-punctuation"
                  autoCapitalize="none"
                  accessibilityLabel={
                    timeFormat === '24h'
                      ? 'Custom reminder time in 24-hour format'
                      : 'Custom reminder time in 12-hour format'
                  }
                  style={styles.customTimeInput}
                />

                {timeFormat === '12h' ? (
                  <View style={styles.meridiemGroup} accessibilityRole="radiogroup">
                    {(['AM', 'PM'] as const).map((period) => {
                      const active = customMeridiem === period;
                      return (
                        <Pressable
                          key={period}
                          onPress={() => setCustomMeridiem(period)}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: active }}
                          style={[
                            styles.meridiemBtn,
                            active && styles.meridiemBtnActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.meridiemText,
                              active && styles.meridiemTextActive,
                            ]}
                          >
                            {period}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}

                <PrimaryButton
                  label="Add"
                  icon="add"
                  variant="secondary"
                  onPress={handleAddCustomTime}
                  style={styles.addTimeBtn}
                />
              </View>

              {customTimeError ? (
                <View style={styles.errorRow} accessibilityLiveRegion="polite">
                  <MaterialIcons name="error-outline" size={20} color={colors.danger} />
                  <Text style={styles.errorText}>{customTimeError}</Text>
                </View>
              ) : null}

              {localTimes.length > 0 ? (
                <View style={styles.selectedTimesBox}>
                  <Text style={styles.selectedTimesLabel}>Selected times:</Text>
                  <View style={styles.selectedTimesList}>
                    {localTimes.map((time) => (
                      <View key={time} style={styles.selectedTimePill}>
                        <Text style={styles.selectedTimeText}>
                          {formatTimeForDisplay(time, timeFormat)}
                        </Text>
                        <Pressable
                          onPress={() => handleRemoveTime(time)}
                          accessibilityRole="button"
                          accessibilityLabel={`Remove ${formatTimeForDisplay(time, timeFormat)}`}
                          hitSlop={8}
                          style={styles.removeTimeBtn}
                        >
                          <MaterialIcons name="close" size={20} color={colors.danger} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              {errors.localTimes ? (
                <View style={styles.errorRow} accessibilityLiveRegion="polite">
                  <MaterialIcons name="error-outline" size={20} color={colors.danger} />
                  <Text style={styles.errorText}>{errors.localTimes}</Text>
                </View>
              ) : null}
            </View>

            {/* Dates & custom reminder note */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionHeading}>Dates & Reminder Note</Text>

              <FormField
                label="Start Date"
                required
                value={startDate}
                onChangeText={(text) => {
                  setStartDate(text);
                  clearFieldError('startDate');
                }}
                placeholder="YYYY-MM-DD"
                helperText="Format: YYYY-MM-DD (defaults to today)."
                autoCapitalize="none"
                error={errors.startDate}
              />

              <FormField
                label="End Date (Optional)"
                value={endDate}
                onChangeText={(text) => {
                  setEndDate(text);
                  clearFieldError('endDate');
                }}
                placeholder="YYYY-MM-DD"
                helperText="Leave blank for an ongoing medication."
                autoCapitalize="none"
                error={errors.endDate}
              />

              <FormField
                label="Custom Reminder Note (Optional)"
                value={reminderNote}
                onChangeText={setReminderNote}
                placeholder="e.g., Take after breakfast"
                helperText="Shown directly under your medication reminders."
                autoCapitalize="sentences"
                returnKeyType="done"
              />
            </View>

            <PrimaryButton
              label={isEditing ? 'Save Medication Changes' : 'Save Medication'}
              icon="save"
              onPress={handleSave}
              loading={saving}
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
    maxWidth: 560,
    alignSelf: 'center',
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
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  sectionHeading: {
    fontSize: typography.heading,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  helperText: {
    fontSize: typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 22,
  },
  everyDayChip: {
    minHeight: touchTargets.min,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
  },
  everyDayText: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.primary,
  },
  weekdayGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  dayChip: {
    minWidth: 64,
    minHeight: touchTargets.min,
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  dayChipText: {
    fontSize: typography.label,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipTextSelected: {
    color: colors.textOnPrimary,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  presetChip: {
    minHeight: touchTargets.min,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
  },
  presetChipText: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.primary,
  },
  customTimeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  customTimeInput: {
    flex: 1,
    minWidth: 120,
    minHeight: touchTargets.primaryButton,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    fontSize: typography.body,
    color: colors.textPrimary,
  },
  meridiemGroup: {
    flexDirection: 'row',
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: colors.primary,
    overflow: 'hidden',
  },
  meridiemBtn: {
    minWidth: 52,
    minHeight: touchTargets.primaryButton - 4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.surface,
  },
  meridiemBtnActive: {
    backgroundColor: colors.primary,
  },
  meridiemText: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.primary,
  },
  meridiemTextActive: {
    color: colors.textOnPrimary,
  },
  addTimeBtn: {
    minWidth: 96,
  },
  selectedTimesBox: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
  },
  selectedTimesLabel: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  selectedTimesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  selectedTimePill: {
    minHeight: touchTargets.min,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primarySoft,
    borderRadius: radii.md,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
  },
  selectedTimeText: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  removeTimeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  errorText: {
    flex: 1,
    fontSize: typography.caption,
    fontWeight: '600',
    color: colors.danger,
    lineHeight: 22,
  },
  suggestionsBox: {
    marginTop: -spacing.sm,
    marginBottom: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: colors.primary,
    overflow: 'hidden',
  },
  suggestionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  suggestionsHeaderText: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.primary,
  },
  dismissSuggestionsText: {
    fontSize: typography.caption,
    fontWeight: '700',
    color: colors.primary,
    textDecorationLine: 'underline',
  },
  suggestionRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },
  suggestionRowPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  suggestionDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.surfaceMuted,
  },
  suggestionTextWrap: {
    flex: 1,
  },
  suggestionName: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  suggestionBrand: {
    fontWeight: '500',
    color: colors.textSecondary,
  },
  suggestionMeta: {
    fontSize: typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  autofillBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.primarySoft,
    borderRadius: radii.md,
    padding: spacing.sm,
    marginTop: -spacing.sm,
    marginBottom: spacing.lg,
  },
  autofillBannerText: {
    flex: 1,
    fontSize: typography.caption,
    color: colors.textPrimary,
    lineHeight: 22,
  },
});
