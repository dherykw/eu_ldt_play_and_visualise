#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García

set -e

# ==============================================================================
# Script: 18-deploy-edge-infra.sh
# Description: Deploy Edge Infrastructure (KubeEdge) to Kind cluster
#
# This script prepares the local Kind cluster to support edge model deployments
# by installing KubeEdge CloudCore and labelling a worker node to simulate an
# edge device. This mirrors the edge environment setup required for
# InferenceService deployments with nodeAffinity targeting edge nodes.
# ==============================================================================

echo "=========================================="
echo "18 - DEPLOY EDGE INFRASTRUCTURE (KUBEEDGE)"
echo "=========================================="

# ==============================================================================
# Helper functions
# ==============================================================================

print_ok()   { echo -e "\033[0;32m✓ $1\033[0m"; }
print_warn() { echo -e "\033[1;33m⚠ $1\033[0m"; }
print_err()  { echo -e "\033[0;31m✗ $1\033[0m"; }

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

KUBEEDGE_VERSION="${KUBEEDGE_VERSION:-v1.17.0}"
CLUSTER_NAME="${KIND_CLUSTER_NAME:-kind}"
EDGE_NODE_LABEL_LOCATION="${EDGE_NODE_LABEL_LOCATION:-edge-site-01}"
# Public IP/hostname that edge nodes will use to reach cloudcore.
# Set KUBEEDGE_ADVERTISE_ADDRESS in .env-deploy-local to use a fixed IP or hostname.
# If empty, auto-detects the machine's public IP via ifconfig.me.
if [ -z "$KUBEEDGE_ADVERTISE_ADDRESS" ]; then
    KUBEEDGE_ADVERTISE_ADDRESS="$(curl -s --max-time 10 ifconfig.me || curl -s --max-time 10 icanhazip.com)"
    if [ -z "$KUBEEDGE_ADVERTISE_ADDRESS" ]; then
        print_err "Could not auto-detect public IP. Set KUBEEDGE_ADVERTISE_ADDRESS in .env-deploy-local."
        exit 1
    fi
    print_warn "KUBEEDGE_ADVERTISE_ADDRESS not set, using auto-detected public IP: $KUBEEDGE_ADVERTISE_ADDRESS"
fi

# ==============================================================================
# Step 1: Verify cluster is accessible
# ==============================================================================

echo ""
echo "Step 1: Verifying Kind cluster..."

if ! kubectl cluster-info &>/dev/null; then
    print_err "Cannot reach Kubernetes cluster. Is the Kind cluster running?"
    exit 1
fi
print_ok "Cluster is accessible"

# ==============================================================================
# Step 2: Install keadm if not present
# ==============================================================================

echo ""
echo "Step 2: Checking keadm installation..."

if ! command -v keadm &>/dev/null; then
    echo "keadm not found. Installing version ${KUBEEDGE_VERSION}..."

    ARCH="$(uname -m)"
    case "$ARCH" in
        x86_64)  KEADM_ARCH="amd64" ;;
        aarch64) KEADM_ARCH="arm64" ;;
        armv7l)  KEADM_ARCH="arm"   ;;
        *)       print_err "Unsupported architecture: $ARCH"; exit 1 ;;
    esac

    KEADM_TAR="keadm-${KUBEEDGE_VERSION}-linux-${KEADM_ARCH}.tar.gz"
    KEADM_URL="https://github.com/kubeedge/kubeedge/releases/download/${KUBEEDGE_VERSION}/${KEADM_TAR}"

    TMP_DIR="$(mktemp -d)"
    echo "Downloading keadm from GitHub..."
    curl -fsSL "$KEADM_URL" -o "$TMP_DIR/$KEADM_TAR"
    tar -xzf "$TMP_DIR/$KEADM_TAR" -C "$TMP_DIR"
    sudo mv "$TMP_DIR/keadm-${KUBEEDGE_VERSION}-linux-${KEADM_ARCH}/keadm/keadm" /usr/local/bin/keadm
    sudo chmod +x /usr/local/bin/keadm
    rm -rf "$TMP_DIR"
    print_ok "keadm ${KUBEEDGE_VERSION} installed"
else
    print_ok "keadm already installed: $(keadm version 2>/dev/null | head -1 || echo 'version unknown')"
fi

# ==============================================================================
# Step 3: Initialize KubeEdge CloudCore in the cluster
# ==============================================================================

echo ""
echo "Step 3: Initializing KubeEdge CloudCore..."

# Detect existing CloudCore installation via pods OR keadm's own lock.
# kubectl output format is "NAME  READY  STATUS  ..." so grep for the
# literal word "Running" which appears in the STATUS column.
CLOUDCORE_RUNNING=false
if kubectl get pods -n kubeedge -l app=cloudcore --no-headers 2>/dev/null \
        | awk '{print $3}' | grep -q "^Running$"; then
    CLOUDCORE_RUNNING=true
fi

if [ "$CLOUDCORE_RUNNING" = "true" ]; then
    print_warn "CloudCore is already running — skipping init"
else
    echo "Advertise address: ${KUBEEDGE_ADVERTISE_ADDRESS}"
    echo "Running: keadm init --advertise-address=${KUBEEDGE_ADVERTISE_ADDRESS} --kubeedge-version=${KUBEEDGE_VERSION#v}"

    INIT_OUTPUT="$(keadm init \
        --advertise-address="${KUBEEDGE_ADVERTISE_ADDRESS}" \
        --kubeedge-version="${KUBEEDGE_VERSION#v}" \
        --kube-config="$HOME/.kube/config" 2>&1)" && INIT_RC=0 || INIT_RC=$?

    echo "$INIT_OUTPUT"

    if [ $INIT_RC -ne 0 ]; then
        # keadm reports "already running" when a previous installation exists
        # but the pod wasn't detected above (e.g. different label/namespace).
        # Treat this as a non-fatal "already installed" condition.
        if echo "$INIT_OUTPUT" | grep -q "already running"; then
            print_warn "keadm reports CloudCore already running — treating as success"
        else
            print_err "keadm init failed. Check that the Kind cluster has internet access."
            exit 1
        fi
    fi

    echo "Waiting for CloudCore to become ready..."
    kubectl wait --for=condition=ready pod \
        -l app=cloudcore -n kubeedge \
        --timeout=120s 2>/dev/null || {
        print_warn "CloudCore pod did not reach Ready state within 120s"
        kubectl get pods -n kubeedge 2>/dev/null || true
    }
fi

print_ok "KubeEdge CloudCore is running"

# ==============================================================================
# Step 3.5: Patch system DaemonSets to not schedule on edge nodes
# kindnet and istio-cni-node are incompatible with KubeEdge edge nodes
# ==============================================================================

echo ""
echo "Step 3.5: Patching system DaemonSets to exclude edge nodes..."

EDGE_AFFINITY='[{"op":"add","path":"/spec/template/spec/affinity","value":{"nodeAffinity":{"requiredDuringSchedulingIgnoredDuringExecution":{"nodeSelectorTerms":[{"matchExpressions":[{"key":"node-role.kubernetes.io/edge","operator":"DoesNotExist"}]}]}}}}]'

for ds in kindnet kube-proxy; do
    if kubectl get daemonset "$ds" -n kube-system &>/dev/null; then
        kubectl patch daemonset "$ds" -n kube-system --type='json' -p="$EDGE_AFFINITY" 2>/dev/null \
            && print_ok "DaemonSet $ds patched to exclude edge nodes" || true
    fi
done

for ns in kube-system istio-system; do
    if kubectl get daemonset istio-cni-node -n "$ns" &>/dev/null; then
        kubectl patch daemonset istio-cni-node -n "$ns" --type='json' -p="$EDGE_AFFINITY" 2>/dev/null \
            && print_ok "DaemonSet istio-cni-node patched to exclude edge nodes" || true
    fi
done

# ==============================================================================
# Step 4: Obtain and display the join token
# ==============================================================================

echo ""
echo "Step 4: Obtaining edge join token..."

JOIN_TOKEN="$(keadm gettoken --kube-config="$HOME/.kube/config" 2>/dev/null || true)"

if [ -n "$JOIN_TOKEN" ]; then
    print_ok "Join token obtained"
    echo ""
    echo "  Edge devices can join this cluster with:"
    echo "  sudo keadm join \\"
    echo "    --cloudcore-ipport=<CLOUD_IP>:10000 \\"
    echo "    --token=${JOIN_TOKEN} \\"
    echo "    --kubeedge-version=${KUBEEDGE_VERSION#v} \\"
    echo "    --runtimetype=remote \\"
    echo "    --remote-runtime-endpoint=unix:///var/run/containerd/containerd.sock"
    echo ""
else
    print_warn "Could not obtain join token. Run manually: keadm gettoken"
fi

# ==============================================================================
# Step 5: Label a Kind worker node as edge node (local simulation)
# ==============================================================================

echo ""
echo "Step 5: Labelling a Kind worker node as edge node..."

# Find a worker node (excludes control-plane)
WORKER_NODE="$(kubectl get nodes \
    --selector='!node-role.kubernetes.io/control-plane' \
    -o jsonpath='{.items[0].metadata.name}' 2>/dev/null || true)"

SINGLE_NODE=false
if [ -z "$WORKER_NODE" ]; then
    # Single-node Kind cluster: use the only available node (control-plane)
    WORKER_NODE="$(kubectl get nodes -o jsonpath='{.items[0].metadata.name}')"
    SINGLE_NODE=true
    print_warn "No dedicated worker node found. Using control-plane node: ${WORKER_NODE}"
    print_warn "The edge taint will NOT be applied on a single-node cluster."
    print_warn "To simulate a real edge setup, add a worker node to your Kind config."
fi

echo "Target node: ${WORKER_NODE}"

# On a single-node cluster, skip the node-role.kubernetes.io/edge label because
# cloudcore's nodeAffinity forbids scheduling on nodes that have that label.
# InferenceServices for edge still work via the 'location' label alone.
if [ "$SINGLE_NODE" = "false" ]; then
    kubectl label node "${WORKER_NODE}" \
        node-role.kubernetes.io/edge="" \
        --overwrite 2>/dev/null && print_ok "Label node-role.kubernetes.io/edge applied" || true
else
    print_warn "Skipping node-role.kubernetes.io/edge label — single-node cluster (would prevent cloudcore scheduling)"
fi

kubectl label node "${WORKER_NODE}" \
    "location=${EDGE_NODE_LABEL_LOCATION}" \
    --overwrite 2>/dev/null && print_ok "Label location=${EDGE_NODE_LABEL_LOCATION} applied" || true

# Apply edge taint (NoSchedule) ONLY on dedicated worker nodes.
# On a single-node cluster the taint would block ALL pod scheduling,
# breaking every other workload in the cluster.
if [ "$SINGLE_NODE" = "true" ]; then
    print_warn "Skipping edge taint — single-node cluster (would block all scheduling)"
    print_warn "InferenceServices for edge still work via nodeAffinity labels alone."
else
    if ! kubectl get node "${WORKER_NODE}" -o jsonpath='{.spec.taints}' 2>/dev/null | \
            grep -q "node-role.kubernetes.io/edge"; then
        kubectl taint node "${WORKER_NODE}" \
            node-role.kubernetes.io/edge=:NoSchedule \
            --overwrite 2>/dev/null && print_ok "Taint node-role.kubernetes.io/edge:NoSchedule applied" || true
    else
        print_warn "Edge taint already present on ${WORKER_NODE}"
    fi
fi

# ==============================================================================
# Step 6: Summary
# ==============================================================================

echo ""
echo "=========================================="
echo "Edge Infrastructure Deployment Status"
echo "=========================================="
echo ""

echo "KubeEdge pods:"
kubectl get pods -n kubeedge 2>/dev/null || echo "  (no pods in kubeedge namespace)"
echo ""

echo "Edge node labels:"
kubectl get node "${WORKER_NODE}" --show-labels 2>/dev/null || true
echo ""

echo "=========================================="
echo "Edge Infrastructure deployment completed!"
echo "=========================================="
echo ""
echo "Edge node:  ${WORKER_NODE}"
echo "Location:   ${EDGE_NODE_LABEL_LOCATION}"
echo ""
echo "InferenceService edge template (nodeAffinity):"
echo ""
cat << 'EOF'
  affinity:
    nodeAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
        nodeSelectorTerms:
          - matchExpressions:
              - key: location
                operator: In
                values:
                  - edge-site-01
  tolerations:
    - key: node-role.kubernetes.io/edge
      operator: Exists
      effect: NoSchedule
EOF
echo ""
