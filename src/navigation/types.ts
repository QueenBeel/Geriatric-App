export type OnboardingStackParamList = {
  Welcome: undefined;
  ProfileSetup: undefined;
  ReminderPermission: undefined;
};

export type MainStackParamList = {
  Home: undefined;
  ProfileSettings: undefined;
  FeaturePlaceholder: {
    title: string;
    message: string;
    phaseLabel: string;
    showEmergencyPreview?: boolean;
  };
};
