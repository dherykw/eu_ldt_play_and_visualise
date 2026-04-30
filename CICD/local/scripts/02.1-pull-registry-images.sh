#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pedro Sánchez

set -e

# ==============================================================================
# Script: 02.1-pull-registry-images.sh
# Description: Pull container images from an external registry and load them
#              into the local Kind cluster. Use this instead of building images
#              locally (scripts 03-13) when pre-built images are available.
#
# Required env vars (from .env-deploy-local):
#   REGISTRY_SERVER   - Registry hostname (e.g. myregistry.azurecr.io)
#   REGISTRY_USERNAME - Registry login username
#   REGISTRY_PASSWORD - Registry login password
#   DOCKER_REPOSITORY - Base repository path (e.g. myregistry.azurecr.io/repo)
#   BUILD_ID          - Image tag suffix (e.g. latest, v1.0)
#
# Optional per-image overrides (REGISTRY_IMAGE_*):
#   Set any of these to override the default repo:component-BUILD_ID pattern.
#   The value is repo:tag (without the registry server prefix).
#   REGISTRY_SERVER is always prepended automatically.
#   Example: REGISTRY_IMAGE_BACKEND=custom-repo:backend-v2
#            -> REGISTRY_SERVER/custom-repo:backend-v2
# ==============================================================================

echo "=========================================="
echo "02.1 - PULL IMAGES FROM EXTERNAL REGISTRY"
echo "=========================================="

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

if [ -f "$PROJECT_ROOT/.env-deploy-local" ]; then
    set -a
    source "$PROJECT_ROOT/.env-deploy-local"
    set +a
fi

# ==============================================================================
# Validation
# ==============================================================================

if [ -z "$REGISTRY_SERVER" ]; then
    echo "Error: REGISTRY_SERVER is not set in .env-deploy-local"
    exit 1
fi

if [ -z "$REGISTRY_USERNAME" ] || [ -z "$REGISTRY_PASSWORD" ]; then
    echo "Error: REGISTRY_USERNAME and REGISTRY_PASSWORD must be set"
    exit 1
fi

REPOSITORY="${DOCKER_REPOSITORY:-eu-ldt-ain-int}"
TAG="${BUILD_ID:-latest}"
CLUSTER_NAME="${KIND_CLUSTER_NAME:-kind}"

# ==============================================================================
# Image list: component-name  default-tag  override-variable
# ==============================================================================

declare -A IMAGE_OVERRIDES=(
    [be]="${REGISTRY_IMAGE_BACKEND:-}"
    [kserve-proxy]="${REGISTRY_IMAGE_KSERVE_PROXY:-}"
    [centraldashboard]="${REGISTRY_IMAGE_CENTRAL_DASHBOARD:-}"
    [jupyter-webapp]="${REGISTRY_IMAGE_JUPYTER_WEBAPP:-}"
    [volumes-webapp]="${REGISTRY_IMAGE_VOLUMES_WEBAPP:-}"
    [tensorboards-webapp]="${REGISTRY_IMAGE_TENSORBOARDS_WEBAPP:-}"
    [kserve-models-webapp]="${REGISTRY_IMAGE_KSERVE_MODELS_WEBAPP:-}"
    [kubeflow-pipelines-frontend]="${REGISTRY_IMAGE_PIPELINES_FRONTEND:-}"
    [kubeflow-pipelines-backend]="${REGISTRY_IMAGE_PIPELINES_BACKEND:-}"
    [dex]="${REGISTRY_IMAGE_DEX:-}"
    [gitlab-webservice]="${REGISTRY_IMAGE_GITLAB_WEBSERVICE:-}"
    [gitlab-workhorse]="${REGISTRY_IMAGE_GITLAB_WORKHORSE:-}"
)

# Resolve the full image reference for a component.
# Uses REGISTRY_SERVER/override if set, otherwise REGISTRY_SERVER/DOCKER_REPOSITORY:component-BUILD_ID.
resolve_image() {
    local component="$1"
    local override="${IMAGE_OVERRIDES[$component]}"

    if [ -n "$override" ]; then
        echo "${REGISTRY_SERVER}/${override}"
    else
        echo "${REGISTRY_SERVER}/${REPOSITORY}:${component}-${TAG}"
    fi
}

# ==============================================================================
# Registry login
# ==============================================================================

echo ""
echo "Configuration:"
echo "  Registry:    $REGISTRY_SERVER"
echo "  Username:    $REGISTRY_USERNAME"
echo "  Repository:  $REPOSITORY"
echo "  Tag:         $TAG"
echo "  Cluster:     $CLUSTER_NAME"
echo ""

echo "Logging in to $REGISTRY_SERVER..."
echo "$REGISTRY_PASSWORD" | docker login "$REGISTRY_SERVER" \
    --username "$REGISTRY_USERNAME" --password-stdin
echo ""

# ==============================================================================
# Pull and load each image
# ==============================================================================

COMPONENTS=(
    be
    kserve-proxy
    centraldashboard
    jupyter-webapp
    volumes-webapp
    tensorboards-webapp
    kserve-models-webapp
    kubeflow-pipelines-frontend
    kubeflow-pipelines-backend
    dex
    gitlab-webservice
    gitlab-workhorse
)

FAILED=()
TOTAL=${#COMPONENTS[@]}
CURRENT=0

for component in "${COMPONENTS[@]}"; do
    CURRENT=$((CURRENT + 1))
    IMAGE=$(resolve_image "$component")

    echo "[$CURRENT/$TOTAL] $component"
    echo "  Image: $IMAGE"

    if ! docker pull "$IMAGE" 2>&1; then
        echo "  WARNING: Failed to pull $IMAGE"
        FAILED+=("$component")
        continue
    fi

    if ! kind load docker-image "$IMAGE" --name "$CLUSTER_NAME" 2>&1; then
        echo "  WARNING: Failed to load $IMAGE into Kind"
        FAILED+=("$component")
        continue
    fi

    echo "  OK"
    echo ""
done

# ==============================================================================
# Summary
# ==============================================================================

echo "=========================================="
if [ ${#FAILED[@]} -eq 0 ]; then
    echo "All $TOTAL images pulled and loaded successfully."
else
    echo "Completed with ${#FAILED[@]} failure(s):"
    for f in "${FAILED[@]}"; do
        echo "  - $f"
    done
    echo ""
    echo "Successful: $((TOTAL - ${#FAILED[@]}))/$TOTAL"
fi
echo "=========================================="

[ ${#FAILED[@]} -eq 0 ]