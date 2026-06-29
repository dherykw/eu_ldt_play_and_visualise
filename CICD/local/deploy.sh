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
# Usage:
#   ./deploy.sh            Interactive menu
#   ./deploy.sh up         Full deployment (steps 1 → 2 → 3)
#   ./deploy.sh down       Destroy everything (namespace + Minikube)
#   ./deploy.sh 1          Step 1 only - Init Minikube
#   ./deploy.sh 2          Step 2 only - Pull images
#   ./deploy.sh 3          Step 3 only - Apply manifests
# ==============================================================================

set -euo pipefail

# Get the absolute path to this script's directory, regardless of where it was called from.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPTS_DIR="$SCRIPT_DIR/scripts"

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

err() {
    echo -e "${RED}  ✗ $1${NC}"
}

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

# Load .env and automatically export all variables so child scripts can use them.
set -a
# shellcheck source=/dev/null
source "$ENV_FILE"
set +a

# ==============================================================================
# Helper: run an individual step script
# ==============================================================================

run_step() {
    local script="$SCRIPTS_DIR/$1"

    if [ ! -f "$script" ]; then
        err "Script not found: $script"
        exit 1
    fi

    chmod +x "$script"
    bash "$script"
}

print_header() {
    echo ""
    echo -e "${BLUE}=============================================="
    echo -e "  $1"
    echo -e "==============================================${NC}"
    echo ""
}

# ==============================================================================
# Actions
# ==============================================================================

do_up() {
    print_header "EU LDT PLAY AND VISUALISE - FULL DEPLOYMENT"

    echo "  Namespace : ${NAMESPACE:-playvisualise}"

    if [ "${USE_LOCAL_IMAGES:-false}" = "true" ]; then
        echo "  Images    : local"
    else
        echo "  Images    : Registry (${REGISTRY:-?})"
    fi

    echo ""

    run_step "01-init-minikube.sh"
    run_step "02-pull-images.sh"
    run_step "03-apply-manifests.sh"

    echo ""
    ok "Deployment complete."
}

do_down() {
    print_header "EU LDT PLAY AND VISUALISE - DESTROY"
    run_step "04-destroy.sh"
}

do_status() {
    print_header "EU LDT PLAY AND VISUALISE - STATUS"

    NS="${NAMESPACE:-playvisualise}"
    HOSTNAME="${TOOL1_HOSTNAME:-tool1.server.example}"
    MINIKUBE_IP=$(minikube ip 2>/dev/null || echo "")

    echo -e "${BLUE}Minikube:${NC}"
    if ! minikube status 2>/dev/null; then
        warn "Minikube not running"
    fi

    echo ""
    echo -e "${BLUE}Helm release:${NC}"
    if ! helm status tool1 -n "$NS" 2>/dev/null; then
        warn "Release 'tool1' not found"
    fi

    echo ""
    echo -e "${BLUE}Pods ($NS):${NC}"
    if ! kubectl get pods -n "$NS" 2>/dev/null; then
        warn "Cannot reach cluster"
    fi

    echo ""
    echo -e "${BLUE}Quick connectivity test (frontend):${NC}"
    if [ -n "$MINIKUBE_IP" ]; then
        HTTP_CODE=$(curl -sk -o /dev/null -w "%{http_code}" \
            --resolve "${HOSTNAME}:443:${MINIKUBE_IP}" \
            "https://${HOSTNAME}" --max-time 5 2>/dev/null || echo "000")
        if [ "$HTTP_CODE" = "000" ]; then
            warn "No response — ingress may not be ready yet"
        else
            ok "Frontend responded: HTTP $HTTP_CODE"
        fi
    else
        warn "Cannot get Minikube IP"
    fi

    echo ""
    echo -e "${BLUE}Access from your local machine:${NC}"
    VM_IP=$(curl -s --max-time 3 ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')
    echo "  SSH tunnel:  ssh -L 8443:${MINIKUBE_IP:-192.168.49.2}:443 user@${VM_IP}"
    echo "  Then open:   https://${HOSTNAME}:8443  (add to local /etc/hosts: 127.0.0.1 ${HOSTNAME})"
}

show_menu() {
    print_header "EU LDT PLAY AND VISUALISE - LOCAL ENVIRONMENT"

    echo "  Namespace : ${NAMESPACE:-playvisualise}"

    if [ "${USE_LOCAL_IMAGES:-false}" = "true" ]; then
        echo "  Images    : local"
    else
        echo "  Images    : Registry (${REGISTRY:-?})"
    fi

    echo ""
    echo "  1) Deploy   - Init Minikube + pull images + apply manifests"
    echo "  2) Destroy  - Delete namespace and Minikube cluster"
    echo "  3) Status   - Pods, Helm release, connectivity test + SSH tunnel info"
    echo ""
    echo "  Individual steps:"
    echo "     s1) Init Minikube only"
    echo "     s2) Pull images only"
    echo "     s3) Apply manifests only"
    echo ""
    echo "  q) Quit"
    echo ""
    read -rp "  Choice: " choice
    echo ""

    case "$choice" in
        1)
            do_up
            ;;
        2)
            do_down
            ;;
        3)
            do_status
            ;;
        s1)
            run_step "01-init-minikube.sh"
            ;;
        s2)
            run_step "02-pull-images.sh"
            ;;
        s3)
            run_step "03-apply-manifests.sh"
            ;;
        q|Q)
            ok "Bye."
            exit 0
            ;;
        *)
            err "Unknown choice."
            exit 1
            ;;
    esac
}

# ==============================================================================
# Entry point
# ==============================================================================

case "${1:-menu}" in
    up|all)
        do_up
        ;;
    down)
        do_down
        ;;
    status)
        do_status
        ;;
    1|step1)
        run_step "01-init-minikube.sh"
        ;;
    2|step2)
        run_step "02-pull-images.sh"
        ;;
    3|step3)
        run_step "03-apply-manifests.sh"
        ;;
    menu)
        show_menu
        ;;
    --help|-h)
        echo "Usage: $0 [up|down|status|1|2|3]"
        echo ""
        echo "  up     - Full deployment (init + pull + apply)"
        echo "  down   - Destroy namespace and Minikube cluster"
        echo "  status - Show pods, Helm release, connectivity + SSH tunnel info"
        echo "  1      - Init Minikube"
        echo "  2      - Pull images"
        echo "  3      - Apply manifests"
        echo "  (no args) - Interactive menu"
        ;;
    *)
        err "Unknown argument: $1. Run '$0 --help'."
        exit 1
        ;;
esac
