# iOS Release Build Runbook

## Quick Start (Normal Release Build)

```bash
# 1. Prewarm the bundle (fast if cached)
./scripts/prewarm-ios-bundle.sh

# 2. Open Xcode
open ios/LockedIn.xcworkspace

# 3. Build Release
# Product → Clean Build Folder (Cmd+Shift+K)
# Product → Build (Cmd+B)
```

---

## Workflow Explanation

| Step | Purpose |
|------|---------|
| Prewarm script | Generates bundle with Metro cache → fast |
| Xcode build | Uses pre-generated bundle → near-instant |

**Why prewarm?** Xcode's non-interactive environment can cause Metro to stall. By prewarming, we use the terminal (more reliable) and Xcode just copies the result.

---

## If Bundling Stalls

### Checklist

1. **Check Xcode logs** for `[Xcode Env] NODE:` line - confirms env loaded
2. **Check Activity Monitor** - is `node` using CPU or idle at 0%?
3. **Kill stuck processes**:

   ```bash
   pkill -9 -f "node.*expo"
   pkill -f watchman
   ```

4. **Rerun prewarm script**:

   ```bash
   ./scripts/prewarm-ios-bundle.sh
   ```

5. **Only if still failing**, use troubleshoot script:

   ```bash
   ./scripts/troubleshoot-bundle.sh
   ```

### Nuclear Option

```bash
rm -rf node_modules ios/Pods
npm install
cd ios && pod install && cd ..
./scripts/troubleshoot-bundle.sh
```

---

## Verify App is Offline-Ready

1. Build Release and install on device
2. **Disconnect from WiFi/Data**
3. Force-quit the app
4. Reopen the app
5. ✅ App should launch and work without network

---

## Key Files

| File | Purpose |
|------|---------|
| `ios/.xcode.env.local` | Xcode node environment (CI=1, NODE_BINARY) |
| `scripts/prewarm-ios-bundle.sh` | Fast bundle generation (use this) |
| `scripts/troubleshoot-bundle.sh` | Full cache reset (slow, last resort) |
| `ios/main.jsbundle` | Pre-built JavaScript bundle |
| `app.json` | `updates.enabled: false` disables expo-updates |

---

## Do NOT Keep Repo in iCloud

Projects in `~/Documents`, `~/Desktop`, or iCloud Drive can cause:

- File locking issues
- Metro stalls
- Slow builds

**Move to**: `~/Dev/` or `~/Projects/` (not synced to iCloud)

---

## Environment Reference

`ios/.xcode.env.local` contains:

```bash
export NODE_BINARY="/opt/homebrew/bin/node"
export PATH="/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"
export CI=1
export EXPO_NO_TELEMETRY=1
```
