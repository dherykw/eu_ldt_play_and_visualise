#!/bin/bash
# ==============================================================================
# Step 6 - Deploy application to Kubernetes
# ==============================================================================
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"
load_env

if [ -f "$DEPLOY_DIR/.terraform-outputs" ]; then
    set -a; source "$DEPLOY_DIR/.terraform-outputs"; set +a
fi

print_header "DEPLOYING APPLICATION TO KUBERNETES"

if [ -z "${TF_ACR_LOGIN_SERVER:-}" ] || [ -z "${CONTAINER_IMAGE_TOOL_BE_TAG:-}" ]; then
    print_error "Required outputs not found. Ensure steps 2 and 5 completed successfully."
    exit 1
fi

if [ -z "${TOOL1_INGRESS_HOST:-}" ] || [ -z "${FRONTEND_URL:-}" ]; then
    print_error "DNS variables are not set: TOOL1_INGRESS_HOST and FRONTEND_URL are required for deployment."
    print_info "Set them in deploy/.env and re-run this step."
    exit 1
fi

MANIFESTS_DIR=$(mktemp -d)
trap 'rm -rf "$MANIFESTS_DIR"' EXIT

print_step "Preparing Kubernetes manifests"
for f in "$INFRA_DIR"/*.yml "$INFRA_DIR"/*.yaml; do
    [ -f "$f" ] || continue
    fname=$(basename "$f")
    replace_tokens "$f" > "$MANIFESTS_DIR/$fname"
done
print_success "Manifests prepared with environment values"

print_step "Creating namespace"
kubectl apply -f "$MANIFESTS_DIR/namespace.yml"
print_success "Namespace ready"

print_step "Creating ACR pull secret"
kubectl create secret docker-registry acr-secret \
    --docker-server="$TF_ACR_LOGIN_SERVER" \
    --docker-username="$TF_ACR_ADMIN_USERNAME" \
    --docker-password="$TF_ACR_ADMIN_PASSWORD" \
    --namespace playvisualise \
    --dry-run=client -o yaml | kubectl apply -f -
print_success "ACR pull secret configured"

print_step "Applying storage"
kubectl apply -f "$MANIFESTS_DIR/file-storage.yml" -n playvisualise
print_success "Storage configured"

print_step "Applying ConfigMaps"
kubectl apply -f "$MANIFESTS_DIR/configMap.yml" -n playvisualise
kubectl apply -f "$MANIFESTS_DIR/fluent-configMap.yml" -n playvisualise
kubectl apply -f "$MANIFESTS_DIR/tool1-fe-config-configmap.yaml" -n playvisualise
print_success "ConfigMaps applied"

print_step "Applying Secrets"
kubectl apply -f "$MANIFESTS_DIR/secretsMap.yml" -n playvisualise
print_success "Secrets applied"

print_step "Deploying application"
kubectl apply -f "$MANIFESTS_DIR/statefulSet.yml" -n playvisualise
print_success "StatefulSet deployed"

print_step "Applying Service"
kubectl apply -f "$MANIFESTS_DIR/service.yml" -n playvisualise
print_success "Service applied"

print_step "Configuring Ingress"
kubectl apply -f "$MANIFESTS_DIR/ingress-configMap.yml" -n ingress-nginx 2>/dev/null || true
kubectl apply -f "$MANIFESTS_DIR/ingress.yml" -n playvisualise
print_success "Ingress configured"

print_success "All Kubernetes resources applied"
