#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García

set -e

# ==============================================================================
# Script: 04-build-kserve-proxy.sh
# Description: Build KServe Proxy container (matches BuildKServeProxy job in pipeline)
# ==============================================================================

echo "=========================================="
echo "BUILD KSERVE PROXY CONTAINER"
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
TAG="kserve-proxy-${BUILD_ID}"
TAG_LATEST="kserve-proxy-latest"

echo "Configuration:"
echo "  Project root: $PROJECT_ROOT"
echo "  Build ID: $BUILD_ID"
echo "  Repository: $REPOSITORY"
echo "  Tags: $TAG, $TAG_LATEST"
echo ""

cd "$PROJECT_ROOT"

# Check if kserve-proxy directory exists
if [ ! -d "kserve-proxy" ]; then
    echo "Error: kserve-proxy directory not found"
    exit 1
fi

cd kserve-proxy

# Replace tokens in Dockerfile (simulate replacetokens@5 task)
if [ -f "Dockerfile" ]; then
    echo "Processing Dockerfile token replacements..."
    # Add token replacement logic here if needed
fi

# Build and tag image (matches Docker@2 buildAndPush task)
echo "Building kserve-proxy container..."
docker build -t "${REPOSITORY}:${TAG}" -t "${REPOSITORY}:${TAG_LATEST}" .

# Load images into Kind cluster
echo "Loading images into Kind cluster..."
kind load docker-image "${REPOSITORY}:${TAG}" --name "$CLUSTER_NAME"
kind load docker-image "${REPOSITORY}:${TAG_LATEST}" --name "$CLUSTER_NAME"

echo ""
echo "✓ kserve-proxy container built and loaded successfully"
echo "  Image tags:"
echo "    - ${REPOSITORY}:${TAG}"
echo "    - ${REPOSITORY}:${TAG_LATEST}"
echo ""
