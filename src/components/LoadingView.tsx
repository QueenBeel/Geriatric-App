import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/tokens';
import { PrimaryButton } from './PrimaryButton';

interface LoadingViewProps {
  message?: string;
  error?: string | null;
  onRetry?: () => void;
}

export function LoadingView({
  message = 'Loading your profile...',
  error,
  onRetry,
}: LoadingViewProps) {
  return (
    <View style={styles.container} accessibilityLiveRegion="polite">
      {error ? (
        <View style={styles.card}>
          <MaterialIcons name="error-outline" size={44} color={colors.danger} />
          <Text style={styles.errorTitle}>Unable to open your data</Text>
          <Text style={styles.message}>{error}</Text>
          {onRetry ? (
            <PrimaryButton
              label="Try Again"
              icon="refresh"
              onPress={onRetry}
              style={styles.retryButton}
            />
          ) : null}
        </View>
      ) : (
        <View style={styles.card}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.message}>{message}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    gap: spacing.md,
  },
  errorTitle: {
    fontSize: typography.title,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  message: {
    fontSize: typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 26,
  },
  retryButton: {
    width: '100%',
    marginTop: spacing.sm,
  },
});
