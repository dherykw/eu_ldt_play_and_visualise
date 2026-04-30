#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García

set -e

# ==============================================================================
# Script: 14-deploy-model-registry.sh
# Description: Deploy GitLab (Model Registry) using Helm
# ==============================================================================

echo "=========================================="
echo "14 - DEPLOY MODEL REGISTRY (GITLAB)"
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
NAMESPACE="ainotebook"
HELM_CHART_DIR="$PROJECT_ROOT/infrastructure/model-registry/helm"
VALUES_FILE="$HELM_CHART_DIR/values-cloud.yml"
TIMEOUT="15m"

# Export TAG and IMAGE_REPOSITORY for integration scripts
export TAG="${BUILD_ID:-local}"
export IMAGE_PULL_POLICY="${IMAGE_PULL_POLICY:-IfNotPresent}"
export IMAGE_REPOSITORY="${DOCKER_REPOSITORY:-eu-ldt-ain-int}"

echo "Configuration:"
echo "  Namespace: $NAMESPACE"
echo "  Helm chart: $HELM_CHART_DIR"
echo "  Values file: $VALUES_FILE"
echo "  GitLab domain: ${GITLAB_DOMAIN:-gitlab.example.com}"
echo "  TAG: $TAG"
echo "  IMAGE_REPOSITORY: $IMAGE_REPOSITORY"
echo ""

# Create namespace early so integration scripts can create Secrets/ConfigMaps in it
if ! kubectl get namespace "$NAMESPACE" &> /dev/null; then
    echo "Creating namespace $NAMESPACE..."
    kubectl create namespace "$NAMESPACE"
else
    echo "Namespace $NAMESPACE already exists"
fi

# Run integration patch scripts (matching Azure pipeline)
echo ""
echo "Running Model Registry integration patches..."
if [ -d "$PROJECT_ROOT/infrastructure/model-registry/integration" ]; then
    cd "$PROJECT_ROOT/infrastructure/model-registry/integration"
    if [ -f "patch.sh" ]; then
        chmod +x patch.sh *.sh 2>/dev/null || true
        ./patch.sh
        echo "✓ Model Registry integration patches applied"
    fi
    cd "$PROJECT_ROOT"
else
    echo "Warning: Model Registry integration directory not found"
fi

# Create ConfigMap with msdk-docs content
echo ""
echo "Creating msdk-docs ConfigMap..."
MSDK_DIR="$PROJECT_ROOT/documentation/msdk"
if [ -d "$MSDK_DIR" ]; then
    # Create tarball in temp directory
    TEMP_TARBALL=$(mktemp)
    tar -czf "$TEMP_TARBALL" -C "$PROJECT_ROOT/documentation" msdk

    # Create or update ConfigMap
    kubectl create configmap msdk-docs-content \
        --from-file=msdk-docs.tar.gz="$TEMP_TARBALL" \
        -n ainotebook \
        --dry-run=client -o yaml | kubectl apply -f -

    rm -f "$TEMP_TARBALL"
    echo "✓ msdk-docs ConfigMap created"
else
    echo "Warning: msdk documentation directory not found at $MSDK_DIR"
fi

# Check if Helm is installed
if ! command -v helm &> /dev/null; then
    echo "Error: Helm is not installed"
    echo "Install from: https://helm.sh/docs/intro/install/"
    exit 1
fi

# Navigate to Helm chart directory
if [ ! -d "$HELM_CHART_DIR" ]; then
    echo "Error: Helm chart directory not found at $HELM_CHART_DIR"
    exit 1
fi

cd "$HELM_CHART_DIR"

# Update Helm dependencies
echo "Updating Helm dependencies..."
helm dependency update . || echo "Warning: Failed to update dependencies, continuing..."

# Annotate cert-manager CRDs for Helm (required for GitLab chart compatibility)
echo ""
echo "Annotating cert-manager CRDs for Helm..."
ANNOTATE_SCRIPT="$PROJECT_ROOT/infrastructure/scripts/annotate-certmanager-crds.sh"
if [ -f "$ANNOTATE_SCRIPT" ]; then
    bash "$ANNOTATE_SCRIPT" || echo "Warning: Failed to annotate CRDs, continuing..."
else
    echo "Warning: Annotate script not found at $ANNOTATE_SCRIPT"
fi

# Generate SSH Host Keys for GitLab Shell (matching Azure pipeline step)
echo ""
echo "Generating SSH host keys for GitLab Shell..."
TEMP_DIR=$(mktemp -d)
cd "$TEMP_DIR"

ssh-keygen -t rsa -b 4096 -f ssh_host_rsa_key -N "" -q
ssh-keygen -t ecdsa -b 521 -f ssh_host_ecdsa_key -N "" -q
ssh-keygen -t ed25519 -f ssh_host_ed25519_key -N "" -q

echo "Deleting old host keys secret (if exists)..."
kubectl delete secret model-registry-gitlab-shell-host-keys -n "$NAMESPACE" --ignore-not-found=true || true

echo "Creating GitLab Shell host keys secret..."
kubectl create secret generic model-registry-gitlab-shell-host-keys -n "$NAMESPACE" \
  --from-file=ssh_host_rsa_key \
  --from-file=ssh_host_rsa_key.pub \
  --from-file=ssh_host_ecdsa_key \
  --from-file=ssh_host_ecdsa_key.pub \
  --from-file=ssh_host_ed25519_key \
  --from-file=ssh_host_ed25519_key.pub

cd "$PROJECT_ROOT"
rm -rf "$TEMP_DIR"
echo "✓ SSH host keys secret created successfully"

# Create SMTP password secret (if SMTP is enabled)
echo ""
if [ "${SMTP_ENABLED:-false}" = "true" ] && [ -n "${SMTP_PASSWORD:-}" ]; then
    echo "Creating GitLab SMTP password secret..."
    kubectl create secret generic gitlab-smtp-password \
        --from-literal=password="$SMTP_PASSWORD" \
        -n "$NAMESPACE" \
        --dry-run=client -o yaml | kubectl apply -f -
    echo "✓ SMTP password secret created"
else
    echo "SMTP disabled or no password provided, skipping SMTP secret creation"
fi

# Deploy GitLab using Helm
echo ""
echo "Deploying GitLab to namespace $NAMESPACE..."
echo "This may take several minutes..."

if [ -f "$VALUES_FILE" ]; then
    echo "Using values file: $VALUES_FILE"
    helm upgrade model-registry "$HELM_CHART_DIR" \
        --install \
        --namespace "$NAMESPACE" \
        --values "$VALUES_FILE" \
        --create-namespace \
        --wait \
        --timeout="$TIMEOUT" || echo "Warning: Helm upgrade may have timed out, checking status..."
else
    echo "Warning: Values file not found at $VALUES_FILE"
    echo "Using default values from chart..."
    helm upgrade model-registry "$HELM_CHART_DIR" \
        --install \
        --namespace "$NAMESPACE" \
        --create-namespace \
        --wait \
        --timeout="$TIMEOUT" || echo "Warning: Helm upgrade may have timed out, checking status..."
fi

# Check deployment status
echo ""
echo "Deployment status:"
kubectl get pods -n "$NAMESPACE"

# Retrieve initial root password
echo ""
echo "=========================================="
echo "GitLab Deployment Information"
echo "=========================================="

if kubectl get secret -n "$NAMESPACE" model-registry-gitlab-initial-root-password &> /dev/null; then
    ROOT_PASSWORD=$(kubectl get secret -n "$NAMESPACE" model-registry-gitlab-initial-root-password \
        -ojsonpath='{.data.password}' | base64 --decode 2>/dev/null || echo "Unable to decode")

    echo "GitLab root password: $ROOT_PASSWORD"
    echo ""
    echo "Access GitLab at: http://${GITLAB_DOMAIN:-gitlab.example.com}:${KIND_HTTP_PORT:-9080}"
    echo "Username: root"
    echo "Password: $ROOT_PASSWORD"
else
    echo "Warning: Could not find GitLab initial root password secret"
    echo "Check manually with:"
    echo "  kubectl get secret -n $NAMESPACE model-registry-gitlab-initial-root-password -ojsonpath='{.data.password}' | base64 --decode"
fi

echo ""
echo "To access GitLab, add this to your /etc/hosts:"
echo "  127.0.0.1 ${GITLAB_DOMAIN:-gitlab.example.com}"
echo ""
echo "=========================================="
echo ""
echo "=========================================="
echo "Applying post-deployment patches..."
echo "=========================================="

# Patch registry JWT realm for Kind cluster
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ -f "$SCRIPT_DIR/14.1-patch-registry-jwt-realm.sh" ]; then
    bash "$SCRIPT_DIR/14.1-patch-registry-jwt-realm.sh"
else
    echo "Warning: Registry JWT realm patch script not found"
fi


echo "Model Registry deployment completed!"
echo "=========================================="
