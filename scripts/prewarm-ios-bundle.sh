#!/bin/bash
# =============================================================================
# iOS Release Bundle Prewarm Script
# =============================================================================
# Run this BEFORE building in Xcode for faster, predictable bundling.
# This primes the Metro cache so Xcode's bundling phase is near-instant.
#
# Usage: ./scripts/prewarm-ios-bundle.sh
# =============================================================================

set -e

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUNDLE_OUTPUT="${PROJECT_ROOT}/ios/main.jsbundle"
ASSETS_DEST="${PROJECT_ROOT}/ios"

echo "╔══════════════════════════════════════════════════════════════════╗"
echo "║           iOS Release Bundle Prewarm                             ║"
echo "╚══════════════════════════════════════════════════════════════════╝"
echo ""

# =============================================================================
# iCloud Warning
# =============================================================================
if [[ "$PROJECT_ROOT" == *"Mobile Documents"* ]] || [[ "$PROJECT_ROOT" == *"iCloud Drive"* ]] || [[ "$PROJECT_ROOT" == *"/Documents/"* ]]; then
    echo "⚠️  WARNING: Project appears to be in an iCloud-synced folder."
    echo "   Move to ~/Dev to avoid file locks and Metro slowness."
    echo ""
fi

# =============================================================================
# Cleanup stuck processes (best effort, no failures)
# =============================================================================
echo "→ Cleaning up any stuck processes..."
pkill -f "node.*expo" 2>/dev/null || true
pkill -f "node.*metro" 2>/dev/null || true
sleep 1

# =============================================================================
# Environment Setup
# =============================================================================
export CI=1
export EXPO_NO_TELEMETRY=1
export EXPO_NO_DOCTOR=1
export EXPO_OFFLINE=1

# Node binary detection
if [ -x "/opt/homebrew/bin/node" ]; then
    NODE_BINARY="/opt/homebrew/bin/node"
elif [ -x "/usr/local/bin/node" ]; then
    NODE_BINARY="/usr/local/bin/node"
else
    NODE_BINARY=$(which node)
fi

echo "→ Node: $NODE_BINARY ($($NODE_BINARY --version))"
echo "→ Project: $PROJECT_ROOT"
echo "→ Output: $BUNDLE_OUTPUT"
echo ""

# =============================================================================
# Bundle Generation (NO --reset-cache for speed)
# =============================================================================
echo "→ Generating bundle (cached, fast)..."
echo ""

cd "$PROJECT_ROOT"
$NODE_BINARY node_modules/expo/node_modules/@expo/cli/build/bin/cli export:embed \
    --entry-file node_modules/expo-router/entry.js \
    --platform ios \
    --dev false \
    --bundle-output "$BUNDLE_OUTPUT" \
    --assets-dest "$ASSETS_DEST"

# =============================================================================
# Verification
# =============================================================================
echo ""
if [ -f "$BUNDLE_OUTPUT" ]; then
    BUNDLE_SIZE=$(stat -f %z "$BUNDLE_OUTPUT" 2>/dev/null || stat -c %s "$BUNDLE_OUTPUT" 2>/dev/null)
    BUNDLE_SIZE_KB=$((BUNDLE_SIZE / 1024))
    echo "╔══════════════════════════════════════════════════════════════════╗"
    echo "║  ✅ SUCCESS                                                      ║"
    echo "╠══════════════════════════════════════════════════════════════════╣"
    echo "║  Bundle: ios/main.jsbundle (${BUNDLE_SIZE_KB} KB)                         ║"
    echo "║  Next: Open Xcode → Build Release                               ║"
    echo "╚══════════════════════════════════════════════════════════════════╝"
    exit 0
else
    echo "╔══════════════════════════════════════════════════════════════════╗"
    echo "║  ❌ FAILED - Bundle not created                                  ║"
    echo "╠══════════════════════════════════════════════════════════════════╣"
    echo "║  Try: ./scripts/troubleshoot-bundle.sh                          ║"
    echo "╚══════════════════════════════════════════════════════════════════╝"
    exit 1
fi
