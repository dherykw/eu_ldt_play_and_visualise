#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo López Mosqueda
# ==============================================================================
# Script: 02-pull-images.sh
# Description: Pull backend and frontend container images and load them into
#              the local Minikube cluster.
#
#   USE_LOCAL_IMAGES=true   → load images from the local Docker daemon
#   USE_LOCAL_IMAGES=false  → (optionally) login to the registry, docker pull, then load into Minikube
#
# Reads configuration from CICD/local/.env
# ==============================================================================

set -euo pipefail

# Get the absolute path to this script's directory.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/../../.env"

# If NAMESPACE is not already set (i.e. this script was run directly, not via deploy.sh),
# load the .env file so we have all the required variables.
if [ -z "${NAMESPACE:-}" ] && [ -f "$ENV_FILE" ]; then
    set -a           # automatically export all variables
    source "$ENV_FILE"
    set +a           # stop auto-exporting
fi

# Terminal color codes
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'  # No Color (reset)

ok() {
    echo -e "${GREEN}  ✓ $1${NC}"
}

warn() {
    echo -e "${YELLOW}  ⚠ $1${NC}"
}

err() {
    echo -e "${RED}  ✗ $1${NC}"
    exit 1
}

echo ""
echo -e "${BLUE}=============================================="
echo -e "  STEP 2 - PULL CONTAINER IMAGES"
echo -e "==============================================${NC}"
echo ""

USE_LOCAL_IMAGES="${USE_LOCAL_IMAGES:-false}"
REGISTRY="${REGISTRY:-code.europa.eu:4567}"
REPO_BACKEND="${REPO_BACKEND:-ldt-toolbox/eu_ldt_play_and_visualise}"
REPO_FRONTEND="${REPO_FRONTEND:-ldt-toolbox/eu_ldt_play_and_visualise}"
REGISTRY_USERNAME="${REGISTRY_USERNAME:-}"

# Load a Docker image into the Minikube cluster.
# Minikube runs its own Docker daemon, so images from the host must be loaded explicitly.
load_image_into_minikube() {
    local image="$1"
    echo "  Loading $image into Minikube..."
    minikube image load "$image"
    ok "Loaded: $image"
    echo ""
}

# ==============================================================================
# LOCAL mode: images are already built on this machine
# ==============================================================================

if [ "$USE_LOCAL_IMAGES" = "true" ]; then
    echo "  Mode: LOCAL (loading from Docker daemon)"
    echo ""

    if [ -z "${BACKEND_IMAGE:-}" ]; then
        err "BACKEND_IMAGE must be set in .env when USE_LOCAL_IMAGES=true"
    fi

    if [ -z "${FRONTEND_IMAGE:-}" ]; then
        err "FRONTEND_IMAGE must be set in .env when USE_LOCAL_IMAGES=true"
    fi

    echo "  Backend:  $BACKEND_IMAGE"
    echo "  Frontend: $FRONTEND_IMAGE"
    echo ""

    if ! docker image inspect "$BACKEND_IMAGE" &>/dev/null; then
        err "Image not found in local Docker daemon: $BACKEND_IMAGE — build it first"
    fi
    load_image_into_minikube "$BACKEND_IMAGE"

    if ! docker image inspect "$FRONTEND_IMAGE" &>/dev/null; then
        err "Image not found in local Docker daemon: $FRONTEND_IMAGE — build it first"
    fi
    load_image_into_minikube "$FRONTEND_IMAGE"

# ==============================================================================
# Registry mode: pull images from the configured container registry
# (login is optional — skipped if the repository is public)
# ==============================================================================

else
    echo "  Mode: Registry"
    echo ""

    if [ -z "${REPO_BACKEND:-}" ]; then
        err "REPO_BACKEND must be set in .env"
    fi
    if [ -z "${REPO_FRONTEND:-}" ]; then
        err "REPO_FRONTEND must be set in .env"
    fi
    if [ -z "${CONTAINER_IMAGE_TOOL_BE_TAG:-}" ]; then
        err "CONTAINER_IMAGE_TOOL_BE_TAG must be set in .env"
    fi
    if [ -z "${CONTAINER_IMAGE_TOOL_FE_TAG:-}" ]; then
        err "CONTAINER_IMAGE_TOOL_FE_TAG must be set in .env"
    fi

    BE_IMAGE="${REGISTRY}/${REPO_BACKEND}:${CONTAINER_IMAGE_TOOL_BE_TAG}"
    FE_IMAGE="${REGISTRY}/${REPO_FRONTEND}:${CONTAINER_IMAGE_TOOL_FE_TAG}"

    echo "  Registry: $REGISTRY"
    echo "  Backend:  $BE_IMAGE"
    echo "  Frontend: $FE_IMAGE"
    echo ""

    if [ -n "${REGISTRY_USERNAME:-}" ] && [ -n "${REGISTRY_PASSWORD:-}" ]; then
        echo "  Logging in to $REGISTRY..."
        echo "$REGISTRY_PASSWORD" | docker login "$REGISTRY" \
            --username "$REGISTRY_USERNAME" --password-stdin
        ok "Logged in to registry"
    else
        warn "No registry credentials set — attempting anonymous pull"
    fi
    echo ""

    echo "  Pulling $BE_IMAGE..."
    docker pull "$BE_IMAGE"
    load_image_into_minikube "$BE_IMAGE"

    echo "  Pulling $FE_IMAGE..."
    docker pull "$FE_IMAGE"
    load_image_into_minikube "$FE_IMAGE"
fi

PG_IMAGE="postgres:${TOOL1_PG_VERSION:-17.3}"
echo "  Pulling $PG_IMAGE..."
docker pull "$PG_IMAGE" 2>/dev/null && load_image_into_minikube "$PG_IMAGE" \
    || warn "Could not pre-load $PG_IMAGE"

ok "Step 2 complete"
