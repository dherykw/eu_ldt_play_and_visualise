#!/bin/bash
# ==============================================================================
# Step 7 - Wait for application to be ready
# ==============================================================================
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"
load_env

print_header "WAITING FOR APPLICATION TO BE READY"

print_step "Waiting for StatefulSet rollout (timeout: 5 minutes)"
if ! kubectl rollout status statefulset/tool1 -n playvisualise --timeout=5m 2>&1; then
    print_error "Application did not become ready within 5 minutes."
    echo ""
    print_info "Check pod status:"
    kubectl get pods -n playvisualise
    echo ""
    print_info "Check pod events:"
    kubectl describe pod tool1-0 -n playvisualise | tail -20
    exit 1
fi

print_success "Application is running"
echo ""

FRONTEND_URL_VAR="${FRONTEND_URL:-}"
INGRESS_HOST="${TOOL1_INGRESS_HOST:-}"

NGINX_IP=$(kubectl get svc ingress-nginx-controller -n ingress-nginx \
    -o jsonpath='{.status.loadBalancer.ingress[0].ip}' 2>/dev/null || echo "pending")

echo -e "${GREEN}${BOLD}"
echo "  =================================================="
echo "  ✓  Deployment completed successfully!"
echo "  =================================================="
echo -e "${NC}"
echo -e "  ${CYAN}Application URL:${NC} ${FRONTEND_URL_VAR}"
echo -e "  ${CYAN}Ingress host:${NC}    ${INGRESS_HOST}"
echo -e "  ${CYAN}External IP:${NC}     ${NGINX_IP}"
echo ""
if [ "$NGINX_IP" != "pending" ]; then
    echo -e "  ${YELLOW}Make sure your DNS record for '${INGRESS_HOST}' points to ${NGINX_IP}${NC}"
else
    echo -e "  ${YELLOW}External IP still pending — check with:${NC}"
    echo -e "  kubectl get svc ingress-nginx-controller -n ingress-nginx"
fi
echo ""
