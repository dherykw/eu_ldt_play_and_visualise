#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo López Mosqueda

# ==============================================================================
# Script: 03-apply-manifests.sh
# Description: Generate values-local.yaml from .env and deploy the Helm chart.
#
# Chart:  infrastructure/chart/
# Values: CICD/local/values-local.yaml  (auto-generated, do not commit)
# ==============================================================================

set -euo pipefail

# Get the absolute path to this script's directory.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../../.." && pwd)"
ENV_FILE="$SCRIPT_DIR/../../.env"
CHART_DIR="$PROJECT_ROOT/infrastructure/chart"
VALUES_FILE="$SCRIPT_DIR/../../values-local.yaml"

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
echo -e "  STEP 3 - HELM DEPLOY"
echo -e "==============================================${NC}"
echo ""

command -v helm &>/dev/null || err "helm is not installed — https://helm.sh/docs/intro/install/"

# ==============================================================================
# Resolve image references
# ==============================================================================

USE_LOCAL="${USE_LOCAL_IMAGES:-false}"
USE_LOCAL="${USE_LOCAL//\'/}"   # strip any surrounding quotes that may come from .env

if [ "$USE_LOCAL" != "true" ]; then
    [ -n "${PV_BE_IMG_NAME:-}" ] || err "PV_BE_IMG_NAME must be set in .env"
    [ -n "${PV_BE_IMG_TAG:-}" ] || err "PV_BE_IMG_TAG must be set in .env"
    [ -n "${PV_FE_IMG_NAME:-}" ] || err "PV_FE_IMG_NAME must be set in .env"
    [ -n "${PV_FE_IMG_TAG:-}" ] || err "PV_FE_IMG_TAG must be set in .env"
fi
PV_BE_IMG_NAME="${PV_BE_IMG_NAME:-}"
PV_BE_IMG_TAG="${PV_BE_IMG_TAG:-}"
PV_FE_IMG_NAME="${PV_FE_IMG_NAME:-}"
PV_FE_IMG_TAG="${PV_FE_IMG_TAG:-}"
NAMESPACE="${NAMESPACE:-playvisualise}"

if [ "$USE_LOCAL" = "true" ]; then
    PULL_POLICY="Never"
else
    PULL_POLICY="IfNotPresent"
fi

echo "  Namespace  : $NAMESPACE"

if [ "$USE_LOCAL" = "true" ]; then
    echo "  Images     : local"
else
    echo "  Images     : Registry (${REGISTRY:-?})"
fi

echo "  PullPolicy : $PULL_POLICY"
echo ""

# ==============================================================================
# Generate values-local.yaml
# ==============================================================================
# Helm requires a values file with all configuration.
# We generate it here from the .env variables so there is no manual editing needed.

# Escapes characters that are special inside YAML double-quoted strings.
# Specifically: backslashes must be doubled (\ → \\) and double-quotes must be
# escaped (" → \"), otherwise the generated YAML would be syntactically invalid.
escape_yaml_value() {
    local value="${1:-}"
    printf '%s' "$value" | sed 's/\\/\\\\/g; s/"/\\"/g'
}

echo "  Generating values-local.yaml..."

cat > "$VALUES_FILE" <<EOF
# Auto-generated from .env — do not commit
postgres:
  user: "$(escape_yaml_value "${TOOL1_PG_USER:-postgres}")"
  password: "$(escape_yaml_value "${TOOL1_PG_PASSWORD:-}")"
  appUser: "$(escape_yaml_value "${TOOL1_APP_PG_USER:-app_user}")"
  appPassword: "$(escape_yaml_value "${TOOL1_APP_PG_PASSWORD:-}")"
  serviceHost: "$(escape_yaml_value "${TOOL1_PG_SERVICE_HOST:-localhost}")"

oauth2:
  baseUrl: "$(escape_yaml_value "${OAUTH2_BASE_URL:-}")"
  callbackUrl: "$(escape_yaml_value "${OAUTH2_CALLBACK_URL:-}")"
  clientSecret: "$(escape_yaml_value "${OAUTH2_CLIENT_SECRET:-}")"
  clientId: "$(escape_yaml_value "${OAUTH2_CLIENT_ID:-tool1}")"
  realm: "$(escape_yaml_value "${OAUTH2_REALM:-LDT}")"

app:
  hostname: "$(escape_yaml_value "${TOOL1_HOSTNAME:-}")"
  frontendUrl: "$(escape_yaml_value "${FRONTEND_URL:-}")"
  cookieDomain: "$(escape_yaml_value "${COOKIE_DOMAIN:-}")"
  toolsListApi: "$(escape_yaml_value "${TOOLS_LIST_API:-}")"
  marketplaceUrl: "$(escape_yaml_value "${MARKETPLACE_URL:-}")"
  apiBaseUrl: "$(escape_yaml_value "${TOOL1_API_BASE_URL:-}")"
  environmentName: local
  frontendPort: ${FRONTEND_PORT:-8080}
  privateMasterKey: "$(escape_yaml_value "${PRIVATE_MASTER_KEY:-}")"
  helperUrl: "$(escape_yaml_value "${TOOL1_HELPER_URL:-}")"
  supportUrl: "$(escape_yaml_value "${TOOL1_SUPPORT_URL:-}")"

logging:
  alloyExternalIp: "$(escape_yaml_value "${TOOL0_ALLOY_PIP:-}")"

images:
  useLocal: ${USE_LOCAL}
  pullPolicy: "${PULL_POLICY}"
  backend:
    image: "$(escape_yaml_value "${BACKEND_IMAGE:-}")"
    name: "$(escape_yaml_value "${PV_BE_IMG_NAME}")"
    tag: "$(escape_yaml_value "${PV_BE_IMG_TAG}")"
  frontend:
    image: "$(escape_yaml_value "${FRONTEND_IMAGE:-}")"
    name: "$(escape_yaml_value "${PV_FE_IMG_NAME}")"
    tag: "$(escape_yaml_value "${PV_FE_IMG_TAG}")"

registry:
  host: "$(escape_yaml_value "${REGISTRY:-}")"
  username: "$(escape_yaml_value "${REGISTRY_USERNAME:-}")"
  password: "$(escape_yaml_value "${REGISTRY_PASSWORD:-}")"
  repo: "$(escape_yaml_value "${REPO:-}")"
EOF

ok "values-local.yaml generated"

kubectl create namespace "$NAMESPACE" --dry-run=client -o yaml | kubectl apply -f - 2>/dev/null || true
kubectl label namespace "$NAMESPACE" app.kubernetes.io/managed-by=Helm --overwrite 2>/dev/null || true
kubectl annotate namespace "$NAMESPACE" \
    meta.helm.sh/release-name=tool1 \
    meta.helm.sh/release-namespace="$NAMESPACE" \
    --overwrite 2>/dev/null || true

# ==============================================================================
# Helm deploy
# ==============================================================================

echo ""
echo "  Running helm upgrade --install..."
echo ""

helm upgrade --install tool1 "$CHART_DIR" \
    --namespace "$NAMESPACE" \
    --create-namespace \
    --values "$VALUES_FILE" \
    --wait \
    --timeout 10m

echo ""
ok "Helm release deployed"

# ==============================================================================
# nginx-ingress: increase header/cookie buffers for Keycloak JWT tokens
# ==============================================================================
# JWT tokens from Keycloak are large (~4-8 KB each). The default nginx buffer
# (1k / 4×8k) causes "400 Request Header Or Cookie Too Large" after login.
# This ConfigMap is owned by the Minikube ingress addon (not by this Helm
# release), so it must be patched with kubectl rather than managed via Helm.

kubectl patch configmap ingress-nginx-controller \
    -n ingress-nginx \
    --type=merge \
    -p '{"data":{"hsts":"false","client-header-buffer-size":"64k","large-client-header-buffers":"4 64k"}}' \
    2>/dev/null && ok "nginx-ingress header buffers configured (64k)" || \
    warn "nginx-ingress ConfigMap not found — ingress addon may not be ready yet"

# ==============================================================================
# /etc/hosts
# ==============================================================================
# Add a hosts entry so the tool's hostname resolves to the Minikube IP.
# This is needed because the tool uses a real hostname (not localhost) for cookies and OAuth.

MINIKUBE_IP=$(minikube ip 2>/dev/null || echo "")
HOSTNAME="${TOOL1_HOSTNAME:-tool1.server.example}"

if [ -n "$MINIKUBE_IP" ]; then
    HOSTS_ENTRY="$MINIKUBE_IP  $HOSTNAME"

    if grep -qF "$HOSTNAME" /etc/hosts 2>/dev/null; then
        # The entry already exists — update it if the IP has changed.
        if grep -qF "$HOSTS_ENTRY" /etc/hosts; then
            ok "/etc/hosts already up to date"
        else
            sudo sed -i "/$HOSTNAME/c\\$HOSTS_ENTRY" /etc/hosts
            ok "/etc/hosts updated: $HOSTS_ENTRY"
        fi
    else
        echo "$HOSTS_ENTRY" | sudo tee -a /etc/hosts > /dev/null
        ok "/etc/hosts entry added: $HOSTS_ENTRY"
    fi
fi

echo ""
echo -e "${GREEN}=============================================="
echo -e "  ACCESS INFORMATION"
echo -e "==============================================${NC}"
echo ""
echo "  Minikube IP : ${MINIKUBE_IP:-<minikube-ip>}"
echo "  URL         : https://$HOSTNAME"
echo ""
ok "Step 3 complete"
