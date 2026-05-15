#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2026, European Commission
#
# Authors:
# - Pablo López Mosqueda

# ==============================================================================
# Script: 01-init-minikube.sh
# Description: Initialize a local Minikube cluster for Tool 1 deployment.
#              Reads configuration from CICD/local/.env
# ==============================================================================

set -euo pipefail

# Get the absolute path to this script's directory.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/../../.env"

# If NAMESPACE is not already set (i.e. this script was run directly, not via deploy.sh),
# load the .env file so we have all the required variables.
if [ -z "${NAMESPACE:-}" ] && [ -f "$ENV_FILE" ]; then
    set -a           # automatically export all variables
    source "$ENV_FILE"
    set +a           # stop auto-exporting
fi

# Terminal color codes
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'  # No Color (reset)

ok() {
    echo -e "${GREEN}  ✓ $1${NC}"
}

warn() {
    echo -e "${YELLOW}  ⚠ $1${NC}"
}

err() {
    echo -e "${RED}  ✗ $1${NC}"
    exit 1
}

echo ""
echo -e "${BLUE}=============================================="
echo -e "  STEP 1 - INITIALIZE MINIKUBE"
echo -e "==============================================${NC}"
echo ""

# ==============================================================================
# Prerequisites: check that required tools are installed
# ==============================================================================

for cmd in minikube kubectl docker; do
    if ! command -v "$cmd" &>/dev/null; then
        err "$cmd is not installed or not in PATH"
    fi
done
ok "Prerequisites: minikube, kubectl, docker"

# ==============================================================================
# Kernel limits
# ==============================================================================
# These sysctl values increase file-watch and file-descriptor limits.
# Some Kubernetes components (e.g. cert-manager, istio) require higher limits
# than the Linux defaults. We suppress errors in case the VM doesn't allow it.

echo ""
echo "  Applying kernel limits..."
sudo sysctl -w fs.inotify.max_user_watches=1048576 >/dev/null 2>&1 || true
sudo sysctl -w fs.inotify.max_user_instances=8192  >/dev/null 2>&1 || true
sudo sysctl -w fs.file-max=1048576                 >/dev/null 2>&1 || true
ok "Kernel limits applied"

# ==============================================================================
# DNS fix (Azure VMs)
# ==============================================================================
# systemd-resolved on Azure VMs sometimes uses the stub resolver (127.0.0.53)
# which rejects responses arriving on non-localhost interfaces, breaking DNS
# for Docker containers (including Minikube). Fix: point /etc/resolv.conf at
# the real resolver file instead of the stub.
echo ""
echo "  Checking DNS..."
_resolv_target=$(readlink -f /etc/resolv.conf 2>/dev/null || true)
if echo "$_resolv_target" | grep -q "stub-resolv.conf"; then
    warn "systemd-resolved stub detected — fixing resolv.conf symlink..."
    sudo ln -sf /run/systemd/resolve/resolv.conf /etc/resolv.conf
    ok "DNS fixed (/etc/resolv.conf → /run/systemd/resolve/resolv.conf)"
else
    ok "DNS OK"
fi

# ==============================================================================
# Minikube configuration
# ==============================================================================
# These values can be overridden in .env. Defaults are auto-detected where possible.

MINIKUBE_DRIVER="${MINIKUBE_DRIVER:-docker}"
MINIKUBE_CPUS="${MINIKUBE_CPUS:-$(nproc)}"   # nproc returns the number of available CPU cores
MINIKUBE_MEMORY="${MINIKUBE_MEMORY:-4192}"    # in MB
MINIKUBE_DISK="${MINIKUBE_DISK:-20g}"

echo ""
echo "  Configuration:"
echo "    Driver:  $MINIKUBE_DRIVER"
echo "    CPUs:    $MINIKUBE_CPUS"
echo "    Memory:  ${MINIKUBE_MEMORY} MB"
echo "    Disk:    $MINIKUBE_DISK"
echo ""

# ==============================================================================
# Start Minikube
# ==============================================================================

MINIKUBE_STATUS=$(minikube status --format='{{.Host}}' 2>/dev/null || true)

if [ "$MINIKUBE_STATUS" = "Running" ]; then
    warn "Minikube is already running — skipping start"
else
    echo "  Starting Minikube..."
    minikube start \
        --driver="$MINIKUBE_DRIVER" \
        --cpus="$MINIKUBE_CPUS" \
        --memory="$MINIKUBE_MEMORY" \
        --disk-size="$MINIKUBE_DISK" \
        --wait=all
    ok "Minikube started"
fi

# ==============================================================================
# Enable ingress addon
# ==============================================================================
# The ingress addon installs the nginx ingress controller inside Minikube,
# which is required to route HTTP/HTTPS traffic to the tool's frontend and API.

echo ""
echo "  Enabling ingress addon..."
echo "  Pre-loading ingress images via host Docker..."
for _img in \
    "registry.k8s.io/ingress-nginx/controller:v1.14.3" \
    "registry.k8s.io/ingress-nginx/kube-webhook-certgen:v1.6.7"; do
    docker pull "$_img" 2>/dev/null && minikube image load "$_img" 2>/dev/null \
        || warn "Could not pre-load $_img"
done
timeout -k 5 60 minikube addons enable ingress >/dev/null 2>&1 || true
kubectl get deployment -n ingress-nginx -o yaml 2>/dev/null \
    | sed 's|@sha256:[a-f0-9]*||g' \
    | kubectl apply -f - 2>/dev/null || true
kubectl delete job ingress-nginx-admission-create ingress-nginx-admission-patch \
    -n ingress-nginx 2>/dev/null || true
kubectl delete validatingwebhookconfiguration ingress-nginx-admission 2>/dev/null || true
if ! kubectl get secret ingress-nginx-admission -n ingress-nginx &>/dev/null; then
    openssl req -x509 -newkey rsa:2048 -nodes \
        -subj '/CN=ingress-nginx-admission' \
        -keyout /tmp/wh.key -out /tmp/wh.crt -days 3650 2>/dev/null
    kubectl create secret tls ingress-nginx-admission \
        --cert=/tmp/wh.crt --key=/tmp/wh.key -n ingress-nginx 2>/dev/null || true
    rm -f /tmp/wh.crt /tmp/wh.key
fi
ok "Ingress addon enabled"

# ==============================================================================
# Expose ingress to Azure Application Gateway via iptables
# ==============================================================================
# The App Gateway backend pool targets this VM's IP on ports 80 and 443.
# We forward those ports to the Minikube ingress controller so incoming traffic
# from the App Gateway reaches nginx inside Minikube.
# Rules use -C (check) before -A (append) so they are idempotent.

echo ""
echo "  Setting up App Gateway → Minikube port forwarding..."
MINIKUBE_IP=$(minikube ip)
sudo sysctl -w net.ipv4.ip_forward=1 >/dev/null 2>&1 || true
for _port in 80 443; do
    sudo iptables -t nat -C PREROUTING -p tcp --dport "$_port" -j DNAT \
        --to-destination "${MINIKUBE_IP}:${_port}" 2>/dev/null || \
    sudo iptables -t nat -A PREROUTING -p tcp --dport "$_port" -j DNAT \
        --to-destination "${MINIKUBE_IP}:${_port}"
done
sudo iptables -t nat -C POSTROUTING -j MASQUERADE 2>/dev/null || \
    sudo iptables -t nat -A POSTROUTING -j MASQUERADE
ok "Ports 80 and 443 → Minikube (${MINIKUBE_IP}) forwarding active"

echo ""
kubectl cluster-info
echo ""
ok "Step 1 complete"
