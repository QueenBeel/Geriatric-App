export type OnboardingStackParamList = {
  Welcome: undefined;
  ProfileSetup: undefined;
  ReminderPermission: undefined;
};

export type MainStackParamList = {
  Home: undefined;
  ProfileSettings: undefined;
  EmergencyHelp: undefined;
  MedicationList: undefined;
  MedicationForm: { medicationId?: string } | undefined;
  MedicationDetails: { medicationId: string };
  Reminders: undefined;
  DoseSelection: undefined;
  DoseDetails: { occurrenceId: string };
  DoseHistory: { medicationId?: string; medicationName?: string } | undefined;
  FeaturePlaceholder: {
    title: string;
    message: string;
    phaseLabel: string;
    showEmergencyPreview?: boolean;
  };
};
