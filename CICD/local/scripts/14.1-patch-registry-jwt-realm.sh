#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García

# ==============================================================================
# Patch Registry JWT Realm for Kind Cluster
# ==============================================================================
# This script patches the registry ConfigMap to use the correct JWT realm URL
# with port 9443 for Kind cluster deployments
# ==============================================================================

set -e

NAMESPACE="${NAMESPACE:-ainotebook}"
KIND_HTTPS_PORT="${KIND_HTTPS_PORT:-9443}"
GITLAB_DOMAIN="${GITLAB_DOMAIN:-gitlab.example.com}"

echo "=========================================="
echo "Patching Registry JWT Realm"
echo "=========================================="
echo "Namespace: $NAMESPACE"
echo "GitLab Domain: $GITLAB_DOMAIN"
echo "HTTPS Port: $KIND_HTTPS_PORT"
echo ""

# Check if ConfigMap exists
if ! kubectl get configmap -n "$NAMESPACE" model-registry-registry &> /dev/null; then
    echo "Error: ConfigMap model-registry-registry not found in namespace $NAMESPACE"
    exit 1
fi

echo "Current JWT realm configuration:"
kubectl get configmap -n "$NAMESPACE" model-registry-registry -o yaml | grep "realm:" || echo "  (not found)"
echo ""

# Patch the ConfigMap
echo "Updating JWT realm to include port $KIND_HTTPS_PORT..."
kubectl get configmap -n "$NAMESPACE" model-registry-registry -o yaml | \
    sed "s|realm: https://${GITLAB_DOMAIN}/jwt/auth|realm: https://${GITLAB_DOMAIN}:${KIND_HTTPS_PORT}/jwt/auth|" | \
    kubectl apply -f -

echo "✓ ConfigMap patched"
echo ""

# Restart registry pods to apply changes
echo "Restarting registry pods to apply changes..."
kubectl rollout restart deployment/model-registry-registry -n "$NAMESPACE"

echo "Waiting for rollout to complete..."
kubectl rollout status deployment/model-registry-registry -n "$NAMESPACE" --timeout=120s

echo ""
echo "New JWT realm configuration:"
kubectl get configmap -n "$NAMESPACE" model-registry-registry -o yaml | grep "realm:"
echo ""

echo "=========================================="
echo "✓ Registry JWT realm patched successfully"
echo "=========================================="
