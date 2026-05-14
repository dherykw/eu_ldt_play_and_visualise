#!/bin/bash
# SPDX-License-Identifier: EUPL-1.2
set -euo pipefail
GREEN='\033[0;32m'; RED='\033[0;31m'; NC='\033[0m'
ok()  { echo -e "${GREEN}  ✓ $1${NC}"; }
err() { echo -e "${RED}  ✗ $1${NC}"; exit 1; }
echo "  Validating cluster..."
minikube status --format='{{.Host}}' 2>/dev/null | grep -q "Running" || err "Minikube is not running"
ok "Minikube running"
kubectl cluster-info &>/dev/null || err "kubectl cannot reach the cluster"
ok "kubectl connected"
kubectl get pods -n ingress-nginx --no-headers 2>/dev/null | grep -q "Running" || err "Ingress addon not enabled"
ok "Ingress enabled"
