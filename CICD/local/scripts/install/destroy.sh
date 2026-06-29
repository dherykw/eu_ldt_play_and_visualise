#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Alejandro Lalaguna
# - Pablo García

# ==============================================================================
# Script: 04-destroy.sh
# Description: Uninstall the Helm release, delete the namespace, and
#              delete the Minikube cluster.
# ==============================================================================

# Note: intentionally NOT using -e here.
# We want cleanup to continue even if individual steps fail
# (e.g. namespace already gone, Helm release already removed).
set -uo pipefail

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

NAMESPACE="${NAMESPACE:-playvisualise}"

# Terminal color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'  # No Color (reset)

ok() {
    echo -e "${GREEN}  ✓ $1${NC}"
}

warn() {
    echo -e "${YELLOW}  ⚠ $1${NC}"
}

echo ""
echo -e "${BLUE}=============================================="
echo -e "  DESTROY - EU LDT PLAY AND VISUALISE LOCAL ENVIRONMENT"
echo -e "==============================================${NC}"
echo ""
echo -e "${YELLOW}  This will permanently delete:${NC}"
echo "    • Helm release 'tool1' (namespace: $NAMESPACE)"
echo "    • Namespace '$NAMESPACE' and all its resources"
echo "    • The Minikube cluster"
echo ""
read -rp "  Are you sure? (y/N): " confirm
echo ""

# Accept only explicit 'y' or 'Y' — anything else cancels.
if [ "$confirm" != "y" ] && [ "$confirm" != "Y" ]; then
    warn "Cancelled."
    exit 0
fi

# ==============================================================================
# Helm uninstall
# ==============================================================================

if helm list --namespace "$NAMESPACE" --short 2>/dev/null | grep -q "^tool1$"; then
    echo "  Uninstalling Helm release 'tool1'..."
    if helm uninstall tool1 --namespace "$NAMESPACE" --wait 2>/dev/null; then
        ok "Helm release uninstalled"
    else
        warn "Helm uninstall failed — continuing cleanup anyway"
    fi
else
    warn "Helm release 'tool1' not found — skipping"
fi

# ==============================================================================
# Delete namespace
# ==============================================================================

if kubectl get namespace "$NAMESPACE" &>/dev/null 2>&1; then
    echo "  Deleting namespace '$NAMESPACE'..."
    if kubectl delete namespace "$NAMESPACE" --timeout=60s; then
        ok "Namespace '$NAMESPACE' deleted"
    else
        warn "Namespace deletion timed out — it may still be terminating"
    fi
else
    warn "Namespace '$NAMESPACE' not found — skipping"
fi

# ==============================================================================
# Clean up generated files
# ==============================================================================

VALUES_FILE="$SCRIPT_DIR/../../values-local.yaml"
if [ -f "$VALUES_FILE" ]; then
    rm -f "$VALUES_FILE"
    ok "values-local.yaml removed"
fi

# Remove the /etc/hosts entry that was added during deployment.
HOSTNAME="${TOOL1_HOSTNAME:-tool1.server.example}"
if grep -qF "$HOSTNAME" /etc/hosts 2>/dev/null; then
    sudo sed -i "/$HOSTNAME/d" /etc/hosts
    ok "/etc/hosts entry removed: $HOSTNAME"
fi

# ==============================================================================
# Delete Minikube cluster
# ==============================================================================

if minikube status &>/dev/null 2>&1; then
    echo "  Deleting Minikube cluster..."
    minikube delete
    ok "Minikube cluster deleted"
else
    warn "Minikube cluster not running — skipping"
fi

echo ""
ok "Environment destroyed."
