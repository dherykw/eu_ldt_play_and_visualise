#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Alejandro Lalaguna
# - Pablo García

set -e

# ==============================================================================
# Script: 17-deploy-swagger-docs.sh
# Description: Deploy Swagger API Documentation to Kind cluster
# ==============================================================================

echo "=========================================="
echo "17 - DEPLOY SWAGGER API DOCUMENTATION"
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
SWAGGER_DIR="$PROJECT_ROOT/infrastructure/swagger-docs"
KUBEFLOW_DOMAIN="${KUBEFLOW_DOMAIN:-kubeflow.example.com}"
GITLAB_DOMAIN="${GITLAB_DOMAIN:-gitlab.example.com}"

echo "Configuration:"
echo "  Project root: $PROJECT_ROOT"
echo "  Swagger directory: $SWAGGER_DIR"
echo "  Kubeflow domain: $KUBEFLOW_DOMAIN"
echo "  GitLab domain: $GITLAB_DOMAIN"
echo ""

cd "$PROJECT_ROOT"

# Check if swagger-docs directory exists
if [ ! -d "$SWAGGER_DIR" ]; then
    echo "Error: Swagger docs directory not found at $SWAGGER_DIR"
    exit 1
fi

# Check if kustomize exists
if ! command -v kustomize &> /dev/null; then
    echo "Installing kustomize..."
    KUSTOMIZE_DIR="$PROJECT_ROOT/bin"
    mkdir -p "$KUSTOMIZE_DIR"

    curl -s "https://raw.githubusercontent.com/kubernetes-sigs/kustomize/release-kustomize-v5.3/hack/install_kustomize.sh" | bash

    if [ -f "./kustomize" ]; then
        mv ./kustomize "$KUSTOMIZE_DIR/"
        export PATH="$KUSTOMIZE_DIR:$PATH"
        echo "✓ kustomize installed"
    fi
fi

# Replace tokens in ingress.yaml for local deployment
echo ""
echo "Replacing domain tokens in ingress.yaml..."
cd "$SWAGGER_DIR"

# Create a backup and replace tokens
cp ingress.yaml ingress.yaml.bak
sed -i "s/__KUBEFLOW_DOMAIN__/${KUBEFLOW_DOMAIN}/g" ingress.yaml
sed -i "s/__GITLAB_DOMAIN__/${GITLAB_DOMAIN}/g" ingress.yaml

echo "✓ Tokens replaced in ingress.yaml"
echo "  - __KUBEFLOW_DOMAIN__ -> $KUBEFLOW_DOMAIN"
echo "  - __GITLAB_DOMAIN__ -> $GITLAB_DOMAIN"

# Deploy using kustomize
echo ""
echo "Deploying Swagger API Documentation..."

if command -v kustomize &> /dev/null; then
    kubectl apply -k . || {
        echo "Failed to deploy swagger docs"
        # Restore backup
        mv ingress.yaml.bak ingress.yaml
        exit 1
    }
elif [ -f "$PROJECT_ROOT/bin/kustomize" ]; then
    kubectl apply -k . || {
        echo "Failed to deploy swagger docs"
        # Restore backup
        mv ingress.yaml.bak ingress.yaml
        exit 1
    }
else
    echo "Error: kustomize not found"
    mv ingress.yaml.bak ingress.yaml
    exit 1
fi

# Restore original ingress.yaml (with tokens) for version control
mv ingress.yaml.bak ingress.yaml

echo "✓ Swagger documentation manifests applied"

# Apply Istio VirtualService for Kind cluster (routes through Istio Gateway)
# This is needed because Kind routes traffic through Istio, not nginx ingress directly
echo ""
echo "Applying Istio VirtualService for Kind cluster..."
kubectl apply -f - <<EOF
# VirtualService for Istio-based clusters (Kind local)
# This routes /docs traffic through Istio Gateway to swagger-docs service
apiVersion: networking.istio.io/v1alpha3
kind: VirtualService
metadata:
  name: swagger-docs
  namespace: kubeflow
spec:
  gateways:
  - kubeflow-gateway
  hosts:
  - "*"
  http:
  - match:
    - uri:
        prefix: /docs
    rewrite:
      uri: /
    route:
    - destination:
        host: swagger-docs.kubeflow.svc.cluster.local
        port:
          number: 80
EOF

echo "✓ Istio VirtualService applied for swagger-docs"

# Apply NetworkPolicy to allow traffic from nginx-ingress and istio
# This is needed because kubeflow namespace has NetworkPolicies that block external traffic
echo ""
echo "Applying NetworkPolicy for swagger-docs..."
kubectl apply -f - <<EOF
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: swagger-docs
  namespace: kubeflow
spec:
  podSelector:
    matchLabels:
      app: swagger-docs
  policyTypes:
  - Ingress
  ingress:
  # Allow from nginx-ingress controller
  - from:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: ingress-nginx
  # Allow from istio-system (istio-ingressgateway)
  - from:
    - namespaceSelector:
        matchLabels:
          kubernetes.io/metadata.name: istio-system
  # Allow from same namespace (kubeflow)
  - from:
    - podSelector: {}
EOF

echo "✓ NetworkPolicy applied for swagger-docs"

# Wait for deployment to be ready
echo ""
echo "Waiting for swagger-docs deployment to be ready..."
kubectl rollout status deployment/swagger-docs -n kubeflow --timeout=3m || true

# Check deployment status
echo ""
echo "=========================================="
echo "Swagger Documentation Deployment Status"
echo "=========================================="

echo ""
echo "Deployment:"
kubectl get deployment swagger-docs -n kubeflow 2>/dev/null || echo "Deployment not found"

echo ""
echo "Pods:"
kubectl get pods -n kubeflow -l app=swagger-docs 2>/dev/null || echo "No swagger-docs pods found"

echo ""
echo "Services:"
kubectl get svc swagger-docs -n kubeflow 2>/dev/null || echo "Service not found"

echo ""
echo "Ingress:"
kubectl get ingress -n kubeflow 2>/dev/null | grep -E "swagger|NAME" || echo "No swagger ingress found"

echo ""
echo "ConfigMaps:"
kubectl get configmap -n kubeflow 2>/dev/null | grep -E "swagger|NAME" || echo "No swagger configmaps found"

echo ""
echo "VirtualService (Istio):"
kubectl get virtualservice swagger-docs -n kubeflow 2>/dev/null || echo "VirtualService not found"

echo ""
echo "NetworkPolicy:"
kubectl get networkpolicy swagger-docs -n kubeflow 2>/dev/null || echo "NetworkPolicy not found"

echo ""
echo "=========================================="
echo "Swagger Documentation deployed successfully!"
echo "=========================================="
echo ""
echo "Access URLs (add to /etc/hosts if needed):"
echo "  Kubeflow API Docs: https://${KUBEFLOW_DOMAIN}:${KIND_HTTPS_PORT:-9443}/docs/"
echo "  GitLab API Docs: https://${GITLAB_DOMAIN}:${KIND_HTTPS_PORT:-9443}/docs/"
echo ""
echo "=========================================="
