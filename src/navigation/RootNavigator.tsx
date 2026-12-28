import React, { useEffect, useRef } from 'react';
import {
  createNavigationContainerRef,
  NavigationContainer,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { LoadingView } from '../components/LoadingView';
import { useAppState } from '../state/AppContext';
import { subscribeToNotificationResponses } from '../services/notifications/notificationService';
import { colors, typography } from '../theme/tokens';
import { MainStackParamList, OnboardingStackParamList } from './types';
import { WelcomeScreen } from '../screens/onboarding/WelcomeScreen';
import { ProfileSetupScreen } from '../screens/onboarding/ProfileSetupScreen';
import { ReminderPermissionScreen } from '../screens/onboarding/ReminderPermissionScreen';
import { HomeScreen } from '../screens/home/HomeScreen';
import { FeaturePlaceholderScreen } from '../screens/home/FeaturePlaceholderScreen';
import { ProfileSettingsScreen } from '../screens/settings/ProfileSettingsScreen';
import { EmergencyHelpScreen } from '../screens/emergency/EmergencyHelpScreen';
import { MedicationListScreen } from '../screens/medications/MedicationListScreen';
import { MedicationFormScreen } from '../screens/medications/MedicationFormScreen';
import { MedicationDetailsScreen } from '../screens/medications/MedicationDetailsScreen';
import { RemindersScreen } from '../screens/reminders/RemindersScreen';
import { DoseSelectionScreen } from '../screens/reminders/DoseSelectionScreen';
import { DoseDetailsScreen } from '../screens/reminders/DoseDetailsScreen';
import { DoseHistoryScreen } from '../screens/reminders/DoseHistoryScreen';

const OnboardingStack = createNativeStackNavigator<OnboardingStackParamList>();
const MainStack = createNativeStackNavigator<MainStackParamList>();
const navigationRef = createNavigationContainerRef<MainStackParamList>();

const sharedScreenOptions = {
  headerStyle: {
    backgroundColor: colors.surface,
  },
  headerTintColor: colors.textPrimary,
  headerTitleStyle: {
    fontSize: typography.heading,
    fontWeight: '700' as const,
  },
  contentStyle: {
    backgroundColor: colors.background,
  },
};

function OnboardingNavigator() {
  return (
    <OnboardingStack.Navigator screenOptions={sharedScreenOptions}>
      <OnboardingStack.Screen
        name="Welcome"
        component={WelcomeScreen}
        options={{ headerShown: false }}
      />
      <OnboardingStack.Screen
        name="ProfileSetup"
        component={ProfileSetupScreen}
        options={{ title: 'Profile Setup' }}
      />
      <OnboardingStack.Screen
        name="ReminderPermission"
        component={ReminderPermissionScreen}
        options={{ title: 'Reminders' }}
      />
    </OnboardingStack.Navigator>
  );
}

function MainNavigator() {
  return (
    <MainStack.Navigator screenOptions={sharedScreenOptions}>
      <MainStack.Screen
        name="Home"
        component={HomeScreen}
        options={{ headerShown: false }}
      />
      <MainStack.Screen
        name="ProfileSettings"
        component={ProfileSettingsScreen}
        options={{ title: 'Profile & Settings' }}
      />
      <MainStack.Screen
        name="EmergencyHelp"
        component={EmergencyHelpScreen}
        options={{ title: 'Emergency Help' }}
      />
      <MainStack.Screen
        name="MedicationList"
        component={MedicationListScreen}
        options={{ title: 'Manage Medications' }}
      />
      <MainStack.Screen
        name="MedicationForm"
        component={MedicationFormScreen}
        options={{ title: 'Add Medication' }}
      />
      <MainStack.Screen
        name="MedicationDetails"
        component={MedicationDetailsScreen}
        options={{ title: 'Medication Details' }}
      />
      <MainStack.Screen
        name="Reminders"
        component={RemindersScreen}
        options={{ title: 'Medication Reminders' }}
      />
      <MainStack.Screen
        name="DoseSelection"
        component={DoseSelectionScreen}
        options={{ title: 'Mark as Taken' }}
      />
      <MainStack.Screen
        name="DoseDetails"
        component={DoseDetailsScreen}
        options={{ title: 'Dose Details' }}
      />
      <MainStack.Screen
        name="DoseHistory"
        component={DoseHistoryScreen}
        options={{ title: 'Medication Log' }}
      />
      <MainStack.Screen
        name="FeaturePlaceholder"
        component={FeaturePlaceholderScreen}
        options={({ route }) => ({ title: route.params.title })}
      />
    </MainStack.Navigator>
  );
}

export function RootNavigator() {
  const { status, error, isOnboarded, reload, recordDoseAction, snoozeDose } =
    useAppState();
  const pendingOccurrenceIdRef = useRef<string | null>(null);

  const navigateToDose = (occurrenceId: string) => {
    if (navigationRef.isReady()) {
      navigationRef.navigate('DoseDetails', { occurrenceId });
    } else {
      pendingOccurrenceIdRef.current = occurrenceId;
    }
  };

  useEffect(() => {
    if (status !== 'ready' || !isOnboarded) return;

    const unsubscribe = subscribeToNotificationResponses({
      onOpenDose: (occurrenceId) => {
        navigateToDose(occurrenceId);
      },
      onMarkTaken: async (occurrenceId) => {
        await recordDoseAction(occurrenceId, 'taken');
      },
      onSnooze: async (occurrenceId) => {
        await snoozeDose(occurrenceId, 10);
      },
      onSkip: async (occurrenceId) => {
        await recordDoseAction(occurrenceId, 'skipped');
      },
    });

    return unsubscribe;
  }, [status, isOnboarded, recordDoseAction, snoozeDose]);

  // Wait for storage initialization before deciding which flow to show
  // so returning users never see an onboarding flash.
  if (status === 'loading') {
    return <LoadingView message="Loading your profile..." />;
  }

  if (status === 'error') {
    return <LoadingView error={error} onRetry={reload} />;
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => {
        if (pendingOccurrenceIdRef.current && isOnboarded) {
          const targetId = pendingOccurrenceIdRef.current;
          pendingOccurrenceIdRef.current = null;
          navigationRef.navigate('DoseDetails', { occurrenceId: targetId });
        }
      }}
    >
      {isOnboarded ? <MainNavigator /> : <OnboardingNavigator />}
    </NavigationContainer>
  );
}
