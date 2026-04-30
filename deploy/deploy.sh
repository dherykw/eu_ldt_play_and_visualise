#!/bin/bash
# ==============================================================================
# EU LDT Play & Visualise — Automated Deployment
# ==============================================================================
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/scripts/common.sh"

# ==============================================================================
# UI helpers
# ==============================================================================

show_banner() {
    clear
    echo -e "${BLUE}${BOLD}"
    echo "  ╔══════════════════════════════════════════════════════════╗"
    echo "  ║                                                          ║"
    echo "  ║        EU LDT Play & Visualise — Deployment Tool        ║"
    echo "  ║                                                          ║"
    echo "  ╚══════════════════════════════════════════════════════════╝"
    echo -e "${NC}"

    # Show current .env status
    if [ -f "$ENV_FILE" ]; then
        local ingress_host
        ingress_host=$(grep -E '^TOOL1_INGRESS_HOST=' "$ENV_FILE" 2>/dev/null | cut -d= -f2 || echo "")
        if [ -n "$ingress_host" ]; then
            echo -e "  ${CYAN}Environment:${NC} $ENV_FILE  ${GREEN}✓${NC}"
            echo -e "  ${CYAN}Target host:${NC} $ingress_host"
        else
            echo -e "  ${CYAN}Environment:${NC} $ENV_FILE  ${YELLOW}(incomplete)${NC}"
        fi
    else
        echo -e "  ${CYAN}Environment:${NC} ${RED}not found${NC} — copy .env.example first"
    fi
    echo ""
}

show_menu() {
    echo -e "${BOLD}  ── Deployment Steps ──────────────────────────────────────${NC}"
    echo -e "  ${CYAN}1)${NC} Validate environment & prerequisites"
    echo -e "  ${CYAN}2)${NC} Create infrastructure  (Terraform)"
    echo -e "  ${CYAN}3)${NC} Connect to AKS cluster"
    echo -e "  ${CYAN}4)${NC} Install NGINX Ingress Controller"
    echo -e "  ${CYAN}5)${NC} Build & push Docker images"
    echo -e "  ${CYAN}6)${NC} Deploy application to Kubernetes"
    echo -e "  ${CYAN}7)${NC} Wait for application to be ready"
    echo ""
    echo -e "${BOLD}  ── Automated Workflows ───────────────────────────────────${NC}"
    echo -e "  ${GREEN}f)${NC} Full deployment  (steps 1 → 7)"
    echo -e "  ${GREEN}r)${NC} Redeploy only    (steps 5 → 7, skips infrastructure)"
    echo ""
    echo -e "${BOLD}  ── Utilities ─────────────────────────────────────────────${NC}"
    echo -e "  ${YELLOW}s)${NC} Show cluster status"
    echo -e "  ${YELLOW}l)${NC} Show application logs"
    echo -e "  ${RED}d)${NC} Destroy infrastructure  (terraform destroy)"
    echo ""
    echo -e "  ${BOLD}q)${NC} Quit"
    echo ""
    echo -e "${BLUE}──────────────────────────────────────────────────────────────${NC}"
}

# ==============================================================================
# Script runner
# ==============================================================================

run_step() {
    local step="$1"
    local script="$SCRIPT_DIR/scripts/${step}"

    if [ ! -f "$script" ]; then
        print_error "Script not found: $script"
        return 1
    fi

    chmod +x "$script"
    bash "$script"
}

pause() {
    echo ""
    read -rp "  Press [Enter] to continue..." _
}

# ==============================================================================
# Utility actions
# ==============================================================================

show_status() {
    print_header "CLUSTER STATUS"

    print_step "Nodes"
    kubectl get nodes 2>/dev/null || print_warning "Cannot reach cluster — run step 3 first"

    print_step "Pods  (playvisualise)"
    kubectl get pods -n playvisualise 2>/dev/null || print_warning "Namespace not found yet"

    print_step "Services  (playvisualise)"
    kubectl get svc -n playvisualise 2>/dev/null || true

    print_step "Ingress  (playvisualise)"
    kubectl get ingress -n playvisualise 2>/dev/null || true

    print_step "NGINX external IP"
    kubectl get svc ingress-nginx-controller -n ingress-nginx \
        -o wide 2>/dev/null || print_warning "NGINX not installed yet"
}

show_logs() {
    print_header "APPLICATION LOGS"

    local containers
    containers=$(kubectl get pod tool1-0 -n playvisualise \
        -o jsonpath='{.spec.containers[*].name}' 2>/dev/null || true)

    if [ -z "$containers" ]; then
        print_warning "Pod tool1-0 not found. Deploy the application first."
        return
    fi

    echo -e "  ${CYAN}Available containers:${NC} $containers"
    echo ""
    echo -n "  Container name [backend]: "
    read -r container
    container="${container:-backend}"

    echo ""
    print_info "Streaming logs for container '$container' (Ctrl+C to stop)..."
    echo ""
    kubectl logs -f tool1-0 -c "$container" -n playvisualise --tail=50
}

destroy_infrastructure() {
    print_header "DESTROY INFRASTRUCTURE"

    print_warning "This will permanently delete all Azure resources created by Terraform."
    echo ""
    echo -n "  Type 'yes' to confirm destruction: "
    read -r confirm
    if [ "$confirm" != "yes" ]; then
        print_info "Destruction cancelled."
        return
    fi

    if [ ! -d "$TERRAFORM_DIR" ]; then
        print_error "Terraform directory not found: $TERRAFORM_DIR"
        return 1
    fi

    cd "$TERRAFORM_DIR"
    if [ ! -f "terraform.tfstate" ]; then
        print_warning "No terraform.tfstate found — nothing to destroy."
        return
    fi

    load_env
    terraform destroy \
        -var-file="terraform.tfvars" \
        -auto-approve

    print_success "Infrastructure destroyed"
}

# ==============================================================================
# Automated workflows
# ==============================================================================

run_full_deploy() {
    print_header "FULL DEPLOYMENT  (steps 1 → 7)"
    for step in 01-validate-env.sh 02-terraform.sh 03-aks-credentials.sh \
                04-install-nginx.sh 05-build-push.sh 06-deploy-k8s.sh 07-wait-ready.sh; do
        run_step "$step"
        echo ""
    done
    print_success "Full deployment complete!"
}

run_redeploy() {
    print_header "REDEPLOY  (steps 5 → 7)"
    for step in 05-build-push.sh 06-deploy-k8s.sh 07-wait-ready.sh; do
        run_step "$step"
        echo ""
    done
    print_success "Redeploy complete!"
}

# ==============================================================================
# Non-interactive / --help mode
# ==============================================================================

usage() {
    cat <<EOF
Usage: $(basename "$0") [OPTION]

  --full        Run full deployment (steps 1-7) non-interactively
  --redeploy    Run redeploy only  (steps 5-7) non-interactively
  --status      Show cluster status and exit
  --step N      Run individual step N (1-7) non-interactively
  --destroy     Destroy infrastructure non-interactively (requires 'yes' confirmation)
  --help        Show this help

Without arguments, the interactive menu is shown.
EOF
}

handle_args() {
    case "$1" in
        --full)     run_full_deploy; exit 0 ;;
        --redeploy) run_redeploy;    exit 0 ;;
        --status)   show_status;     exit 0 ;;
        --destroy)  destroy_infrastructure; exit 0 ;;
        --step)
            local n="${2:-}"
            if [[ ! "$n" =~ ^[1-7]$ ]]; then
                echo "Error: --step requires a number 1-7" >&2; exit 1
            fi
            local scripts=('' 01-validate-env.sh 02-terraform.sh 03-aks-credentials.sh
                             04-install-nginx.sh 05-build-push.sh 06-deploy-k8s.sh 07-wait-ready.sh)
            run_step "${scripts[$n]}"; exit 0 ;;
        --help|-h)  usage; exit 0 ;;
        '')         return ;;   # interactive
        *)          echo "Unknown option: $1" >&2; usage >&2; exit 1 ;;
    esac
}

# ==============================================================================
# Main interactive loop
# ==============================================================================

main() {
    handle_args "$@"

    while true; do
        show_banner
        show_menu

        echo -n "  Select option: "
        read -r choice
        echo ""

        case "$choice" in
            1) run_step "01-validate-env.sh" ;;
            2) run_step "02-terraform.sh" ;;
            3) run_step "03-aks-credentials.sh" ;;
            4) run_step "04-install-nginx.sh" ;;
            5) run_step "05-build-push.sh" ;;
            6) run_step "06-deploy-k8s.sh" ;;
            7) run_step "07-wait-ready.sh" ;;
            f|F) run_full_deploy ;;
            r|R) run_redeploy ;;
            s|S) show_status ;;
            l|L) show_logs ;;
            d|D) destroy_infrastructure ;;
            q|Q)
                echo -e "  ${CYAN}Goodbye!${NC}"
                echo ""
                exit 0
                ;;
            *)
                print_warning "Invalid option: '$choice'"
                ;;
        esac

        pause
    done
}

main "$@"
