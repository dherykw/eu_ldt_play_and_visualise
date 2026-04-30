#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Alejandro Lalaguna
# - Pablo García

# ==============================================================================
# Script: 03-apply-manifests.sh
# Description: Render Kubernetes manifest templates (_%VAR%_ placeholders) with
#              values from CICD/local/.env and apply them to the Minikube cluster.
#
# Manifests source: infrastructure/prod/manifests/
# Rendered output:  CICD/local/rendered/
# ==============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/../.env"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"
MANIFESTS_DIR="$PROJECT_ROOT/infrastructure/prod/manifests"
RENDERED_DIR="$SCRIPT_DIR/../rendered"

if [ -z "${NAMESPACE:-}" ] && [ -f "$ENV_FILE" ]; then
    set -a; source "$ENV_FILE"; set +a
fi

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

ok()   { echo -e "${GREEN}  ✓ $1${NC}"; }
warn() { echo -e "${YELLOW}  ⚠ $1${NC}"; }
err()  { echo -e "${RED}  ✗ $1${NC}"; exit 1; }

echo ""
echo -e "${BLUE}=============================================="
echo -e "  STEP 3 - RENDER TEMPLATES AND APPLY MANIFESTS"
echo -e "==============================================${NC}"
echo ""

[ -d "$MANIFESTS_DIR" ] || err "Manifests directory not found: $MANIFESTS_DIR"

mkdir -p "$RENDERED_DIR"

# ==============================================================================
# Resolve image references
# ==============================================================================

USE_LOCAL_IMAGES="${USE_LOCAL_IMAGES:-false}"
CONTAINER_IMAGE_TOOL_BE_TAG="${CONTAINER_IMAGE_TOOL_BE_TAG:-latest}"
CONTAINER_IMAGE_TOOL_FE_TAG="${CONTAINER_IMAGE_TOOL_FE_TAG:-latest}"

if [ "$USE_LOCAL_IMAGES" = "true" ]; then
    FULL_BACKEND_IMAGE="${BACKEND_IMAGE:?BACKEND_IMAGE must be set}"
    FULL_FRONTEND_IMAGE="${FRONTEND_IMAGE:?FRONTEND_IMAGE must be set}"
    PULL_POLICY="${IMAGE_PULL_POLICY:-Never}"
else
    REGISTRY="${REGISTRY:?REGISTRY must be set}"
    FULL_BACKEND_IMAGE="${REGISTRY}/${REPO_BACKEND:?REPO_BACKEND must be set}:${CONTAINER_IMAGE_TOOL_BE_TAG}"
    FULL_FRONTEND_IMAGE="${REGISTRY}/${REPO_FRONTEND:?REPO_FRONTEND must be set}:${CONTAINER_IMAGE_TOOL_FE_TAG}"
    PULL_POLICY="${IMAGE_PULL_POLICY:-Always}"
fi

NAMESPACE="${NAMESPACE:-playvisualise}"

echo "  Namespace:  $NAMESPACE"
echo "  Backend:    $FULL_BACKEND_IMAGE"
echo "  Frontend:   $FULL_FRONTEND_IMAGE"
echo "  PullPolicy: $PULL_POLICY"
echo ""

# ==============================================================================
# Template rendering
# ==============================================================================

render() {
    local src="$1"
    local dst="$2"

    sed \
        -e "s|_%NAMESPACE%_|${NAMESPACE}|g" \
        -e "s|_%TOOL1_PG_USER%_|${TOOL1_PG_USER:-postgres}|g" \
        -e "s|_%TOOL1_APP_PG_USER%_|${TOOL1_APP_PG_USER:-app_user}|g" \
        -e "s|_%TOOL1_PG_SERVICE_HOST%_|${TOOL1_PG_SERVICE_HOST:-localhost}|g" \
        -e "s|_%DB_USERNAME%_|${TOOL1_APP_PG_USER:-app_user}|g" \
        -e "s|_%TOOL1_PG_PASSWORD%_|${TOOL1_PG_PASSWORD:-}|g" \
        -e "s|_%TOOL1_APP_PG_PASSWORD%_|${TOOL1_APP_PG_PASSWORD:-}|g" \
        -e "s|_%DB_PASSWORD%_|${TOOL1_APP_PG_PASSWORD:-}|g" \
        -e "s|_%OAUTH2_BASE_URL%_|${OAUTH2_BASE_URL:-}|g" \
        -e "s|_%OAUTH2_CALLBACK_URL%_|${OAUTH2_CALLBACK_URL:-}|g" \
        -e "s|_%OAUTH2_CLIENT_ID%_|${OAUTH2_CLIENT_ID:-tool1}|g" \
        -e "s|_%OAUTH2_REALM%_|${OAUTH2_REALM:-LDT}|g" \
        -e "s|_%OAUTH2_CLIENT_SECRET%_|${OAUTH2_CLIENT_SECRET:-}|g" \
        -e "s|_%FRONTEND_URL%_|${FRONTEND_URL:-}|g" \
        -e "s|_%TOOL1_HOSTNAME%_|${TOOL1_HOSTNAME:-}|g" \
        -e "s|_%COOKIE_DOMAIN%_|${COOKIE_DOMAIN:-}|g" \
        -e "s|_%TOOLS_LIST_API%_|${TOOLS_LIST_API:-}|g" \
        -e "s|_%TOOL1_API_BASE_URL%_|${TOOL1_API_BASE_URL:-}|g" \
        -e "s|_%BACKEND_IMAGE%_|${FULL_BACKEND_IMAGE}|g" \
        -e "s|_%FRONTEND_IMAGE%_|${FULL_FRONTEND_IMAGE}|g" \
        -e "s|_%IMAGE_PULL_POLICY%_|${PULL_POLICY}|g" \
        -e "s|_%CONTAINER_IMAGE_TOOL_BE_TAG%_|${CONTAINER_IMAGE_TOOL_BE_TAG}|g" \
        -e "s|_%CONTAINER_IMAGE_TOOL_FE_TAG%_|${CONTAINER_IMAGE_TOOL_FE_TAG}|g" \
        "$src" > "$dst"

    echo -e "  ${CYAN}→${NC} $(basename "$src")"
}

echo "  Rendering manifests..."
render "$MANIFESTS_DIR/namespace.yml"                  "$RENDERED_DIR/namespace.yml"
render "$MANIFESTS_DIR/configMap.yml"                  "$RENDERED_DIR/configMap.yml"
render "$MANIFESTS_DIR/tool1-fe-config-configmap.yaml" "$RENDERED_DIR/tool1-fe-config-configmap.yaml"
render "$MANIFESTS_DIR/secretsMap.yml"                 "$RENDERED_DIR/secretsMap.yml"
render "$MANIFESTS_DIR/file-storage.yml"               "$RENDERED_DIR/file-storage.yml"
render "$MANIFESTS_DIR/statefulSet.yml"                "$RENDERED_DIR/statefulSet.yml"
render "$MANIFESTS_DIR/service.yml"                    "$RENDERED_DIR/service.yml"
render "$MANIFESTS_DIR/ingress.yml"                    "$RENDERED_DIR/ingress.yml"

# ACR pull secret (not needed for local images)
if [ "$USE_LOCAL_IMAGES" != "true" ]; then
    echo -e "  ${CYAN}→${NC} acr-secret (generated)"
    ACR_JSON=$(printf '{"auths":{"%s":{"username":"%s","password":"%s"}}}' \
        "$REGISTRY" "$ACR_USERNAME" "$ACR_PASSWORD")
    ACR_B64=$(echo -n "$ACR_JSON" | base64 | tr -d '\n')
    cat > "$RENDERED_DIR/acr-secret.yml" <<EOF
apiVersion: v1
kind: Secret
metadata:
  name: acr-secret
  namespace: ${NAMESPACE}
type: kubernetes.io/dockerconfigjson
data:
  .dockerconfigjson: ${ACR_B64}
EOF
fi

# ==============================================================================
# Apply to cluster
# ==============================================================================

echo ""
echo "  Applying to cluster..."
echo ""

kubectl apply -f "$RENDERED_DIR/namespace.yml"
kubectl apply -f "$RENDERED_DIR/configMap.yml"
kubectl apply -f "$RENDERED_DIR/tool1-fe-config-configmap.yaml"
kubectl apply -f "$RENDERED_DIR/secretsMap.yml"
kubectl apply -f "$RENDERED_DIR/file-storage.yml"

if [ "$USE_LOCAL_IMAGES" != "true" ]; then
    kubectl apply -f "$RENDERED_DIR/acr-secret.yml"
fi

kubectl apply -f "$RENDERED_DIR/service.yml"
kubectl apply -f "$RENDERED_DIR/statefulSet.yml"
kubectl apply -f "$RENDERED_DIR/ingress.yml"

# ==============================================================================
# Wait and show access info
# ==============================================================================

echo ""
echo "  Waiting for pod to be ready..."
kubectl rollout status statefulset/tool1 -n "$NAMESPACE" --timeout=120s \
    || warn "Pod not ready within 2 min — check: kubectl get pods -n $NAMESPACE"

echo ""
ok "Manifests applied"

MINIKUBE_IP=$(minikube ip 2>/dev/null || echo "<minikube-ip>")
echo ""
echo -e "${GREEN}=============================================="
echo -e "  ACCESS INFORMATION"
echo -e "==============================================${NC}"
echo ""
echo "  Minikube IP : $MINIKUBE_IP"
echo "  Hostname    : ${TOOL1_HOSTNAME:-tool1.server.example}"
echo ""
echo -e "  Add to /etc/hosts:"
echo "    $MINIKUBE_IP  ${TOOL1_HOSTNAME:-tool1.server.example}"
echo ""
echo "  URL: https://${TOOL1_HOSTNAME:-tool1.server.example}"
echo ""
ok "Step 3 complete"
