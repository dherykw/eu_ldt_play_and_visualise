#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García

set -e

# ==============================================================================
# Script: 01-setup-kind.sh
# Description: Setup Kind cluster for local Tool 8 deployment
# ==============================================================================

echo "=========================================="
echo "01 - KIND CLUSTER SETUP"
echo "=========================================="

# Increase kernel limits to prevent "too many open files" errors in KIND.
# Kubeflow components (katib-controller, admission-webhook, etc.) require
# high inotify and file descriptor limits.
echo "Setting kernel limits..."
sudo sysctl -w fs.inotify.max_user_watches=1048576 >/dev/null 2>&1 || true
sudo sysctl -w fs.inotify.max_user_instances=8192 >/dev/null 2>&1 || true
sudo sysctl -w fs.file-max=1048576 >/dev/null 2>&1 || true
echo "✓ max_user_instances=$(cat /proc/sys/fs/inotify/max_user_instances), max_user_watches=$(cat /proc/sys/fs/inotify/max_user_watches), file-max=$(cat /proc/sys/fs/file-max)"

# Source environment variables
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

if [ -f "$PROJECT_ROOT/.env-deploy-local" ]; then
    echo "Loading environment variables from .env-deploy-local..."
    set -a
    source "$PROJECT_ROOT/.env-deploy-local"
    set +a
else
    echo "Warning: .env-deploy-local not found at $PROJECT_ROOT/.env-deploy-local"
fi

# Configuration
CLUSTER_NAME="${KIND_CLUSTER_NAME:-kind}"
HTTP_PORT="${KIND_HTTP_PORT:-9080}"
HTTPS_PORT="${KIND_HTTPS_PORT:-9443}"
KUBEEDGE_CLOUDHUB_PORT="${KIND_KUBEEDGE_CLOUDHUB_PORT:-10000}"
KUBEEDGE_CLOUDHUB_QUIC_PORT="${KIND_KUBEEDGE_CLOUDHUB_QUIC_PORT:-10001}"
KUBEEDGE_CLOUDSTREAM_PORT="${KIND_KUBEEDGE_CLOUDSTREAM_PORT:-10002}"

echo ""
echo "Configuration:"
echo "  Cluster name: $CLUSTER_NAME"
echo "  HTTP port: $HTTP_PORT"
echo "  HTTPS port: $HTTPS_PORT"
echo "  KubeEdge CloudHub port: $KUBEEDGE_CLOUDHUB_PORT"
echo "  KubeEdge CloudHub QUIC port: $KUBEEDGE_CLOUDHUB_QUIC_PORT"
echo "  KubeEdge CloudStream port: $KUBEEDGE_CLOUDSTREAM_PORT"
echo ""

# Check if Kind is installed
if ! command -v kind &> /dev/null; then
    echo "Error: Kind is not installed"
    echo "Install with: curl -Lo ./kind https://kind.sigs.k8s.io/dl/latest/kind-linux-amd64 && chmod +x ./kind && sudo mv ./kind /usr/local/bin/kind"
    exit 1
fi

# Check if kubectl is installed
if ! command -v kubectl &> /dev/null; then
    echo "Error: kubectl is not installed"
    exit 1
fi

# Check if cluster already exists
if kind get clusters 2>/dev/null | grep -q "^${CLUSTER_NAME}$"; then
    echo "Warning: Cluster '$CLUSTER_NAME' already exists"
    read -p "Delete and recreate? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "Deleting existing cluster..."
        kind delete cluster --name "$CLUSTER_NAME"
    else
        echo "Using existing cluster"
        exit 0
    fi
fi

# Create Kind cluster configuration
echo "Creating Kind cluster configuration..."
cat > /tmp/kind-config.yaml <<EOF
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
nodes:
- role: control-plane
  kubeadmConfigPatches:
  - |
    kind: InitConfiguration
    nodeRegistration:
      kubeletExtraArgs:
        node-labels: "ingress-ready=true"
  extraPortMappings:
  - containerPort: 80
    hostPort: ${HTTP_PORT}
    protocol: TCP
  - containerPort: 443
    hostPort: ${HTTPS_PORT}
    protocol: TCP
  - containerPort: 10000
    hostPort: ${KUBEEDGE_CLOUDHUB_PORT}
    protocol: TCP
  - containerPort: 10001
    hostPort: ${KUBEEDGE_CLOUDHUB_QUIC_PORT}
    protocol: TCP
  - containerPort: 10002
    hostPort: ${KUBEEDGE_CLOUDSTREAM_PORT}
    protocol: TCP
EOF

echo "Creating Kind cluster '$CLUSTER_NAME'..."
kind create cluster --name "$CLUSTER_NAME" --config /tmp/kind-config.yaml

echo "Waiting for cluster to be ready..."
kubectl wait --for=condition=Ready nodes --all --timeout=300s

echo ""
echo "=========================================="
echo "Kind cluster setup completed!"
echo "=========================================="
echo "Cluster name: $CLUSTER_NAME"
echo "HTTP port: $HTTP_PORT"
echo "HTTPS port: $HTTPS_PORT"
echo "KubeEdge CloudHub port: $KUBEEDGE_CLOUDHUB_PORT"
echo "KubeEdge CloudHub QUIC port: $KUBEEDGE_CLOUDHUB_QUIC_PORT"
echo "KubeEdge CloudStream port: $KUBEEDGE_CLOUDSTREAM_PORT"
echo ""
echo "Test with: kubectl cluster-info --context kind-$CLUSTER_NAME"
echo ""
