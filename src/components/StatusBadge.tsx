import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { DoseStatus } from '../models/types';
import { colors, radii, spacing, typography } from '../theme/tokens';

interface StatusBadgeProps {
  status: DoseStatus;
}

const STATUS_CONFIG: Record<
  DoseStatus,
  {
    label: string;
    icon: keyof typeof MaterialIcons.glyphMap;
    bg: string;
    fg: string;
    border: string;
  }
> = {
  taken: {
    label: 'Taken',
    icon: 'check-circle',
    bg: colors.successSoft,
    fg: colors.success,
    border: '#86EFAC',
  },
  due: {
    label: 'Due Now',
    icon: 'notifications-active',
    bg: colors.primarySoft,
    fg: colors.primary,
    border: '#5EEAD4',
  },
  overdue: {
    label: 'Overdue · Not Recorded',
    icon: 'schedule',
    bg: colors.warningSoft,
    fg: colors.warning,
    border: '#FCD34D',
  },
  upcoming: {
    label: 'Upcoming',
    icon: 'event',
    bg: colors.infoSoft,
    fg: colors.info,
    border: '#93C5FD',
  },
  skipped: {
    label: 'Skipped',
    icon: 'remove-circle-outline',
    bg: colors.surfaceMuted,
    fg: colors.textSecondary,
    border: colors.border,
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const cfg = STATUS_CONFIG[status];

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: cfg.bg, borderColor: cfg.border },
      ]}
      accessibilityLabel={`Status: ${cfg.label}`}
    >
      <MaterialIcons name={cfg.icon} size={18} color={cfg.fg} />
      <Text style={[styles.label, { color: cfg.fg }]}>{cfg.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  label: {
    fontSize: typography.caption - 1,
    fontWeight: '700',
  },
});
