#!/bin/bash
# SPDX-License-Identifier: EUPL-1.2
set -euo pipefail
GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
ok()   { echo -e "${GREEN}  ✓ $1${NC}"; }
warn() { echo -e "${YELLOW}  ⚠ $1${NC}"; }
err()  { echo -e "${RED}  ✗ $1${NC}"; exit 1; }

echo "  Checking prerequisites..."

# ── Docker ───────────────────────────────────────────────────────────────────
if ! command -v docker &>/dev/null; then
    warn "docker not found — installing Docker..."
    curl -fsSL https://get.docker.com | sudo sh
    sudo usermod -aG docker "$USER"
    warn "Docker installed — log out and back in (or run 'newgrp docker') for group membership"
else
    ok "docker $(docker --version 2>/dev/null | grep -oP '[\d.]+' | head -1 || echo 'found')"
fi

# ── Minikube ─────────────────────────────────────────────────────────────────
if ! command -v minikube &>/dev/null; then
    warn "minikube not found — installing Minikube..."
    _arch=$(uname -m); [ "$_arch" = "aarch64" ] && _arch="arm64" || _arch="amd64"
    curl -fsSLo /tmp/minikube \
        "https://storage.googleapis.com/minikube/releases/latest/minikube-linux-${_arch}"
    sudo install /tmp/minikube /usr/local/bin/minikube && rm -f /tmp/minikube
    ok "Minikube installed"
else
    ok "minikube $(minikube version --short 2>/dev/null || echo 'found')"
fi

# ── kubectl ──────────────────────────────────────────────────────────────────
if ! command -v kubectl &>/dev/null; then
    warn "kubectl not found — installing kubectl..."
    _arch=$(uname -m); [ "$_arch" = "aarch64" ] && _arch="arm64" || _arch="amd64"
    _ver=$(curl -fsSL https://dl.k8s.io/release/stable.txt)
    curl -fsSLo /tmp/kubectl \
        "https://dl.k8s.io/release/${_ver}/bin/linux/${_arch}/kubectl"
    sudo install /tmp/kubectl /usr/local/bin/kubectl && rm -f /tmp/kubectl
    ok "kubectl installed"
else
    ok "kubectl $(kubectl version --client 2>/dev/null | grep -oP 'v[\d.]+' | head -1 || echo 'found')"
fi

# ── Helm ─────────────────────────────────────────────────────────────────────
if ! command -v helm &>/dev/null; then
    warn "helm not found — installing Helm..."
    curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
    ok "Helm installed"
else
    ok "helm $(helm version --short 2>/dev/null | grep -oP 'v[\d.]+' | head -1 || echo 'found')"
fi

# ── git ──────────────────────────────────────────────────────────────────────
if ! command -v git &>/dev/null; then
    warn "git not found — installing git..."
    sudo apt-get update -qq && sudo apt-get install -y git
    ok "git installed"
else
    ok "git $(git --version 2>/dev/null | grep -oP '[\d.]+' | head -1 || echo 'found')"
fi
