#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García

set -e

# ==============================================================================
# Script: 13-build-gitlab.sh
# Description: Build GitLab Webservice & Workhorse images (matches buildGitlab job in pipeline)
# ==============================================================================

echo "=========================================="
echo "BUILD GITLAB IMAGES"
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

echo "Configuration:"
echo "  Project root: $PROJECT_ROOT"
echo "  Build ID: $BUILD_ID"
echo "  Repository: $REPOSITORY"
echo ""

cd "$PROJECT_ROOT/patch/gitlab"

# Patch ldt_external_tools_controller.rb URLs based on environment
if [ -f "patch-ldt-external-tools-urls.sh" ]; then
    echo "Patching external tools controller URLs..."
    ./patch-ldt-external-tools-urls.sh
    echo ""
fi

# Extract GitLab assets if not already extracted (matching Azure pipeline)
if [ ! -d "gitlab/public" ]; then
    echo "Extracting GitLab assets..."
    if [ -f "gitlab-assets.tar.gz" ]; then
        tar -xzf gitlab-assets.tar.gz -C .
        echo "✓ Assets extracted"

        # Move public directory to gitlab/public (matching Azure pipeline)
        if [ -d "public" ]; then
            mv public gitlab/public
            echo "✓ Moved public to gitlab/public"
        fi
    else
        echo "Error: gitlab-assets.tar.gz not found"
        exit 1
    fi
else
    echo "GitLab assets already extracted"
fi

# Check if build script exists
if [ ! -f "build-cng-custom.sh" ]; then
    echo "Error: build-cng-custom.sh not found"
    exit 1
fi

chmod +x build-cng-custom.sh

# Build GitLab Webservice image
echo ""
echo "--- Building GitLab Webservice ---"
echo "Building gitlab-webservice:$BUILD_ID..."
docker build -t "${REPOSITORY}:gitlab-webservice-${BUILD_ID}" \
    -t "${REPOSITORY}:gitlab-webservice-latest" \
    -f Dockerfile.cng-webservice .

kind load docker-image "${REPOSITORY}:gitlab-webservice-${BUILD_ID}" --name "$CLUSTER_NAME"
kind load docker-image "${REPOSITORY}:gitlab-webservice-latest" --name "$CLUSTER_NAME"
echo "✓ GitLab Webservice built and loaded"

# Build GitLab Workhorse image
echo ""
echo "--- Building GitLab Workhorse ---"
echo "Building gitlab-workhorse:$BUILD_ID..."
docker build -t "${REPOSITORY}:gitlab-workhorse-${BUILD_ID}" \
    -t "${REPOSITORY}:gitlab-workhorse-latest" \
    -f Dockerfile.cng-workhorse .

kind load docker-image "${REPOSITORY}:gitlab-workhorse-${BUILD_ID}" --name "$CLUSTER_NAME"
kind load docker-image "${REPOSITORY}:gitlab-workhorse-latest" --name "$CLUSTER_NAME"
echo "✓ GitLab Workhorse built and loaded"

cd "$PROJECT_ROOT"

echo ""
echo "=========================================="
echo "✓ GitLab images built successfully"
echo "=========================================="
echo "  - ${REPOSITORY}:gitlab-webservice-${BUILD_ID}"
echo "  - ${REPOSITORY}:gitlab-webservice-latest"
echo "  - ${REPOSITORY}:gitlab-workhorse-${BUILD_ID}"
echo "  - ${REPOSITORY}:gitlab-workhorse-latest"
echo ""
