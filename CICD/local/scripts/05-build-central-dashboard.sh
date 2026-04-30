#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García

set -e

# ==============================================================================
# Script: 05-build-central-dashboard.sh
# Description: Build custom central dashboard (matches buildCentralDashboard job in pipeline)
# ==============================================================================

echo "=========================================="
echo "BUILD CUSTOM CENTRAL DASHBOARD"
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
BUILD_ID="${BUILD_ID:-local-$(date +%Y%m%d%H%M%S)}"
REPOSITORY="${DOCKER_REPOSITORY:-eu-ldt-ain-int}"
TAG="centraldashboard-${BUILD_ID}"
TAG_LATEST="centraldashboard-latest"
KUBEFLOW_VERSION="v1.9-branch"

echo "Configuration:"
echo "  Project root: $PROJECT_ROOT"
echo "  Build ID: $BUILD_ID"
echo "  Repository: $REPOSITORY"
echo "  Kubeflow version: $KUBEFLOW_VERSION"
echo "  Tags: $TAG, $TAG_LATEST"
echo ""

# Create temporary build directory
BUILD_DIR="/tmp/kubeflow-dashboard-$$"
mkdir -p "$BUILD_DIR"
cd "$BUILD_DIR"

# Clone Kubeflow monorepo (sparse checkout)
echo "Cloning Kubeflow monorepo ($KUBEFLOW_VERSION)..."
git init -q
git remote add origin https://github.com/kubeflow/kubeflow.git
git config core.sparseCheckout true
echo "components/centraldashboard/*" >> .git/info/sparse-checkout
git pull --depth=1 origin "$KUBEFLOW_VERSION"

# Apply custom patch with token replacement
PATCH_FILE="$PROJECT_ROOT/patch/kubeflow/components/centraldashboard/kubeflow-centraldashboard.patch"
if [ -f "$PATCH_FILE" ]; then
    echo "Replacing tokens in patch file..."
    # Create temporary patched file with environment variables
    TEMP_PATCH_FILE="/tmp/kubeflow-centraldashboard-$$.patch"
    sed -e "s|_%KUBEFLOW_URL%_|${KUBEFLOW_URL}|g" \
        -e "s|_%TOOL_IE_URL%_|${TOOL_IE_URL:-}|g" \
        -e "s|_%TOOL_MP_URL%_|${TOOL_MP_URL:-}|g" \
        "$PATCH_FILE" > "$TEMP_PATCH_FILE"

    echo "Applying custom patch to central dashboard..."
    git apply --ignore-whitespace --reject "$TEMP_PATCH_FILE" || {
        if find . -type f -name "*.rej" | grep -q .; then
            echo "ERROR: Patch application failed with reject files"
            find . -type f -name "*.rej" -ls
            rm -f "$TEMP_PATCH_FILE"
            exit 1
        fi
    }
    rm -f "$TEMP_PATCH_FILE"
    echo "Patch applied successfully"
else
    echo "Warning: Patch file not found at $PATCH_FILE, skipping"
fi

# Copy custom asset images
if [ -d "$PROJECT_ROOT/patch/kubeflow/components/centraldashboard/public/assets" ]; then
    echo "Copying custom asset images to dashboard source..."
    cp -v "$PROJECT_ROOT/patch/kubeflow/components/centraldashboard/public/assets"/* \
        components/centraldashboard/public/assets/
    chmod 777 components/centraldashboard/public/assets/*
else
    echo "Warning: Custom assets not found, skipping"
fi

# Build and tag image
echo "Building custom central dashboard..."
docker build -t "${REPOSITORY}:${TAG}" -t "${REPOSITORY}:${TAG_LATEST}" \
    -f components/centraldashboard/Dockerfile components/centraldashboard

# Load images into Kind cluster
echo "Loading images into Kind cluster..."
kind load docker-image "${REPOSITORY}:${TAG}" --name "$CLUSTER_NAME"
kind load docker-image "${REPOSITORY}:${TAG_LATEST}" --name "$CLUSTER_NAME"

# Cleanup
cd "$PROJECT_ROOT"
rm -rf "$BUILD_DIR"

echo ""
echo "✓ Custom central dashboard built and loaded successfully"
echo "  Image tags:"
echo "    - ${REPOSITORY}:${TAG}"
echo "    - ${REPOSITORY}:${TAG_LATEST}"
echo ""
