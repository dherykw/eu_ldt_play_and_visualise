#!/bin/bash
# ==============================================================================
# Step 3 - Connect to AKS cluster
# ==============================================================================
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"
load_env

if [ -f "$DEPLOY_DIR/.terraform-outputs" ]; then
    set -a; source "$DEPLOY_DIR/.terraform-outputs"; set +a
fi

print_header "CONNECTING TO AKS CLUSTER"

if [ -z "${TF_AKS_CLUSTER_NAME:-}" ] || [ -z "${TF_RESOURCE_GROUP:-}" ]; then
    print_error "Terraform outputs not found. Run step 2 (Create Infrastructure) first."
    exit 1
fi

print_step "Getting AKS credentials"
if ! az aks get-credentials \
    --name "$TF_AKS_CLUSTER_NAME" \
    --resource-group "$TF_RESOURCE_GROUP" \
    --overwrite-existing 2>&1; then
    print_error "Failed to get AKS credentials. Check the error above."
    exit 1
fi
print_success "Credentials configured for cluster: $TF_AKS_CLUSTER_NAME"

print_step "Verifying connection"
if ! kubectl get nodes 2>&1; then
    print_error "Cannot connect to cluster. Check credentials and try again."
    exit 1
fi
print_success "Cluster is reachable"
