#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Alejandro Lalaguna
# - Pablo García

# ==============================================================================
# Script: 01-init-minikube.sh
# Description: Initialize a local Minikube cluster for Tool 1 deployment.
#              Reads configuration from CICD/local/.env
# ==============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$SCRIPT_DIR/../.env"

# Load .env if vars not already exported by deploy.sh
if [ -z "${NAMESPACE:-}" ] && [ -f "$ENV_FILE" ]; then
    set -a; source "$ENV_FILE"; set +a
fi

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

ok()   { echo -e "${GREEN}  ✓ $1${NC}"; }
warn() { echo -e "${YELLOW}  ⚠ $1${NC}"; }
err()  { echo -e "${RED}  ✗ $1${NC}"; exit 1; }

echo ""
echo -e "${BLUE}=============================================="
echo -e "  STEP 1 - INITIALIZE MINIKUBE"
echo -e "==============================================${NC}"
echo ""

# ==============================================================================
# Prerequisites
# ==============================================================================

for cmd in minikube kubectl docker; do
    if ! command -v "$cmd" &>/dev/null; then
        err "$cmd is not installed or not in PATH"
    fi
done
ok "Prerequisites: minikube, kubectl, docker"

# ==============================================================================
# Kernel limits (required by some Kubeflow-adjacent components)
# ==============================================================================

echo ""
echo "  Applying kernel limits..."
sudo sysctl -w fs.inotify.max_user_watches=1048576 >/dev/null 2>&1 || true
sudo sysctl -w fs.inotify.max_user_instances=8192  >/dev/null 2>&1 || true
sudo sysctl -w fs.file-max=1048576                 >/dev/null 2>&1 || true
ok "Kernel limits applied"

# ==============================================================================
# Minikube configuration (override in .env)
# ==============================================================================

MINIKUBE_DRIVER="${MINIKUBE_DRIVER:-docker}"
MINIKUBE_CPUS="${MINIKUBE_CPUS:-4}"
MINIKUBE_MEMORY="${MINIKUBE_MEMORY:-8192}"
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

STATUS=$(minikube status --format='{{.Host}}' 2>/dev/null || true)

if [ "$STATUS" = "Running" ]; then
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

echo ""
echo "  Enabling ingress addon..."
minikube addons enable ingress
ok "Ingress addon enabled"

echo ""
kubectl cluster-info
echo ""
ok "Step 1 complete"
