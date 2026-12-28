# Patient Assistant

A simple Android app that helps patients organize medications, receive reminders, record doses, and quickly reach an emergency contact.

**Status:** Planning and UI design. This README defines the proposed MVP; it does not represent a working application or completed features.

**Platform:** React Native + TypeScript, Android first. Eventual goal: Google Play publication.

## Product goal

Make everyday medication tracking easy, particularly for older adults. A user completes a short profile once, then returns directly to a clear home screen with four large actions.

The app records user-entered schedules and self-reported dose actions. It does not verify that medication was swallowed, recommend doses, check drug interactions, or automatically dispatch emergency help.

## MVP features

| Area | Planned behavior |
| --- | --- |
| First-time setup | Collect full name, phone number, emergency contact name, and emergency contact number. |
| Returning users | Load the saved profile and go directly to Home. |
| SOS / Emergency Help | Show the contact and open the phone dialer only after a two-step confirmation (first tap changes button to "Are you sure?", then press-and-hold for ~5 seconds). |
| Medication Reminders | Show today's doses, upcoming schedules, and any custom notes attached to each reminder. |
| Manage Medications | Add, view, edit, and remove medications. |
| Mark as Taken | Confirm a specific scheduled dose and record the action time. |
| Notifications | Local reminders with dose details, snooze, taken, and skipped actions. |
| Settings | Edit profile, manage reminder preferences, hide notification details, and delete all data. |
| Symptom Tracker | Optional daily check-in to log a 1–10 pain scale rating, symptoms, and notes, remembered locally. |
| Monthly Doctor Summary | Month-by-month summary of logged symptoms and pain scores designed for doctors to review during visits. |

The first version uses one local profile per installation, works offline for core functions, and requires no account or backend. A saved phone number is not a verified identity. Calls depend on the device's calling capability and service.

## Screen flow

On startup, load local data before deciding which screen to show. Display a loading state while storage initializes; do not briefly show onboarding to returning users.

| Screen | Purpose / next action |
| --- | --- |
| Welcome | Introduce the app; Get Started opens profile setup. |
| Profile Setup | Validate and save required fields. |
| Reminder Permission | Explain notifications; allow Enable or Not Now. |
| Home | Greeting, date, next dose, Profile button, and the four main rows. |
| Emergency Help | Contact name, phone number, and Call Emergency Contact (tap once for "Are you sure?", then hold ~5 seconds). |
| Reminders | Today's doses, their statuses, and custom reminder notes; open dose details. |
| Medication List | View medications and open Add or Details. |
| Medication Form | Create or edit medication and schedule. |
| Medication Details | View instructions, edit, or confirm removal. |
| Dose Details | Mark as taken, snooze 10 minutes, or skip. |
| Symptom Tracker | Log or update today's optional 1–10 pain rating, symptoms, and notes. |
| Monthly Summary (Doctor View) | Select a month to review pain trends, frequent symptoms, and daily logs. |
| Profile / Settings | Edit contact information and preferences. |

Home rows, in order: **SOS / Emergency Help**, **Medication Reminders**, **Manage Medications**, **Mark as Taken**, and **Symptom & Pain Tracker**. If multiple doses are due, Mark as Taken opens a selection list. If none are due, show “No medication is due right now.”

## Design direction

Create and review the Figma prototype before implementing screens.

- Light backgrounds, deep navy text, and teal primary actions.
- Red reserved for emergencies and important errors.
- Large, readable text; target 18–20 for body text and support system font scaling.
- Touch targets at least 48 × 48 dp; primary buttons preferably 56 dp tall.
- Rounded cards, restrained shadows, generous spacing, and visible labels.
- Icons plus text; never rely on color alone.
- Scrollable layouts that remain usable with enlarged text and narrow screens.
- Accessible labels, logical focus order, and Android TalkBack support.
- Persistent form labels, clear validation, and confirmation for destructive actions.

Design loading, empty, error, permission-denied, and success states. Use clearly labeled fictional medication examples in mockups.

## Proposed technical structure

Keep screens focused on presentation. Put persistence, notifications, scheduling, and dose actions behind separate interfaces so they can be tested independently.

| Layer | Proposed choice / responsibility |
| --- | --- |
| UI | React Native with TypeScript and reusable components. |
| Navigation | Typed screen navigation; select the navigation library during scaffolding. |
| State | Shared profile and medication state with explicit loading/error states. |
| Persistence | Local persistent storage, with a documented encryption and key-management approach. |
| Notifications | Android-capable local notification adapter, selected and verified during setup. |
| Scheduling | Pure date/time functions separate from UI and notification APIs. |
| Testing | Unit tests for scheduling and dose logic; device tests for Android behavior. |

Choose Expo development builds or a bare React Native project after verifying the chosen notification and secure-storage integrations. Pin compatible dependency versions in the actual project. No framework versions or setup commands are prescribed yet.

### Suggested folders

These paths are a proposed scaffold, not files already implemented.

| Path | Contents |
| --- | --- |
| `App.tsx` | App entry, providers, startup initialization. |
| `src/navigation/` | Root navigator, onboarding flow, screen route types. |
| `src/screens/onboarding/` | Welcome, ProfileSetup, ReminderPermission screens. |
| `src/screens/home/` | Home screen. |
| `src/screens/emergency/` | EmergencyHelp screen. |
| `src/screens/medications/` | MedicationList, MedicationForm, MedicationDetails screens. |
| `src/screens/reminders/` | Reminders, DoseSelection, DoseDetails screens. |
| `src/screens/symptoms/` | SymptomTracker and MonthlySummary (Doctor View) screens. |
| `src/screens/settings/` | Profile and settings screens. |
| `src/components/` | ActionRow, MedicationCard, StatusBadge, FormField, PrimaryButton, ConfirmDialog. |
| `src/models/` | Profile, Medication, Schedule, DoseOccurrence, DoseAction, SymptomEntry, Settings types. |
| `src/services/storage/` | Repositories, schema migrations, and deletion logic. |
| `src/services/notifications/` | Permissions, scheduling, cancellation, and notification routing. |
| `src/services/emergency/` | Phone-number validation and dialer handoff. |
| `src/domain/` | Schedule generation, dose status, duplicate-action prevention. |
| `src/state/` | Shared state and app initialization. |
| `src/theme/` | Colors, typography, spacing, and component tokens. |
| `src/utils/` | Date formatting and general validation. |
| `assets/` | Icons and illustrations. |
| `tests/` | Logic, integration, and device-flow tests. |
| `docs/` | Design links, architecture decisions, and release notes. |

## Basic data models

| Model | Suggested fields |
| --- | --- |
| Profile | `id`, `fullName`, `phoneNumber`, `emergencyContactName`, `emergencyContactPhone`, `onboardingCompletedAt`, `createdAt`, `updatedAt` |
| Medication | `id`, `name`, `strength`, `amountPerDose`, `instructions?`, `isActive`, `createdAt`, `updatedAt` |
| Schedule | `id`, `medicationId`, `weekdays`, `localTimes`, `startDate`, `endDate?`, `reminderNote?`, `timeZone`, `revision` |
| DoseOccurrence | `id`, `medicationId`, `scheduleId`, `scheduleRevision`, `scheduledAt`, medication/dose snapshot, `notificationIds`, `snoozedUntil?` |
| DoseAction | `id`, `doseOccurrenceId`, `action` (`taken` or `skipped`), `recordedAt`, `undoneAt?` |
| SymptomEntry | `id`, `date` (local `YYYY-MM-DD`), `painScore` (`1`–`10`), `symptoms` (string list), `notes?`, `recordedAt`, `updatedAt` |
| Settings | `hideMedicationInNotifications`, reminder preferences, optional text-size preference, `schemaVersion` |

Use stable IDs. Store absolute action timestamps and preserve the time-zone information needed to interpret schedules. Save a medication/dose snapshot on each occurrence so later edits do not rewrite history.

Derive Upcoming, Due, and Overdue / Not Recorded from the scheduled time and a documented due-window rule. Taken and Skipped come from explicit user actions. “Overdue / Not Recorded” means no action was recorded; it does not establish whether a patient took the medication.

## Core behavior rules

### Profile and medication management

- Require all four profile fields and validate phone numbers with country codes.
- Save onboarding completion only after the profile is stored successfully.
- Require medication name, strength, amount per dose, selected days, at least one time, and start date.
- Validate end dates, reject duplicate reminder times, and show useful field errors.
- Support daily or selected-weekday schedules in the MVP.
- Treat Remove as deactivation: cancel future reminders while preserving historical dose records.
- On schedule edits, replace future occurrences and notifications without changing past records.

### Dose actions and reminders

- Associate each notification and action with one stable dose-occurrence ID.
- Allow users to add and edit custom notes under medication reminders (for example, "Take with breakfast" or special timing notes) and display them directly beneath each reminder.
- Make confirmations idempotent: repeated taps must not create duplicate taken records.
- Provide Undo for an accidental confirmation and recompute the affected reminder state.
- Snoozing changes only the selected occurrence, not the recurring schedule.
- Cancel pending reminders for a dose after it is marked Taken or Skipped.
- Define and document the due window, occurrence-generation horizon, and time-zone policy before implementing scheduling.
- Reconcile reminders after startup, schedule edits, device restart, and relevant time changes; verify real Android behavior.
- Handle denied notification permissions and unavailable scheduling with a visible explanation and recovery action.
- Do not describe reminder delivery as guaranteed. Test locked-screen and background behavior on physical devices.

### Emergency action

- SOS opens an emergency screen; it does not place a call immediately.
- Require a confirmation gap on the Call Emergency Contact button to prevent accidental calls:
  - First tap changes the button text to **"Are you sure?"** (with a clear prompt to press and hold).
  - The user must then **press and hold the button for ~5 seconds** (showing clear visual/countdown progress) before the phone dialer opens with the saved number.
  - Releasing early cancels the hold and resets the progress without placing a call.
- Handle unavailable dialer apps and invalid or missing numbers.
- Do not claim a contact was notified, a call connected, or help was dispatched based on opening the dialer.

### Symptom tracker and monthly doctor summary

- Logging symptoms and pain is optional each day; users are never forced to submit an entry.
- Pain scale runs from **1 to 10** with clear descriptive labels (not color alone) and large touch targets.
- Allow users to log today's pain level, select or enter symptoms, and add optional notes, and edit today's entry if needed.
- Persist all entries locally so daily logs are remembered across app restarts.
- Provide a **Monthly Summary** view where a patient or doctor can select any month and see:
  - Total days logged in that month.
  - Average, highest, and lowest pain scores (1–10) plus a clear visual trend.
  - Most frequently reported symptoms for the month.
  - A chronological day-by-day breakdown of pain ratings, symptoms, and notes.
- Symptom and pain entries are self-reported records to help communicate with a doctor; the app does not diagnose conditions or provide medical advice.
- Delete All My Data removes all saved symptom and pain entries along with profile and medication data.

## Privacy and scope

- Keep health and contact information out of logs and analytics.
- Document storage encryption, key management, backup behavior, and any third-party data access before release.
- Offer generic notification text when medication-name privacy is enabled.
- Delete All My Data requires confirmation, cancels app reminders, clears local app data, and returns to onboarding.
- Request only permissions required by implemented features.

Outside the MVP: cloud synchronization, caregiver messaging, prescriptions, drug-interaction checks, dosage recommendations, automatic emergency alerts, and clinician integrations.

## Development roadmap

- [ ] Phase 1 — Create Figma screens, reusable components, and clickable flows.
- [x] Phase 2 — Scaffold React Native/TypeScript, theme, and navigation.
- [x] Phase 3 — Add persistent profile setup and returning-user routing.
- [x] Phase 4 — Implement medication forms, schedules, and medication management.
- [x] Phase 5 — Implement dose occurrences, history, taken/skip/undo actions.
- [x] Phase 6 — Integrate local reminders, permission handling, and cancellation.
- [ ] Phase 7 — Add emergency contact dialer flow and settings.
- [ ] Phase 8 — Implement optional daily symptom tracker (1–10 pain scale) and monthly doctor summary view.
- [ ] Phase 9 — Verify accessibility, privacy, Android behavior, and release readiness.

Build one working flow at a time. Start with Welcome → Profile Setup → Home, then medication management, then reminder behavior.

## Acceptance checklist

- [ ] Fresh installation opens onboarding; relaunch with a saved profile opens Home.
- [ ] Profile and medications survive app restarts.
- [ ] All four home actions work with readable text and large touch targets.
- [ ] Schedule edits/removal cancel stale future notifications.
- [ ] Multiple doses can be selected and recorded independently.
- [ ] Repeated confirmation cannot duplicate a dose action; Undo works.
- [ ] Snooze leaves the recurring schedule unchanged.
- [ ] Permission denial, restart, time-zone changes, and daylight-saving transitions are tested.
- [ ] Notification taps open the correct dose, including after app restart.
- [ ] Custom notes can be added to medication reminders and are displayed clearly under each reminder.
- [ ] SOS requires a two-step confirmation: first tap changes the button to "Are you sure?", and holding for ~5 seconds opens the dialer (releasing early cancels without calling).
- [ ] Enlarged text and TalkBack support the primary flows.
- [ ] Optional daily symptom and 1–10 pain logs save locally, survive app restarts, and can be edited for the current day.
- [ ] Monthly Doctor Summary accurately aggregates a selected month's pain scores, frequent symptoms, and daily entries.
- [ ] Delete All My Data removes local records (including symptom logs) and pending app reminders.

## Running the project

Follow the steps below to set up and launch the app locally on your PC or test it on an Android phone.

### Prerequisites

- **[Node.js](https://nodejs.org/)** (v18 or newer recommended)
- **npm** (comes bundled with Node.js)
- For testing on a physical Android phone: **[Expo Go](https://play.google.com/store/apps/details?id=host.exp.exponent)** installed from Google Play Store

---

### 1. Clone & Install Dependencies

Open your terminal or command prompt in the project root directory and run:

```bash
git clone https://github.com/QueenBeel/Geriatric-App.git
cd Geriatric-App
npm install
```

---

### 2. Launch on PC (Web Browser)

To run the application directly in your computer's web browser:

```bash
npm run web
```

Alternatively, run:

```bash
npx expo start
```
and press **`w`** in the terminal to open the web version in your default browser (at `http://localhost:8081` or `http://localhost:8082`).

---

### 3. Launch on an Android Phone

#### Option A: Physical Android Device (Recommended & Fastest)

1. **Install Expo Go**: Download and install the **Expo Go** app from the Google Play Store on your Android device.
2. **Connect to the same Wi-Fi**: Ensure your Android phone and PC are connected to the same Wi-Fi network.
3. **Start the Metro Bundler**: In your PC terminal, run:
   ```bash
   npx expo start
   ```
4. **Scan QR Code**:
   - Open the **Expo Go** app on your Android phone.
   - Tap **"Scan QR code"** and point your camera at the QR code displayed in your PC terminal.
   - The JavaScript bundle will download and the app will open directly on your phone!

> **Troubleshooting Connection Issues:** If your phone and PC cannot connect over Wi-Fi (e.g. on corporate or university networks), start Expo with tunnel mode:
> ```bash
> npx expo start --tunnel
> ```

#### Option B: Android Emulator (on PC via Android Studio)

1. Ensure **Android Studio** is installed and an Android Virtual Device (AVD) is set up and running.
2. Start the dev server:
   ```bash
   npm run android
   ```
   *(Or run `npx expo start` and press **`a`** in the terminal).*

---

### Windows Troubleshooting: PowerShell Script Execution Error

If you are on Windows (using PowerShell) and see:
> `npx : File ...\npx.ps1 cannot be loaded because running scripts is disabled on this system.`

Run this command once in PowerShell to allow script execution for your user account:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

Or simply run `npm start` instead of `npx expo start`, or switch from PowerShell to **Command Prompt (CMD)** or **Git Bash**.

---

### Useful Keyboard Shortcuts (in the terminal)

- **`r`** — Reload the application
- **`m`** — Toggle developer menu
- **`a`** — Open in Android emulator / connected USB device
- **`w`** — Open in web browser
- **`c`** — Display developer tools QR code

## Publication preparation

Before publication, verify the then-current Android and Google Play requirements against official documentation. Prepare the app identity, icon, screenshots, privacy policy, accurate data disclosures, signed release build, and required testing/review materials. Keep signing secrets outside source control.

**Design link:** [Figma Design Prototype](https://www.figma.com/design/XfrZXAsCjrmirG16eyNGBc/Untitled?node-id=0-1&t=Kvumfc2eUK80ZSB6-1)

**License:** To be decided before distributing source code.


- The SOS button should be a big circular button that is bright red and easy to see.
- The overview of how they are feeling should be on the calendar icon, which they can see in the top right corner.
- During the setup for their account, they can choose to add more family members and choose who will be the emergency contact (they can also choose multiple family members if needed).
- their profile, where they can edit their name/contacts/phone number, is located at the top left corner.
- For those who are colorblind, I would like to add options to change the color theme.
- After hitting the take button, they can go back to that scheduled medicine and see that they have already taken this medicine, and see the time they took the medicine as well, (dictated by whatever time they hit the 'take' button). This will come up as a reminder; there should be a button on the rightmost side of the medicines that will take them to a log of when they took their medications.
- During setup, they should be allowed to choose 12-hour format or 24-hour format.
- 'home bar' for the four tabs including SOS, Medications, and home
