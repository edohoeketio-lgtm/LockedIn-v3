#!/bin/bash

echo "🩺 LockedIn Environment Health Check"
echo "==================================="

# 1. Check Node Environment
echo "[1/4] Checking Node Environment..."
if ! command -v node &> /dev/null; then
    echo "❌ Node is not installed!"
    exit 1
fi
echo "✅ Node $(node -v) detected."

# 2. Check React Native Config (The Silent Killer)
echo "[2/4] Checking Expo Config..."
if npx expo config --json > /dev/null 2>&1; then
    echo "✅ Expo Config loaded successfully."
else
    echo "❌ CRITICAL: Expo Config detected."
    echo "   Ensure you are in the project root and dependencies are installed."
    exit 1
fi

# 3. Check Network / CDN
echo "[3/4] Checking CocoaPods CDN..."
if curl -I --max-time 5 https://cdn.cocoapods.org/ &> /dev/null; then
    echo "✅ CocoaPods CDN is reachable."
else
    echo "⚠️  WARNING: CocoaPods CDN check failed. Network might be throttled."
fi

# 4. Check Pods State
echo "[4/4] Checking iOS Pods..."
if [ -d "ios/Pods" ]; then
    count=$(ls ios/Pods | wc -l)
    echo "✅ ios/Pods folder exists ($count items)."
else
    echo "ℹ️  ios/Pods missing (Run pod install)."
fi

echo "==================================="
echo "✨ SYSTEM HEALTHY. Safe to run 'pod install'."
