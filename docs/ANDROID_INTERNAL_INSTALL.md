# Android Internal Install Guide

This guide explains how to build a standalone APK for Android devices without using the Google Play Store.

## Prerequisites
- EAS CLI installed: `npm install -g eas-cli`
- Expo account (login via `eas login`)

## 1. Build the APK
Run the following command to generate an installable APK file:

```bash
eas build -p android --profile preview --local
```
*Note: Remove `--local` if you want to build on Expo's servers (requires waiting in queue).*

## 2. Install on Device
Once the build completes, you will have a file named `app-release.apk` (or similar).

1.  **Transfer the APK** to your Android phone (via USB, Google Drive, or Slack).
2.  **Enable Install from Unknown Sources**:
    - Go to Settings > Apps > Special App Access > Install unknown apps.
    - select the app you are using to open the APK (e.g., Files by Google or Drive).
    - Toggle "Allow from this source".
3.  **Tap the APK file** to install.

## 3. Verify Functionality
- Launch **LockedIn**.
- **New Users**: Should see the "Neutral" Vision template ("2026 Vision").
- **Existing Users**: Should see their migrated legacy manifesto ("2026 Manifesto").
- **Offline**: Toggle Airplane mode and verify the app still opens and navigates.
