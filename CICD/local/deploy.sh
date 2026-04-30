#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Alejandro Lalaguna
# - Pablo García

# ==============================================================================
# Tool 1 (EU LDT Play and Visualise) - Local Deployment Script (Minikube)
# ==============================================================================
# Orchestrates the three deployment steps:
#   Step 1 - Initialize Minikube
#   Step 2 - Pull container images (ACR or local Docker daemon)
#   Step 3 - Render templates and apply Kubernetes manifests
#
# Usage:
#   ./deploy.sh           Run all steps
#   ./deploy.sh 1         Run only Step 1 (init Minikube)
#   ./deploy.sh 2         Run only Step 2 (pull images)
#   ./deploy.sh 3         Run only Step 3 (apply manifests)
#
# Requires: CICD/local/.env  (copy from .env.example and fill in values)
# ==============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPTS_DIR="$SCRIPT_DIR/scripts"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_header() {
    echo ""
    echo -e "${BLUE}=============================================="
    echo -e "  $1"
    echo -e "==============================================${NC}"
    echo ""
}

ok()   { echo -e "${GREEN}  ✓ $1${NC}"; }
warn() { echo -e "${YELLOW}  ⚠ $1${NC}"; }
err()  { echo -e "${RED}  ✗ $1${NC}"; }

# ==============================================================================
# Load environment
# ==============================================================================

ENV_FILE="$SCRIPT_DIR/.env"

if [ ! -f "$ENV_FILE" ]; then
    err ".env file not found: $ENV_FILE"
    echo ""
    echo "  Create it from the example file and fill in your values:"
    echo "    cp $SCRIPT_DIR/.env.example $ENV_FILE"
    exit 1
fi

set -a
# shellcheck source=/dev/null
source "$ENV_FILE"
set +a

# ==============================================================================
# Step runners
# ==============================================================================

run_step() {
    local step_script="$SCRIPTS_DIR/$1"
    if [ ! -f "$step_script" ]; then
        err "Script not found: $step_script"
        exit 1
    fi
    chmod +x "$step_script"
    bash "$step_script"
}

run_all() {
    print_header "TOOL 1 - FULL DEPLOYMENT"
    echo "  Environment: $ENV_FILE"
    echo "  Namespace:   ${NAMESPACE:-playvisualise}"
    echo "  Images:      $([ "${USE_LOCAL_IMAGES:-false}" = "true" ] && echo "local" || echo "ACR (${REGISTRY:-?})")"
    echo ""

    run_step "01-init-minikube.sh"
    run_step "02-pull-images.sh"
    run_step "03-apply-manifests.sh"

    echo ""
    ok "All steps completed successfully."
}

# ==============================================================================
# Entry point
# ==============================================================================

case "${1:-all}" in
    1|step1) run_step "01-init-minikube.sh"  ;;
    2|step2) run_step "02-pull-images.sh"    ;;
    3|step3) run_step "03-apply-manifests.sh" ;;
    all)     run_all ;;
    --help|-h)
        echo "Usage: $0 [1|2|3|all]"
        echo ""
        echo "  1 | step1  - Initialize Minikube"
        echo "  2 | step2  - Pull container images into Minikube"
        echo "  3 | step3  - Render templates and apply manifests"
        echo "  all        - Run all steps in order (default)"
        ;;
    *)
        err "Unknown argument: $1"
        echo "  Run '$0 --help' for usage."
        exit 1
        ;;
esac
