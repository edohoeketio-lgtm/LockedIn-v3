#!/bin/bash
# =============================================================================
# iOS Release Bundle Script
# =============================================================================
# This script generates the JavaScript bundle for iOS Release builds.
# It can be run manually OR invoked as a custom Xcode build phase.
#
# Usage:
#   ./scripts/bundle-ios.sh
#
# Features:
#   - Uses pre-existing bundle if available (faster incremental builds)
#   - Runs in CI/non-interactive mode to prevent hangs
#   - Provides clear error messages
# =============================================================================

set -e

PROJECT_ROOT="${PROJECT_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"
BUNDLE_OUTPUT="${PROJECT_ROOT}/ios/main.jsbundle"
ASSETS_DEST="${PROJECT_ROOT}/ios"

# Source Xcode environment if available
if [ -f "${PROJECT_ROOT}/ios/.xcode.env.local" ]; then
    source "${PROJECT_ROOT}/ios/.xcode.env.local"
fi

# Fallback node detection
if [ -z "$NODE_BINARY" ]; then
    if [ -x "/opt/homebrew/bin/node" ]; then
        NODE_BINARY="/opt/homebrew/bin/node"
    elif [ -x "/usr/local/bin/node" ]; then
        NODE_BINARY="/usr/local/bin/node"
    else
        NODE_BINARY=$(which node)
    fi
fi

# CI/Non-interactive mode
export CI=1
export EXPO_NO_TELEMETRY=1
export EXPO_NO_DOCTOR=1
export EXPO_OFFLINE=1

echo "=== iOS Bundle Script ==="
echo "Node: $NODE_BINARY ($($NODE_BINARY --version))"
echo "Project: $PROJECT_ROOT"
echo "Output: $BUNDLE_OUTPUT"
echo ""

# Check for existing bundle (skip if recent)
if [ -f "$BUNDLE_OUTPUT" ]; then
    BUNDLE_AGE=$(($(date +%s) - $(stat -f %m "$BUNDLE_OUTPUT")))
    BUNDLE_SIZE=$(stat -f %z "$BUNDLE_OUTPUT")
    echo "Existing bundle: ${BUNDLE_SIZE} bytes, ${BUNDLE_AGE}s old"
    
    # Use existing bundle if it's less than 1 hour old and larger than 1MB
    if [ "$BUNDLE_AGE" -lt 3600 ] && [ "$BUNDLE_SIZE" -gt 1000000 ]; then
        echo "✅ Using existing bundle (fresh enough)"
        exit 0
    fi
fi

echo "Generating new bundle..."

# Run the bundler
cd "$PROJECT_ROOT"
$NODE_BINARY node_modules/expo/node_modules/@expo/cli/build/bin/cli export:embed \
    --entry-file node_modules/expo-router/entry.js \
    --platform ios \
    --dev false \
    --bundle-output "$BUNDLE_OUTPUT" \
    --assets-dest "$ASSETS_DEST"

# Verify output
if [ -f "$BUNDLE_OUTPUT" ]; then
    FINAL_SIZE=$(stat -f %z "$BUNDLE_OUTPUT")
    echo "✅ Bundle created: ${FINAL_SIZE} bytes"
else
    echo "❌ Bundle creation failed!" >&2
    exit 1
fi
