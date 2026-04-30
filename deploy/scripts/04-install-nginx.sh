#!/bin/bash
# ==============================================================================
# Step 4 - Install NGINX Ingress Controller
# ==============================================================================
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"

print_header "INSTALLING NGINX INGRESS CONTROLLER"

print_step "Adding ingress-nginx Helm repository"
helm repo add ingress-nginx https://kubernetes.github.io/ingress-nginx --force-update
helm repo update
print_success "Helm repo updated"

print_step "Installing ingress-nginx (this may take a few minutes)"
if ! helm upgrade --install ingress-nginx ingress-nginx/ingress-nginx \
    --namespace ingress-nginx \
    --create-namespace \
    --set controller.service.type=LoadBalancer \
    --set controller.service.annotations."service\.beta\.kubernetes\.io/azure-load-balancer-health-probe-request-path"=/healthz \
    --wait \
    --timeout=5m 2>&1; then
    print_error "NGINX ingress installation failed. Check the error above."
    exit 1
fi
print_success "NGINX Ingress Controller installed"

print_step "Getting external IP (may take a minute)"
for i in {1..30}; do
    EXTERNAL_IP=$(kubectl get svc ingress-nginx-controller -n ingress-nginx \
        -o jsonpath='{.status.loadBalancer.ingress[0].ip}' 2>/dev/null || true)
    if [ -n "$EXTERNAL_IP" ]; then
        break
    fi
    echo -n "."
    sleep 5
done
echo ""

if [ -n "$EXTERNAL_IP" ]; then
    print_success "NGINX external IP: $EXTERNAL_IP"
    print_warning "Point your DNS record for '$(cat "$DEPLOY_DIR/.env" | grep TOOL1_INGRESS_HOST | cut -d= -f2)' to $EXTERNAL_IP"
else
    print_warning "External IP not yet assigned — check later with:"
    print_info "kubectl get svc ingress-nginx-controller -n ingress-nginx"
fi
