#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García

set -e

# ==============================================================================
# Script: 02-install-reflector.sh
# Description: Install Reflector for automatic secret/configmap replication
# ==============================================================================

echo "=========================================="
echo "02 - INSTALL REFLECTOR"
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
REFLECTOR_VERSION="${REFLECTOR_VERSION:-9.1.45}"
REFLECTOR_NAMESPACE="kube-system"
VALUES_FILE="$PROJECT_ROOT/infrastructure/security/reflector/values-local.yml"

echo "Configuration:"
echo "  Reflector version: $REFLECTOR_VERSION"
echo "  Namespace: $REFLECTOR_NAMESPACE"
echo "  Values file: $VALUES_FILE"
echo ""

# Check if kubectl is available
if ! command -v kubectl &> /dev/null; then
    echo "Error: kubectl is not installed"
    exit 1
fi

# Check if helm is available
if ! command -v helm &> /dev/null; then
    echo "Error: helm is not installed"
    echo "Install with: curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash"
    exit 1
fi

# Check if cluster is accessible
if ! kubectl cluster-info &> /dev/null; then
    echo "Error: Cannot connect to Kubernetes cluster"
    exit 1
fi

# Add Reflector Helm repository
echo "Adding Reflector Helm repository..."
helm repo add emberstack https://emberstack.github.io/helm-charts 2>/dev/null || true
helm repo update emberstack
echo "✓ Helm repository added"

# Check if Reflector is already installed
if helm list -n "$REFLECTOR_NAMESPACE" | grep -q "^reflector"; then
    echo ""
    echo "Reflector is already installed"
    read -p "Upgrade to version $REFLECTOR_VERSION? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "Upgrading Reflector..."
        helm upgrade reflector emberstack/reflector \
            --version "$REFLECTOR_VERSION" \
            --namespace "$REFLECTOR_NAMESPACE" \
            --values "$VALUES_FILE" \
            --wait \
            --timeout 5m
        echo "✓ Reflector upgraded"
    else
        echo "Skipping upgrade"
        exit 0
    fi
else
    echo ""
    echo "Installing Reflector..."
    helm install reflector emberstack/reflector \
        --version "$REFLECTOR_VERSION" \
        --namespace "$REFLECTOR_NAMESPACE" \
        --create-namespace \
        --values "$VALUES_FILE" \
        --wait \
        --timeout 5m
    echo "✓ Reflector installed"
fi

# Wait for Reflector to be ready
echo ""
echo "Waiting for Reflector to be ready..."
kubectl wait --for=condition=available --timeout=120s \
    deployment/reflector -n "$REFLECTOR_NAMESPACE" || echo "Warning: Reflector not ready yet"

# Verify installation
echo ""
echo "Verifying Reflector installation..."
if kubectl get deployment reflector -n "$REFLECTOR_NAMESPACE" &> /dev/null; then
    echo "✓ Reflector deployment found"
    kubectl get pods -n "$REFLECTOR_NAMESPACE" -l app.kubernetes.io/name=reflector
else
    echo "✗ Reflector deployment not found"
    exit 1
fi

echo ""
echo "=========================================="
echo "Reflector installation completed!"
echo "=========================================="
echo ""
echo "Usage:"
echo "To enable secret replication, add this annotation to your source secret:"
echo ""
echo "  metadata:"
echo "    annotations:"
echo "      reflector.v1.k8s.emberstack.com/reflection-allowed: \"true\""
echo "      reflector.v1.k8s.emberstack.com/reflection-allowed-namespaces: \"namespace1,namespace2\""
echo ""
echo "Or for auto-reflection to all namespaces matching a pattern:"
echo ""
echo "  metadata:"
echo "    annotations:"
echo "      reflector.v1.k8s.emberstack.com/reflection-auto-enabled: \"true\""
echo "      reflector.v1.k8s.emberstack.com/reflection-auto-namespaces: \"kubeflow.*,ainotebook\""
echo ""
echo "Example secrets will be created by the inference infrastructure deployment."
echo ""
