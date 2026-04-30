#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pedro Sánchez

set -e

echo "=========================================="
echo "BUILD OAUTH2-PROXY IMAGE (PATCHED)"
echo "=========================================="

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

if [ -f "$PROJECT_ROOT/.env-deploy-local" ]; then
    set -a
    source "$PROJECT_ROOT/.env-deploy-local"
    set +a
fi

CLUSTER_NAME="${KIND_CLUSTER_NAME:-kind}"
BUILD_ID="${BUILD_ID:-local}"
REPOSITORY="${DOCKER_REPOSITORY:-eu-ldt-ain-int}"
TAG="oauth2-proxy-${BUILD_ID}"
TAG_LATEST="oauth2-proxy-latest"
OAUTH2_PROXY_VERSION="v7.6.0"

echo "Configuration:"
echo "  Project root:         $PROJECT_ROOT"
echo "  Build ID:             $BUILD_ID"
echo "  Repository:           $REPOSITORY"
echo "  oauth2-proxy version: $OAUTH2_PROXY_VERSION"
echo "  Tags:                 $TAG, $TAG_LATEST"
echo ""

BUILD_DIR="/tmp/oauth2-proxy-build-$$"
mkdir -p "$BUILD_DIR"
cd "$BUILD_DIR"

echo "Cloning oauth2-proxy ($OAUTH2_PROXY_VERSION)..."
git clone --branch "$OAUTH2_PROXY_VERSION" --depth 1 \
    https://github.com/oauth2-proxy/oauth2-proxy.git
cd oauth2-proxy

# ==============================================================================
# Patch: Force AuthStyleInParams for token exchange
# ==============================================================================
echo "Applying AuthStyleInParams patch..."

TARGET_FILE="providers/oidc.go"
if [ ! -f "$TARGET_FILE" ]; then
    echo "ERROR: $TARGET_FILE not found — oauth2-proxy structure may have changed"
    exit 1
fi

if grep -q 'AuthStyle:' "$TARGET_FILE"; then
    echo "  AuthStyle already present, skipping patch"
else
    sed -i '/TokenURL: p\.RedeemURL\.String()/a\\t\t\tAuthStyle: oauth2.AuthStyleInParams,' "$TARGET_FILE"

    PATCH_COUNT=$(grep -c 'AuthStyleInParams' "$TARGET_FILE")
    if [ "$PATCH_COUNT" -eq 2 ]; then
        echo "✓ Patch applied to both Endpoint structs ($PATCH_COUNT locations)"
        grep -n 'AuthStyleInParams' "$TARGET_FILE"
    elif [ "$PATCH_COUNT" -eq 1 ]; then
        echo "⚠ Patch applied to 1 location (expected 2) — refresh flow may still use AutoDetect"
        grep -n 'AuthStyleInParams' "$TARGET_FILE"
    else
        echo "ERROR: Patch did not apply."
        echo "File content around Endpoint:"
        grep -n -A3 -B3 'Endpoint:' "$TARGET_FILE"
        exit 1
    fi
fi

# ==============================================================================
# Build
# ==============================================================================
echo ""
echo "Building oauth2-proxy image..."
docker build -t "${REPOSITORY}:${TAG}" -t "${REPOSITORY}:${TAG_LATEST}" .

echo "Loading images into Kind cluster..."
kind load docker-image "${REPOSITORY}:${TAG}" --name "$CLUSTER_NAME"
kind load docker-image "${REPOSITORY}:${TAG_LATEST}" --name "$CLUSTER_NAME"

cd "$PROJECT_ROOT"
rm -rf "$BUILD_DIR"

echo ""
echo "✓ oauth2-proxy image built and loaded successfully"
echo "  Image tags:"
echo "    - ${REPOSITORY}:${TAG}"
echo "    - ${REPOSITORY}:${TAG_LATEST}"
echo ""
echo "To use: update 3_gitlab_access_control_config.sh image to:"
echo "  ${REPOSITORY}:${TAG}"
echo ""
