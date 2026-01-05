#!/bin/bash
# =============================================================================
# iOS Bundle Troubleshoot Script (WITH --reset-cache)
# =============================================================================
# Use this ONLY when normal bundling fails. Slower but clears all caches.
#
# Usage: ./scripts/troubleshoot-bundle.sh
# =============================================================================

set -e

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUNDLE_OUTPUT="${PROJECT_ROOT}/ios/main.jsbundle"
ASSETS_DEST="${PROJECT_ROOT}/ios"

echo "╔══════════════════════════════════════════════════════════════════╗"
echo "║           iOS Bundle Troubleshoot (FULL CACHE RESET)             ║"
echo "╚══════════════════════════════════════════════════════════════════╝"
echo ""
echo "⚠️  This will be SLOW (2-5 minutes). Use prewarm script for normal builds."
echo ""

# =============================================================================
# Aggressive Cleanup
# =============================================================================
echo "→ Killing all node/metro processes..."
pkill -9 -f "node.*expo" 2>/dev/null || true
pkill -9 -f "node.*metro" 2>/dev/null || true
pkill -f watchman 2>/dev/null || true
sleep 2

echo "→ Resetting Watchman..."
watchman watch-del-all 2>/dev/null || true

echo "→ Clearing temp caches..."
rm -rf "$TMPDIR/metro-*" "$TMPDIR/haste-*" 2>/dev/null || true
rm -rf node_modules/.cache 2>/dev/null || true

# =============================================================================
# Environment
# =============================================================================
export CI=1
export EXPO_NO_TELEMETRY=1
export EXPO_NO_DOCTOR=1
export EXPO_OFFLINE=1

if [ -x "/opt/homebrew/bin/node" ]; then
    NODE_BINARY="/opt/homebrew/bin/node"
elif [ -x "/usr/local/bin/node" ]; then
    NODE_BINARY="/usr/local/bin/node"
else
    NODE_BINARY=$(which node)
fi

echo "→ Node: $NODE_BINARY ($($NODE_BINARY --version))"
echo ""

# =============================================================================
# Bundle with --reset-cache
# =============================================================================
echo "→ Generating bundle WITH --reset-cache..."
echo ""

cd "$PROJECT_ROOT"
$NODE_BINARY node_modules/expo/node_modules/@expo/cli/build/bin/cli export:embed \
    --entry-file node_modules/expo-router/entry.js \
    --platform ios \
    --dev false \
    --reset-cache \
    --bundle-output "$BUNDLE_OUTPUT" \
    --assets-dest "$ASSETS_DEST"

# =============================================================================
# Verification
# =============================================================================
echo ""
if [ -f "$BUNDLE_OUTPUT" ]; then
    BUNDLE_SIZE=$(stat -f %z "$BUNDLE_OUTPUT" 2>/dev/null || stat -c %s "$BUNDLE_OUTPUT" 2>/dev/null)
    BUNDLE_SIZE_KB=$((BUNDLE_SIZE / 1024))
    echo "✅ SUCCESS: ios/main.jsbundle (${BUNDLE_SIZE_KB} KB)"
    exit 0
else
    echo "❌ FAILED - Bundle not created"
    echo "Try: rm -rf node_modules && npm install"
    exit 1
fi
