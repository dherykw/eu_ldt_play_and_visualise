#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García

set -e

# ==============================================================================
# Script: 12-build-dex.sh
# Description: Build Dex image (matches buildDex job in pipeline)
# ==============================================================================

echo "=========================================="
echo "BUILD DEX IMAGE"
echo "=========================================="

# Source environment variables
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

if [ -f "$PROJECT_ROOT/.env-deploy-local" ]; then
    set -a
    source "$PROJECT_ROOT/.env-deploy-local"
    set +a
fi

# Configuration
CLUSTER_NAME="${KIND_CLUSTER_NAME:-kind}"
BUILD_ID="${BUILD_ID:-local}"
REPOSITORY="${DOCKER_REPOSITORY:-eu-ldt-ain-int}"
TAG="dex-${BUILD_ID}"
TAG_LATEST="dex-latest"
DEX_VERSION="v2.39.1"

echo "Configuration:"
echo "  Project root: $PROJECT_ROOT"
echo "  Build ID: $BUILD_ID"
echo "  Repository: $REPOSITORY"
echo "  Dex version: $DEX_VERSION"
echo "  Tags: $TAG, $TAG_LATEST"
echo ""

# Create temporary build directory
BUILD_DIR="/tmp/dex-build-$$"
mkdir -p "$BUILD_DIR"
cd "$BUILD_DIR"

# Clone Dex repository
echo "Cloning Dex repository ($DEX_VERSION)..."
git clone --branch "$DEX_VERSION" --depth 1 https://github.com/dexidp/dex.git
cd dex

# Apply patch (matching Azure pipeline behavior)
PATCH_FILE="$PROJECT_ROOT/patch/dex/dex.patch"
if [ ! -f "$PATCH_FILE" ]; then
    echo "INFO: Patch file not found at: '$PATCH_FILE'"
    echo "Continuing without patch..."
else
    echo "Applying patch from: '$PATCH_FILE'..."

    git apply --ignore-whitespace --reject "$PATCH_FILE"

    if find . -type f -name "*.rej" -print -quit | grep -q .; then
        echo "ERROR! Applying patch for Dex failed."
        echo "The following .rej files were generated:"
        find . -type f -name "*.rej" -ls
        exit 1
    fi

    echo "✓ Patch applied successfully"
fi

# Build image
echo "Building Dex image..."
docker build -t "${REPOSITORY}:${TAG}" -t "${REPOSITORY}:${TAG_LATEST}" .

# Load images into Kind cluster
echo "Loading images into Kind cluster..."
kind load docker-image "${REPOSITORY}:${TAG}" --name "$CLUSTER_NAME"
kind load docker-image "${REPOSITORY}:${TAG_LATEST}" --name "$CLUSTER_NAME"

# Cleanup
cd "$PROJECT_ROOT"
rm -rf "$BUILD_DIR"

echo ""
echo "✓ Dex image built and loaded successfully"
echo "  Image tags:"
echo "    - ${REPOSITORY}:${TAG}"
echo "    - ${REPOSITORY}:${TAG_LATEST}"
echo ""
