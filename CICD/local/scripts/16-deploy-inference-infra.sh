#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García

set -e

# ==============================================================================
# Script: 16-deploy-inference-infra.sh
# Description: Deploy Inference Infrastructure to Kind cluster
# ==============================================================================

echo "=========================================="
echo "16 - DEPLOY INFERENCE INFRASTRUCTURE"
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
KUSTOMIZE_BASE="$PROJECT_ROOT/infrastructure/inference/kustomize/base"

# Generate secure random passwords if not set
if [ -z "$MINIO_ACCESS_KEY" ]; then
    MINIO_ACCESS_KEY="minio-$(openssl rand -hex 8)"
    echo "Generated MINIO_ACCESS_KEY: $MINIO_ACCESS_KEY"
fi

if [ -z "$MINIO_SECRET_KEY" ]; then
    MINIO_SECRET_KEY="$(openssl rand -base64 24)"
    echo "Generated MINIO_SECRET_KEY: ****"
fi

if [ -z "$REDIS_PASSWORD" ]; then
    REDIS_PASSWORD="$(openssl rand -base64 24)"
    echo "Generated REDIS_PASSWORD: ****"
fi

# Update .env-deploy-local if values were generated
if [ -f "$PROJECT_ROOT/.env-deploy-local" ]; then
    if grep -q "^MINIO_ACCESS_KEY=$" "$PROJECT_ROOT/.env-deploy-local" || \
       grep -q "^MINIO_SECRET_KEY=$" "$PROJECT_ROOT/.env-deploy-local" || \
       grep -q "^REDIS_PASSWORD=$" "$PROJECT_ROOT/.env-deploy-local"; then

        echo "Updating .env-deploy-local with generated secrets..."
        sed -i.bak \
            -e "s|^MINIO_ACCESS_KEY=.*|MINIO_ACCESS_KEY=$MINIO_ACCESS_KEY|" \
            -e "s|^MINIO_SECRET_KEY=.*|MINIO_SECRET_KEY=$MINIO_SECRET_KEY|" \
            -e "s|^REDIS_PASSWORD=.*|REDIS_PASSWORD=$REDIS_PASSWORD|" \
            "$PROJECT_ROOT/.env-deploy-local"
        rm -f "$PROJECT_ROOT/.env-deploy-local.bak"
        echo "✓ Secrets saved to .env-deploy-local"
    fi
fi

# Export environment variables for secrets
export MINIO_ACCESS_KEY
export MINIO_SECRET_KEY
export REDIS_PASSWORD

echo "Configuration:"
echo "  Project root: $PROJECT_ROOT"
echo "  Kustomize base: $KUSTOMIZE_BASE"
echo "  MinIO access key: $MINIO_ACCESS_KEY"
echo ""

cd "$PROJECT_ROOT"

# Run integration patch scripts (matching Azure pipeline)
echo ""
echo "Running Inference Infrastructure integration patches..."
if [ -d "$PROJECT_ROOT/infrastructure/inference/integration" ]; then
    cd "$PROJECT_ROOT/infrastructure/inference/integration"
    if [ -f "patch.sh" ]; then
        chmod +x patch.sh *.sh 2>/dev/null || true
        ./patch.sh
        echo "✓ Inference Infrastructure integration patches applied"
    fi
    cd "$PROJECT_ROOT"
else
    echo "Warning: Inference Infrastructure integration directory not found"
fi

# Check if kustomize exists
if ! command -v kustomize &> /dev/null && [ ! -f "$PROJECT_ROOT/bin/kustomize" ]; then
    echo "Error: kustomize not found"
    exit 1
fi

# Deploy Inference Infrastructure using kustomize
echo "Deploying Inference Infrastructure..."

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

# Wait for deployments
echo ""
echo "Waiting for Inference Infrastructure components to be ready..."

# Wait for Kafka (now running in KRaft mode without Zookeeper)
echo "Waiting for Kafka..."
kubectl wait --for=condition=ready pod -l app=kafka -n inference-infra --timeout=300s 2>/dev/null || \
    echo "Warning: Could not wait for Kafka"

# Wait for MinIO
echo "Waiting for MinIO..."
kubectl wait --for=condition=Available deployment/minio -n inference-infra --timeout=300s 2>/dev/null || \
    echo "Warning: Could not wait for MinIO"

# Wait for Redis
echo "Waiting for Redis..."
kubectl wait --for=condition=Available deployment/redis -n inference-infra --timeout=300s 2>/dev/null || \
    echo "Warning: Could not wait for Redis"

# Wait for Kafka UI
echo "Waiting for Kafka UI..."
kubectl wait --for=condition=Available deployment/kafka-ui -n inference-infra --timeout=300s 2>/dev/null || \
    echo "Warning: Could not wait for Kafka UI"

# Check status
echo ""
echo "=========================================="
echo "Inference Infrastructure Deployment Status"
echo "=========================================="

kubectl get pods -n inference-infra 2>/dev/null || echo "No pods found in inference-infra namespace"
echo ""
kubectl get svc -n inference-infra 2>/dev/null || echo "No services found in inference-infra namespace"

echo ""
echo "=========================================="
echo "Inference Infrastructure deployment completed!"
echo "=========================================="
echo ""
echo "Services available:"
echo "  - Kafka (KRaft mode): kafka.inference-infra.svc.cluster.local:9092"
echo "  - MinIO: minio.inference-infra.svc.cluster.local:9000"
echo "  - MinIO Console: minio.inference-infra.svc.cluster.local:9001"
echo "  - Redis: redis.inference-infra.svc.cluster.local:6379"
echo "  - Kafka UI: kafka-ui.inference-infra.svc.cluster.local:8080"
echo ""
