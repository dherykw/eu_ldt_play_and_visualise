#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pedro Sánchez

set -e

# ==============================================================================
# Script: 20-deploy-access-denied-page.sh
# Description: Deploy the 403 access-denied page and EnvoyFilter that redirects
#              authenticated users without AIN-KF-* groups.
# ==============================================================================

echo "=========================================="
echo "20 - DEPLOY ACCESS DENIED PAGE (403)"
echo "=========================================="

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

if [ -f "$PROJECT_ROOT/.env-deploy-local" ]; then
    set -a
    source "$PROJECT_ROOT/.env-deploy-local"
    set +a
fi

ACCESS_DENIED_DIR="$PROJECT_ROOT/infrastructure/access-denied-page"

if [ ! -f "$ACCESS_DENIED_DIR/kustomization.yaml" ]; then
    echo "Error: kustomization.yaml not found at $ACCESS_DENIED_DIR"
    exit 1
fi

# Build the Kubeflow logout redirect URL.
# KUBEFLOW_URL is the app URL to redirect back to after logout.
KUBEFLOW_URL="${KUBEFLOW_URL:-}"

if [ -n "$KUBEFLOW_URL" ]; then
    KUBEFLOW_LOGOUT_REDIRECT="${KUBEFLOW_URL}/"
else
    echo "Warning: KUBEFLOW_URL not set. Logout redirect will use /"
    KUBEFLOW_LOGOUT_REDIRECT="/"
fi

# GitLab logout URL (uses GitLab client ID and redirects back to GitLab)
OIDC_ISSUER="${OIDC_ISSUER:-}"
OIDC_GITLAB_CLIENT_ID="${OIDC_GITLAB_CLIENT_ID:-gitlab}"
GITLAB_EXTERNAL_URL="${GITLAB_EXTERNAL_URL:-}"
GITLAB_DOMAIN="${GITLAB_DOMAIN:-}"

if [ -n "$OIDC_ISSUER" ] && [ -n "$GITLAB_EXTERNAL_URL" ]; then
    GITLAB_KEYCLOAK_LOGOUT_URL="${OIDC_ISSUER}/protocol/openid-connect/logout?client_id=${OIDC_GITLAB_CLIENT_ID}&post_logout_redirect_uri=${GITLAB_EXTERNAL_URL}/"
else
    echo "Warning: OIDC_ISSUER or GITLAB_EXTERNAL_URL not set. GitLab logout will redirect to /"
    GITLAB_KEYCLOAK_LOGOUT_URL="/"
fi

echo "Configuration:"
echo "  Manifests:          $ACCESS_DENIED_DIR"
echo "  Namespace:          istio-system"
echo "  Kubeflow Redirect:  $KUBEFLOW_LOGOUT_REDIRECT"
echo "  GitLab Logout:      $GITLAB_KEYCLOAK_LOGOUT_URL"
echo "  GitLab Domain:      $GITLAB_DOMAIN"
echo ""

# Verify istio-ingressgateway is running
echo "Checking istio-ingressgateway..."
if ! kubectl get deployment istio-ingressgateway -n istio-system &>/dev/null; then
    echo "Error: istio-ingressgateway not found. Deploy Kubeflow first."
    exit 1
fi
echo "✓ istio-ingressgateway found"

# Inject logout URLs into configmaps.
echo ""
echo "Creating ConfigMaps with logout URLs..."

# Escape '&' for sed replacement string (& means "matched text" in sed)
ESCAPED_GITLAB_URL=$(echo "$GITLAB_KEYCLOAK_LOGOUT_URL" | sed 's|&|\\&|g')
ESCAPED_KUBEFLOW_REDIRECT=$(echo "$KUBEFLOW_LOGOUT_REDIRECT" | sed 's|&|\\&|g')

# HTML ConfigMap (inject GitLab domain for JS hostname detection)
TEMP_HTML=$(mktemp)
sed -e "s|__GITLAB_DOMAIN__|${GITLAB_DOMAIN}|g" \
    "$ACCESS_DENIED_DIR/403.html" > "$TEMP_HTML"
kubectl create configmap access-denied-html \
    --namespace=istio-system \
    --from-file=403.html="$TEMP_HTML" \
    --dry-run=client -o yaml | kubectl apply -f -
rm -f "$TEMP_HTML"
echo "✓ HTML ConfigMap created"

# Nginx ConfigMap (inject Kubeflow redirect and GitLab logout URLs)
TEMP_NGINX=$(mktemp)
sed -e "s|__KUBEFLOW_LOGOUT_REDIRECT__|${ESCAPED_KUBEFLOW_REDIRECT}|g" \
    -e "s|__GITLAB_KEYCLOAK_LOGOUT_URL__|${ESCAPED_GITLAB_URL}|g" \
    "$ACCESS_DENIED_DIR/configmap-nginx.yaml" > "$TEMP_NGINX"
kubectl apply -f "$TEMP_NGINX"
rm -f "$TEMP_NGINX"
echo "✓ Nginx ConfigMap created"

# Patch the oauth2-proxy AuthorizationPolicy to exclude /access-denied paths.
# Without this, OAuth2 Proxy tries to authenticate requests to /access-denied,
# causing a redirect loop on logout.
echo ""
echo "Patching oauth2-proxy AuthorizationPolicy..."
if kubectl get authorizationpolicy istio-ingressgateway-oauth2-proxy -n istio-system &>/dev/null; then
    CURRENT_NOTPATHS=$(kubectl get authorizationpolicy istio-ingressgateway-oauth2-proxy \
        -n istio-system -o jsonpath='{.spec.rules[0].to[0].operation.notPaths}')
    if echo "$CURRENT_NOTPATHS" | grep -q "/access-denied"; then
        echo "✓ /access-denied already excluded in oauth2-proxy policy"
    else
        kubectl patch authorizationpolicy istio-ingressgateway-oauth2-proxy \
            -n istio-system --type=json \
            -p '[{"op":"add","path":"/spec/rules/0/to/0/operation/notPaths/-","value":"/access-denied"},{"op":"add","path":"/spec/rules/0/to/0/operation/notPaths/-","value":"/access-denied/*"}]'
        echo "✓ oauth2-proxy AuthorizationPolicy patched"
    fi
else
    echo "Warning: istio-ingressgateway-oauth2-proxy not found, skipping patch"
fi

# Apply remaining resources via kustomize.
echo ""
echo "Applying access-denied-page manifests..."
kubectl apply -k "$ACCESS_DENIED_DIR"
echo "✓ Manifests applied"

# Restart to pick up new ConfigMap content
kubectl rollout restart deployment access-denied-page -n istio-system
echo ""
echo "Waiting for access-denied-page deployment..."
kubectl wait --for=condition=available --timeout=60s \
    deployment/access-denied-page -n istio-system
echo "✓ access-denied-page is ready"

# Verify
echo ""
echo "=========================================="
echo "Access denied page deployed:"
kubectl get deployment,svc access-denied-page -n istio-system
echo ""
echo "EnvoyFilter:"
kubectl get envoyfilter require-kubeflow-group -n istio-system
echo ""
echo "AuthorizationPolicy (updated):"
kubectl get authorizationpolicy istio-ingressgateway-require-jwt -n istio-system
echo "=========================================="
