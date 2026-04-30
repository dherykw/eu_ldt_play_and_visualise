#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García

set -e

# ==============================================================================
# Script: 14.2-sync-msdk-docs.sh
# Description: Sync msdk-docs repository to GitLab
# ==============================================================================

echo "=========================================="
echo "SYNC MSDK-DOCS REPOSITORY"
echo "=========================================="

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

if [ -f "$PROJECT_ROOT/.env-deploy-local" ]; then
    set -a
    source "$PROJECT_ROOT/.env-deploy-local"
    set +a
fi

NAMESPACE="ainotebook"

echo "Creating/updating msdk-docs content ConfigMap..."
MSDK_DIR="$PROJECT_ROOT/documentation/msdk"
if [ -d "$MSDK_DIR" ]; then
    # Create tarball in temp directory
    TEMP_TARBALL=$(mktemp)
    tar -czf "$TEMP_TARBALL" -C "$PROJECT_ROOT/documentation" msdk

    # Create or update ConfigMap
    kubectl create configmap msdk-docs-content \
        --from-file=msdk-docs.tar.gz="$TEMP_TARBALL" \
        -n "$NAMESPACE" \
        --dry-run=client -o yaml | kubectl apply -f -

    rm -f "$TEMP_TARBALL"
    echo "✓ msdk-docs content ConfigMap updated"
else
    echo "Error: msdk documentation directory not found at $MSDK_DIR"
    exit 1
fi

echo ""
echo "Creating/updating sync script ConfigMap..."
SYNC_SCRIPT="$PROJECT_ROOT/infrastructure/model-registry/helm/config/sync-msdk-docs.py"
if [ -f "$SYNC_SCRIPT" ]; then
    kubectl create configmap sync-msdk-docs-script \
        --from-file=sync-msdk-docs.py="$SYNC_SCRIPT" \
        -n "$NAMESPACE" \
        --dry-run=client -o yaml | kubectl apply -f -
    echo "✓ Sync script ConfigMap updated"
else
    echo "Error: Sync script not found at $SYNC_SCRIPT"
    exit 1
fi

echo ""
echo "Deleting previous sync job (if exists)..."
kubectl delete job sync-msdk-docs-job -n "$NAMESPACE" --ignore-not-found=true

echo "Waiting for job to be deleted..."
sleep 3

echo "Creating new sync job..."
kubectl apply -f "$PROJECT_ROOT/infrastructure/model-registry/helm/templates/sync-msdk-docs-job.yml"

echo ""
echo "Waiting for job to complete..."
kubectl wait --for=condition=complete job/sync-msdk-docs-job -n "$NAMESPACE" --timeout=5m || \
    echo "Warning: Job may still be running"

echo ""
echo "Job logs:"
kubectl logs -n "$NAMESPACE" -l app=sync-msdk-docs --tail=50

echo ""
echo "=========================================="
echo "✓ Sync completed!"
echo "=========================================="
echo ""
echo "Repository should be available at:"
echo "  http://${GITLAB_DOMAIN:-gitlab.example.com}:${KIND_HTTP_PORT:-9080}/documentation/msdk-docs"
echo ""
echo "To sync again in the future, run:"
echo "  ./CICD/local/scripts/14.2-sync-msdk-docs.sh"
echo ""
