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
  FeaturePlaceholder: {
    title: string;
    message: string;
    phaseLabel: string;
    showEmergencyPreview?: boolean;
  };
};
