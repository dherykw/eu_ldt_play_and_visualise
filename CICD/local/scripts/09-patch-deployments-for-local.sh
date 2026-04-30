#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García

set -e

# ==============================================================================
# Script: 09-patch-deployments-for-local.sh
# Description: Patch deployment files to use local Kind images instead of Azure ACR
# ==============================================================================

echo "=========================================="
echo "PATCH DEPLOYMENTS FOR LOCAL KIND"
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
REPOSITORY="${DOCKER_REPOSITORY:-eu-ldt-ain-int}"
BUILD_ID="${BUILD_ID:-local}"

echo "Configuration:"
echo "  Project root: $PROJECT_ROOT"
echo "  Repository: $REPOSITORY"
echo "  Build ID: $BUILD_ID"
echo ""
echo "NOTE: This script only patches image references for local Kind."
echo "Integration patches are run by each deployment script (10, 11, 14, 15)."
echo ""

cd "$PROJECT_ROOT"

# Restore original files from git before patching (idempotency)
# This ensures sed always finds the original placeholders, even on re-runs
echo "Restoring original deployment files from git..."
PATCH_FILES=(
    infrastructure/api/deployment.yml
    infrastructure/kserve-proxy/kustomize/base/deployment.yaml
    infrastructure/kserve-proxy/kustomize/base/kustomization.yaml
    infrastructure/model-manager/manifests/apps/centraldashboard/upstream/base/deployment.yaml
)
for f in "${PATCH_FILES[@]}"; do
    git checkout -- "$f" 2>/dev/null || true
done

# ==============================================================================
# Patch backend API deployment
# ==============================================================================
echo ""
echo "Patching backend API deployment..."
if [ -f "infrastructure/api/deployment.yml" ]; then
    # Replace ACR image with local Kind image
    # Change: euldtshared.azurecr.io/_%ACR_REPOSITORY%_:_%CONTAINER_IMAGE_TOOL_BE_TAG%_
    # To: eu-ldt-ain-int:be-BUILD_ID (or whatever DOCKER_REPOSITORY is set to)
    sed -i "s|euldtshared.azurecr.io/_%ACR_REPOSITORY%_:_%CONTAINER_IMAGE_TOOL_BE_TAG%_|${REPOSITORY}:be-${BUILD_ID}|g" \
        infrastructure/api/deployment.yml

    # Change imagePullPolicy from Always to IfNotPresent for local images
    sed -i 's/imagePullPolicy: Always/imagePullPolicy: IfNotPresent/g' \
        infrastructure/api/deployment.yml

    # Remove or comment out imagePullSecrets (not needed for Kind)
    sed -i 's/imagePullSecrets:/# imagePullSecrets: # Disabled for local Kind/g' \
        infrastructure/api/deployment.yml
    sed -i 's/- name: acr-secret/# - name: acr-secret # Disabled for local Kind/g' \
        infrastructure/api/deployment.yml

    # Replace Keycloak placeholders with values from .env-deploy-local
    # KEYCLOAK_URL: base URL of the OIDC/Keycloak server (without realm path)
    # KEYCLOAK_REALM: realm name used to build the JWKS and issuer URLs
    KEYCLOAK_URL_VALUE="${OIDC_ISSUER_URL:-https://im-int.ldttoolbox.app}"
    KEYCLOAK_REALM_VALUE="${OIDC_REALM:-LDT}"

    sed -i "s|_%KEYCLOAK_URL%_|${KEYCLOAK_URL_VALUE}|g" \
        infrastructure/api/deployment.yml
    sed -i "s|_%KEYCLOAK_REALM%_|${KEYCLOAK_REALM_VALUE}|g" \
        infrastructure/api/deployment.yml

    echo "✓ Backend API deployment patched"
    echo "  KEYCLOAK_URL:   ${KEYCLOAK_URL_VALUE}"
    echo "  KEYCLOAK_REALM: ${KEYCLOAK_REALM_VALUE}"
fi

# ==============================================================================
# Patch KServe Proxy deployment
# ==============================================================================
echo ""
echo "Patching KServe Proxy deployment..."
if [ -f "infrastructure/kserve-proxy/kustomize/base/deployment.yaml" ]; then
    # Replace ACR image with local Kind image
    # Change: euldtshared.azurecr.io/_%ACR_REPOSITORY%_:_%CONTAINER_IMAGE_KSERVE_PROXY_TAG%_
    # To: eu-ldt-ain-int:kserve-proxy-BUILD_ID (or whatever DOCKER_REPOSITORY is set to)
    sed -i "s|euldtshared.azurecr.io/_%ACR_REPOSITORY%_:_%CONTAINER_IMAGE_KSERVE_PROXY_TAG%_|${REPOSITORY}:kserve-proxy-${BUILD_ID}|g" \
        infrastructure/kserve-proxy/kustomize/base/deployment.yaml

    # Change imagePullPolicy from Always to IfNotPresent
    sed -i 's/imagePullPolicy: Always/imagePullPolicy: IfNotPresent/g' \
        infrastructure/kserve-proxy/kustomize/base/deployment.yaml

    # Remove imagePullSecrets
    sed -i 's/imagePullSecrets:/# imagePullSecrets: # Disabled for local Kind/g' \
        infrastructure/kserve-proxy/kustomize/base/deployment.yaml
    sed -i 's/- name: acr-secret/# - name: acr-secret # Disabled for local Kind/g' \
        infrastructure/kserve-proxy/kustomize/base/deployment.yaml

    echo "✓ KServe Proxy deployment patched"
fi

# ==============================================================================
# Patch central dashboard deployment
# ==============================================================================
echo ""
echo "Patching central dashboard deployment..."
if [ -f "infrastructure/model-manager/manifests/apps/centraldashboard/upstream/base/deployment.yaml" ]; then
    # Replace ACR image with local Kind image
    # Change: euldtshared.azurecr.io/eu-ldt-ain-int
    # To: eu-ldt-ain-int:centraldashboard-BUILD_ID
    sed -i "s|image: euldtshared.azurecr.io/eu-ldt-ain-int$|image: ${REPOSITORY}:centraldashboard-${BUILD_ID}|g" \
        infrastructure/model-manager/manifests/apps/centraldashboard/upstream/base/deployment.yaml
    sed -i "s|image: euldtshared.azurecr.io/eu-ldt-ain-int\$|image: ${REPOSITORY}:centraldashboard-${BUILD_ID}|g" \
        infrastructure/model-manager/manifests/apps/centraldashboard/upstream/base/deployment.yaml

    # Add imagePullPolicy if not present
    if ! grep -q "imagePullPolicy" infrastructure/model-manager/manifests/apps/centraldashboard/upstream/base/deployment.yaml; then
        sed -i "/image: ${REPOSITORY}:centraldashboard-${BUILD_ID}/a\        imagePullPolicy: IfNotPresent" \
            infrastructure/model-manager/manifests/apps/centraldashboard/upstream/base/deployment.yaml
    fi

    echo "✓ Central dashboard deployment patched"
fi

# ==============================================================================
# Summary
# ==============================================================================
echo ""
echo "=========================================="
echo "Deployments patched for local Kind!"
echo "=========================================="
echo ""
echo "Patched images:"
echo "  - Backend API: ${REPOSITORY}:be-${BUILD_ID}"
echo "  - KServe Proxy: ${REPOSITORY}:kserve-proxy-${BUILD_ID}"
echo "  - Central Dashboard: ${REPOSITORY}:centraldashboard-${BUILD_ID}"
echo ""
echo "Changes made:"
echo "  - Restored originals from git (idempotent re-runs)"
echo "  - Replaced ACR registry with local repository name"
echo "  - Changed imagePullPolicy to IfNotPresent"
echo "  - Disabled imagePullSecrets"
echo "  - Replaced KEYCLOAK_URL and KEYCLOAK_REALM placeholders"
echo ""
