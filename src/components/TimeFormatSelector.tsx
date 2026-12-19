import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { TimeFormat } from '../models/types';
import { colors, radii, spacing, touchTargets, typography } from '../theme/tokens';

interface TimeFormatSelectorProps {
  value: TimeFormat;
  onChange: (value: TimeFormat) => void;
}

const OPTIONS: Array<{
  value: TimeFormat;
  title: string;
  example: string;
}> = [
  { value: '12h', title: '12-hour (AM / PM)', example: 'e.g., 8:00 AM, 6:00 PM' },
  { value: '24h', title: '24-hour', example: 'e.g., 08:00, 18:00' },
];

export function TimeFormatSelector({ value, onChange }: TimeFormatSelectorProps) {
  return (
    <View style={styles.container} accessibilityRole="radiogroup">
      {OPTIONS.map((option) => {
        const selected = value === option.value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={`${option.title}, ${option.example}`}
            style={({ pressed }) => [
              styles.optionCard,
              selected && styles.optionSelected,
              pressed && !selected && styles.optionPressed,
            ]}
          >
            <MaterialIcons
              name={selected ? 'radio-button-checked' : 'radio-button-unchecked'}
              size={24}
              color={selected ? colors.textOnPrimary : colors.primary}
            />
            <View style={styles.textWrap}>
              <Text style={[styles.title, selected && styles.textSelected]}>
                {option.title}
              </Text>
              <Text style={[styles.example, selected && styles.exampleSelected]}>
                {option.example}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  optionCard: {
    minHeight: touchTargets.primaryButton,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  optionSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  optionPressed: {
    backgroundColor: colors.surfaceMuted,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  example: {
    fontSize: typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  textSelected: {
    color: colors.textOnPrimary,
  },
  exampleSelected: {
    color: colors.primarySoft,
  },
});
