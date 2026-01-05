# iOS Release Bundle Fix Guide

## Quick Reference

### Build Release Without Metro

```bash
# 1. Generate bundle manually
./scripts/bundle-ios.sh

# 2. Build in Xcode
#    - Open ios/LockedIn.xcworkspace
#    - Select "Release" scheme
#    - Build (Cmd+B) or Run (Cmd+R)
```

---

## Environment Setup

### Verify Node Path Used by Xcode

```bash
# Check what Xcode will use
source ios/.xcode.env.local && echo $NODE_BINARY

# Should output: /opt/homebrew/bin/node or /usr/local/bin/node
```

### Clean Commands (Run When Stuck)

```bash
# Kill stuck processes
pkill -f "node.*expo" || true
pkill -f "node.*metro" || true
pkill -f watchman || true

# Reset caches
watchman watch-del-all
rm -rf $TMPDIR/metro-* $TMPDIR/haste-*
rm -rf node_modules/.cache

# Full clean (nuclear option)
rm -rf node_modules ios/Pods
npm install
cd ios && pod install && cd ..
```

---

## Known Failure Modes

| Symptom | Cause | Solution |
|---------|-------|----------|
| Build hangs at "Bundle React Native code" | Xcode uses wrong node / interactive mode | Ensure `ios/.xcode.env.local` has `CI=1` and absolute `NODE_BINARY` |
| `createUpdatesResources.js` hangs | expo-updates deadlock | Add `"updates": { "enabled": false }` to `app.json` |
| Manual bundle also hangs | iCloud Drive sync | Move project out of Documents/iCloud |
| "Node.js not found" error | nvm not loaded in Xcode | Use absolute path in `.xcode.env.local` |

---

## File Locations

| File | Purpose |
|------|---------|
| `ios/.xcode.env.local` | Xcode node environment (CI flags, PATH) |
| `scripts/bundle-ios.sh` | Manual/CI bundle generation |
| `ios/main.jsbundle` | Pre-built bundle (used by Release builds) |
| `app.json` | `updates.enabled: false` to disable expo-updates |

---

## Runbook: Full Release Build

```bash
# Step 1: Clean environment
pkill -f "node.*expo" 2>/dev/null || true
watchman watch-del-all 2>/dev/null || true

# Step 2: Generate bundle
./scripts/bundle-ios.sh

# Step 3: Verify bundle exists
ls -lh ios/main.jsbundle
# Should show ~3-4 MB file

# Step 4: Open Xcode
open ios/LockedIn.xcworkspace

# Step 5: Build
# In Xcode: Product > Scheme > Edit Scheme > Run > Build Configuration: Release
# Then: Product > Build (Cmd+B)
```

---

## Troubleshooting

### Bundle Script Hangs

```bash
# Check if node is responsive
timeout 5 node -e "console.log('OK')" || echo "Node is stuck"

# Restart and retry
killall node
./scripts/bundle-ios.sh
```

### Xcode "workspace file has disappeared"

This is normal after `expo prebuild --clean`. Click "Close" and reopen `ios/LockedIn.xcworkspace`.

### Build Succeeds but App Crashes

Check that `main.jsbundle` was copied into the app:

```bash
ls -lh ~/Library/Developer/Xcode/DerivedData/LockedIn-*/Build/Products/Release-iphoneos/LockedIn.app/main.jsbundle
```
