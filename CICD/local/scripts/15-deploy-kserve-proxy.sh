#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García

set -e

# ==============================================================================
# Script: 15-deploy-kserve-proxy.sh
# Description: Deploy KServe Proxy to Kind cluster
# ==============================================================================

echo "=========================================="
echo "15 - DEPLOY KSERVE PROXY"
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
KUSTOMIZE_BASE="$PROJECT_ROOT/infrastructure/kserve-proxy/kustomize/base"

# Export TAG and IMAGE_REPOSITORY for integration scripts
export TAG="${BUILD_ID:-local}"
export IMAGE_PULL_POLICY="${IMAGE_PULL_POLICY:-IfNotPresent}"
export IMAGE_REPOSITORY="${DOCKER_REPOSITORY:-eu-ldt-ain-int}"

echo "Configuration:"
echo "  Project root: $PROJECT_ROOT"
echo "  Kustomize base: $KUSTOMIZE_BASE"
echo "  TAG: $TAG"
echo "  IMAGE_REPOSITORY: $IMAGE_REPOSITORY"
echo ""

cd "$PROJECT_ROOT"

# Run integration patch scripts (matching Azure pipeline)
echo ""
echo "Running KServe Proxy integration patches..."
if [ -d "$PROJECT_ROOT/infrastructure/kserve-proxy/integration" ]; then
    cd "$PROJECT_ROOT/infrastructure/kserve-proxy/integration"
    if [ -f "patch.sh" ]; then
        chmod +x patch.sh *.sh 2>/dev/null || true
        ./patch.sh
        echo "✓ KServe Proxy integration patches applied"
    fi
    cd "$PROJECT_ROOT"
else
    echo "Warning: KServe Proxy integration directory not found"
fi

# Check if kustomize exists
if ! command -v kustomize &> /dev/null && [ ! -f "$PROJECT_ROOT/bin/kustomize" ]; then
    echo "Error: kustomize not found"
    exit 1
fi

# Deploy KServe Proxy using kustomize
echo "Deploying KServe Proxy..."

if [ ! -d "$KUSTOMIZE_BASE" ]; then
    echo "Error: Kustomize base directory not found at $KUSTOMIZE_BASE"
    exit 1
fi

cd "$KUSTOMIZE_BASE"

if command -v kustomize &> /dev/null; then
    kustomize build . | kubectl apply -f -
elif [ -f "$PROJECT_ROOT/bin/kustomize" ]; then
    "$PROJECT_ROOT/bin/kustomize" build . | kubectl apply -f -
fi

# Wait for deployment
echo ""
echo "Waiting for KServe Proxy deployment to be ready..."
kubectl wait --for=condition=Available deployment/kserve-proxy -n kserve --timeout=5m 2>/dev/null || \
    kubectl wait --for=condition=Available deployment/kserve-proxy -n kubeflow --timeout=5m 2>/dev/null || \
    echo "Warning: Could not wait for kserve-proxy deployment"

# Check status
echo ""
echo "=========================================="
echo "KServe Proxy Deployment Status"
echo "=========================================="

kubectl get pods -l app=kserve-proxy --all-namespaces 2>/dev/null || echo "No kserve-proxy pods found"
kubectl get svc -l app=kserve-proxy --all-namespaces 2>/dev/null || echo "No kserve-proxy services found"

# Mount OIDC issuer root CA in Istiod so it can fetch the JWKS from the
# external Keycloak endpoint over HTTPS.
echo ""
echo "Mounting OIDC issuer CA in Istiod..."
OIDC_ISSUER_HOST=$(echo "${OIDC_ISSUER_URL:-${OIDC_ISSUER:-}}" | sed -E 's|https?://([^/]+).*|\1|')

if [ -z "$OIDC_ISSUER_HOST" ]; then
    echo "Warning: OIDC_ISSUER_URL not set — skipping CA mount"
else
    CUSTOM_CA=$(echo | openssl s_client -connect "${OIDC_ISSUER_HOST}:443" \
        -servername "$OIDC_ISSUER_HOST" -showcerts 2>/dev/null \
        | awk 'BEGIN{n=0} /-----BEGIN CERTIFICATE-----/{n++; cert=""} {cert=cert $0 "\n"} /-----END CERTIFICATE-----/{last=cert} END{printf "%s", last}')

    if [ -z "$CUSTOM_CA" ]; then
        echo "Warning: Could not extract CA from ${OIDC_ISSUER_HOST} — skipping"
    else
        echo "Root CA extracted from ${OIDC_ISSUER_HOST}"

        ISTIOD_POD=$(kubectl get pods -n istio-system -l app=istiod -o jsonpath='{.items[0].metadata.name}' 2>/dev/null)
        if [ -z "$ISTIOD_POD" ]; then
            echo "Warning: istiod pod not found — skipping CA mount"
        else
            kubectl exec -n istio-system "$ISTIOD_POD" -- \
                cat /etc/ssl/certs/ca-certificates.crt > /tmp/ca-bundle.crt
            echo "$CUSTOM_CA" >> /tmp/ca-bundle.crt

            kubectl create configmap oidc-issuer-ca-bundle -n istio-system \
                --from-file=ca-certificates.crt=/tmp/ca-bundle.crt \
                --dry-run=client -o yaml | kubectl apply -f -

            kubectl patch deployment istiod -n istio-system --type=strategic -p '{
              "spec": {
                "template": {
                  "spec": {
                    "volumes": [{
                      "name": "oidc-ca-bundle",
                      "configMap": {"name": "oidc-issuer-ca-bundle"}
                    }],
                    "containers": [{
                      "name": "discovery",
                      "volumeMounts": [{
                        "name": "oidc-ca-bundle",
                        "mountPath": "/etc/ssl/certs/ca-certificates.crt",
                        "subPath": "ca-certificates.crt",
                        "readOnly": true
                      }]
                    }]
                  }
                }
              }
            }'

            kubectl rollout status deployment/istiod -n istio-system --timeout=3m || true
            rm -f /tmp/ca-bundle.crt
            echo "OIDC issuer CA mounted in Istiod"

            echo "Restarting ingressgateway to pick up refreshed JWKS..."
            kubectl rollout restart deployment/istio-ingressgateway -n istio-system
            kubectl rollout status deployment/istio-ingressgateway -n istio-system --timeout=3m || true
            echo "Ingressgateway restarted"
        fi
    fi
fi

echo ""
echo "=========================================="
echo "KServe Proxy deployment completed!"
echo "=========================================="
