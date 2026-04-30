#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Alejandro Lalaguna
# - Pablo García

# ==============================================================================
# Script: 02-pull-images.sh
# Description: Pull backend and frontend container images and load them into
#              the local Minikube cluster.
#
#   USE_LOCAL_IMAGES=true   → load images from the local Docker daemon
#   USE_LOCAL_IMAGES=false  → login to ACR, docker pull, then load into Minikube
#
# Reads configuration from CICD/local/.env
# ==============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/../.env"

if [ -z "${NAMESPACE:-}" ] && [ -f "$ENV_FILE" ]; then
    set -a; source "$ENV_FILE"; set +a
fi

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

ok()   { echo -e "${GREEN}  ✓ $1${NC}"; }
warn() { echo -e "${YELLOW}  ⚠ $1${NC}"; }
err()  { echo -e "${RED}  ✗ $1${NC}"; exit 1; }

echo ""
echo -e "${BLUE}=============================================="
echo -e "  STEP 2 - PULL CONTAINER IMAGES"
echo -e "==============================================${NC}"
echo ""

USE_LOCAL_IMAGES="${USE_LOCAL_IMAGES:-false}"
CONTAINER_IMAGE_TOOL_BE_TAG="${CONTAINER_IMAGE_TOOL_BE_TAG:-latest}"
CONTAINER_IMAGE_TOOL_FE_TAG="${CONTAINER_IMAGE_TOOL_FE_TAG:-latest}"

load_image() {
    local img="$1"
    echo "  Loading $img into Minikube..."
    minikube image load "$img"
    ok "Loaded: $img"
    echo ""
}

# ==============================================================================
# LOCAL mode
# ==============================================================================

if [ "$USE_LOCAL_IMAGES" = "true" ]; then
    echo "  Mode: LOCAL (loading from Docker daemon)"
    echo ""

    [ -n "${BACKEND_IMAGE:-}"  ] || err "BACKEND_IMAGE must be set in .env when USE_LOCAL_IMAGES=true"
    [ -n "${FRONTEND_IMAGE:-}" ] || err "FRONTEND_IMAGE must be set in .env when USE_LOCAL_IMAGES=true"

    echo "  Backend:  $BACKEND_IMAGE"
    echo "  Frontend: $FRONTEND_IMAGE"
    echo ""

    for img in "$BACKEND_IMAGE" "$FRONTEND_IMAGE"; do
        if ! docker image inspect "$img" &>/dev/null; then
            err "Image not found in local Docker daemon: $img — build it first"
        fi
        load_image "$img"
    done

# ==============================================================================
# ACR mode
# ==============================================================================

else
    echo "  Mode: ACR"
    echo ""

    [ -n "${REGISTRY:-}"      ] || err "REGISTRY must be set in .env"
    [ -n "${REPO_BACKEND:-}"  ] || err "REPO_BACKEND must be set in .env"
    [ -n "${REPO_FRONTEND:-}" ] || err "REPO_FRONTEND must be set in .env"
    [ -n "${ACR_USERNAME:-}"  ] || err "ACR_USERNAME must be set in .env"
    [ -n "${ACR_PASSWORD:-}"  ] || err "ACR_PASSWORD must be set in .env"

    BE_IMAGE="${REGISTRY}/${REPO_BACKEND}:${CONTAINER_IMAGE_TOOL_BE_TAG}"
    FE_IMAGE="${REGISTRY}/${REPO_FRONTEND}:${CONTAINER_IMAGE_TOOL_FE_TAG}"

    echo "  Registry: $REGISTRY"
    echo "  Backend:  $BE_IMAGE"
    echo "  Frontend: $FE_IMAGE"
    echo ""

    echo "  Logging in to $REGISTRY..."
    echo "$ACR_PASSWORD" | docker login "$REGISTRY" \
        --username "$ACR_USERNAME" --password-stdin
    ok "Logged in to registry"
    echo ""

    for img in "$BE_IMAGE" "$FE_IMAGE"; do
        echo "  Pulling $img..."
        docker pull "$img"
        load_image "$img"
    done
fi

ok "Step 2 complete"
