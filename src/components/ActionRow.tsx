import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, radii, spacing, touchTargets, typography } from '../theme/tokens';

interface ActionRowProps {
  title: string;
  subtitle: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  onPress: () => void;
  variant?: 'default' | 'danger';
  accessibilityHint?: string;
}

export function ActionRow({
  title,
  subtitle,
  icon,
  onPress,
  variant = 'default',
  accessibilityHint,
}: ActionRowProps) {
  const isDanger = variant === 'danger';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [
        styles.card,
        isDanger ? styles.dangerCard : styles.defaultCard,
        pressed && (isDanger ? styles.dangerPressed : styles.defaultPressed),
      ]}
    >
      <View
        style={[
          styles.iconBadge,
          isDanger ? styles.dangerIconBadge : styles.defaultIconBadge,
        ]}
      >
        <MaterialIcons
          name={icon}
          size={30}
          color={isDanger ? colors.textOnDanger : colors.primary}
        />
      </View>

      <View style={styles.textContainer}>
        <Text style={[styles.title, isDanger && styles.dangerTitle]}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>

      <MaterialIcons
        name="chevron-right"
        size={28}
        color={isDanger ? colors.danger : colors.textSecondary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: touchTargets.actionRow,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.lg,
    borderWidth: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.md,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  defaultCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  defaultPressed: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.primary,
  },
  dangerCard: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerBorder,
  },
  dangerPressed: {
    backgroundColor: '#FECACA',
    borderColor: colors.danger,
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  defaultIconBadge: {
    backgroundColor: colors.primarySoft,
  },
  dangerIconBadge: {
    backgroundColor: colors.danger,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: typography.heading,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  dangerTitle: {
    color: colors.danger,
  },
  subtitle: {
    fontSize: typography.caption,
    color: colors.textSecondary,
    lineHeight: 22,
  },
});
