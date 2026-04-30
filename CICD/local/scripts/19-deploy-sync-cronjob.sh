#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pedro Sánchez

set -e

# ==============================================================================
# Script: 19-deploy-sync-cronjob.sh
# Description: Deploy the Keycloak-Kubeflow-GitLab sync CronJob
#              (mirrors the DeploySyncCronJob stage in build-and-deploy.yml)
# ==============================================================================

echo "=========================================="
echo "19 - DEPLOY KEYCLOAK-KUBEFLOW SYNC CRONJOB"
echo "=========================================="

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

if [ -f "$PROJECT_ROOT/.env-deploy-local" ]; then
    set -a
    source "$PROJECT_ROOT/.env-deploy-local"
    set +a
fi

# Validate required variables
for var in OIDC_ISSUER_URL OIDC_REALM GITLAB_EXTERNAL_URL; do
    if [ -z "${!var:-}" ]; then
        echo "Error: $var is not set in .env-deploy-local"
        exit 1
    fi
done

# Accept either KEYCLOAK_SERVICE_USER or TOOL_8_USERNAME
if [ -z "${KEYCLOAK_SERVICE_USER:-}" ] && [ -z "${TOOL_8_USERNAME:-}" ]; then
    echo "Error: KEYCLOAK_SERVICE_USER (or TOOL_8_USERNAME) is not set in .env-deploy-local"
    exit 1
fi
KEYCLOAK_SERVICE_USER="${KEYCLOAK_SERVICE_USER:-${TOOL_8_USERNAME}}"

# Accept either KEYCLOAK_SERVICE_PASSWORD or TOOL_8_PASSWORD
if [ -z "${KEYCLOAK_SERVICE_PASSWORD:-}" ] && [ -z "${TOOL_8_PASSWORD:-}" ]; then
    echo "Warning: KEYCLOAK_SERVICE_PASSWORD (or TOOL_8_PASSWORD) is not set in .env-deploy-local"
    read -s -p "Enter Keycloak service user password: " KEYCLOAK_SERVICE_PASSWORD
    echo ""
else
    KEYCLOAK_SERVICE_PASSWORD="${KEYCLOAK_SERVICE_PASSWORD:-${TOOL_8_PASSWORD}}"
fi

# Export variables needed by 15_sync_cronjob_config.sh
export OIDC_ISSUER_URL
export OIDC_REALM
export GITLAB_EXTERNAL_URL
export GITLAB_INTERNAL_URL

# Resolve effective GitLab URL for display
EFFECTIVE_GITLAB_URL="${GITLAB_INTERNAL_URL:-$GITLAB_EXTERNAL_URL}"

echo "Configuration:"
echo "  Keycloak: $OIDC_ISSUER_URL"
echo "  Realm:    $OIDC_REALM"
echo "  GitLab:   $EFFECTIVE_GITLAB_URL"
echo ""

# 1. Create ConfigMap from sync script
echo "Creating sync-script ConfigMap..."
kubectl create configmap sync-script \
    --namespace=kubeflow \
    --from-file=sync-keycloak-kubeflow.sh="$PROJECT_ROOT/scripts/sync-keycloak-kubeflow.sh" \
    --dry-run=client -o yaml | kubectl apply -f -
echo "✓ sync-script ConfigMap created"

# 2. Read GitLab API token (from existing secret or env var)
GITLAB_API_TOKEN=""
if kubectl get secret init-gitlab-access-token -n ainotebook &>/dev/null; then
    echo "Reading GitLab API token from init-gitlab-access-token..."
    GITLAB_API_TOKEN=$(kubectl get secret init-gitlab-access-token \
        -n ainotebook -o jsonpath='{.data.access_token}' | base64 -d)
elif kubectl get secret init-gitlab-access-token -n model-registry &>/dev/null; then
    echo "Reading GitLab API token from model-registry namespace..."
    GITLAB_API_TOKEN=$(kubectl get secret init-gitlab-access-token \
        -n model-registry -o jsonpath='{.data.access_token}' | base64 -d)
fi

if [ -z "$GITLAB_API_TOKEN" ]; then
    echo "Warning: GitLab API token not found in cluster."
    echo "  GitLab sync will be skipped at runtime (Kubeflow sync still works)."
    GITLAB_API_TOKEN="placeholder-set-after-gitlab-deploy"
fi

# 3. Create credentials secret
echo "Creating keycloak-sync-credentials secret..."
kubectl create secret generic keycloak-sync-credentials \
    --namespace=kubeflow \
    --from-literal=KEYCLOAK_SERVICE_USER="${KEYCLOAK_SERVICE_USER}" \
    --from-literal=KEYCLOAK_SERVICE_PASSWORD="${KEYCLOAK_SERVICE_PASSWORD}" \
    --from-literal=GITLAB_API_TOKEN="${GITLAB_API_TOKEN}" \
    --dry-run=client -o yaml | kubectl apply -f -
echo "✓ keycloak-sync-credentials secret created"

# 4. Generate manifests
echo ""
echo "Generating sync CronJob manifests..."
cd "$PROJECT_ROOT/infrastructure/model-manager/integration"
chmod +x 15_sync_cronjob_config.sh
./15_sync_cronjob_config.sh
cd "$PROJECT_ROOT"
echo "✓ Manifests generated"

# 5. Apply manifests
echo ""
echo "Applying sync manifests..."
MANIFEST_DIR="$PROJECT_ROOT/infrastructure/model-manager/manifests/apps/sync-cronjob"
kubectl apply -f "$MANIFEST_DIR/sync-serviceaccount.yaml"
kubectl apply -f "$MANIFEST_DIR/sync-clusterrole.yaml"
kubectl apply -f "$MANIFEST_DIR/sync-clusterrolebinding.yaml"
kubectl apply -f "$MANIFEST_DIR/sync-peer-authentication.yaml"
kubectl apply -f "$MANIFEST_DIR/sync-authorization-policy.yaml"
kubectl apply -f "$MANIFEST_DIR/sync-cronjob.yaml"
echo "✓ Sync manifests applied"

# 6. Apply NetworkPolicy (if exists)
NETPOL="$PROJECT_ROOT/infrastructure/security/networkpolicies/sync-cronjob-egress.yaml"
if [ -f "$NETPOL" ]; then
    echo ""
    echo "Applying sync CronJob NetworkPolicy..."
    kubectl apply -f "$NETPOL"
    echo "✓ NetworkPolicy applied"
fi

# 7. Verify
echo ""
echo "=========================================="
echo "Sync CronJob deployed:"
kubectl get cronjob keycloak-kubeflow-sync -n kubeflow
echo "=========================================="
