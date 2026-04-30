#!/bin/bash
# ==============================================================================
# Step 2 - Create Azure infrastructure with Terraform
# ==============================================================================
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"
load_env

print_header "CREATING AZURE INFRASTRUCTURE"

print_step "Generating terraform.tfvars"
cat > "$TERRAFORM_DIR/terraform.tfvars" <<EOF
subscription_id              = "${AZURE_SUBSCRIPTION_ID}"
client_id                    = "${SP_CLIENT_ID}"
client_secret                = "${SP_CLIENT_SECRET}"
tenant_id                    = "${AZURE_TENANT_ID}"
resource_group_name          = "${RESOURCE_GROUP_NAME}"
location                     = "${LOCATION}"
environment_name             = "${ENVIRONMENT_NAME}"
acr_name                     = "${ACR_NAME}"
aks_cluster_name             = "${AKS_CLUSTER_NAME:-playvisualise}"
aks_node_count               = ${AKS_NODE_COUNT:-2}
aks_min_node_count           = ${AKS_MIN_NODE_COUNT:-1}
aks_max_node_count           = ${AKS_MAX_NODE_COUNT:-3}
aks_kubernetes_version       = "${AKS_KUBERNETES_VERSION:-1.31.5}"
aks_vm_size                  = "${AKS_VM_SIZE:-Standard_D4s_v3}"
tool_subnet_address_prefixes = "${TOOL_SUBNET_ADDRESS_PREFIXES:-10.0.5.0/24}"
vnet_address_space           = "${VNET_ADDRESS_SPACE:-10.0.0.0/8}"
EOF
print_success "terraform.tfvars created"

print_step "Running terraform init"
cd "$TERRAFORM_DIR"
if ! terraform init 2>&1; then
    print_error "terraform init failed. Check the error above."
    exit 1
fi
print_success "Terraform initialized"

print_step "Running terraform plan"
if ! terraform plan -out=tfplan 2>&1; then
    print_error "terraform plan failed. Check the error above."
    exit 1
fi
print_success "Plan completed"

apply_failed() {
    print_error "terraform apply failed. Check the error above."
    echo ""
    local state_resources
    state_resources=$(terraform state list 2>/dev/null || true)
    if [ -n "$state_resources" ]; then
        print_warning "Partially created resources:"
        echo "$state_resources" | sed 's/^/    /'
        echo ""
        echo -n "  Destroy them now to leave a clean slate? [y/N]: "
        read -r confirm </dev/tty || confirm="n"
        if [[ "$confirm" =~ ^[yY]$ ]]; then
            print_step "Destroying partial resources..."
            terraform destroy -auto-approve -var-file=terraform.tfvars 2>&1 || true
            print_success "Cleanup done. Fix the issue and re-run step 2."
        else
            print_info "Resources left in place. Re-run step 2 or destroy manually:"
            print_info "  cd terraform && terraform destroy -var-file=terraform.tfvars"
        fi
    fi
    exit 1
}

print_step "Checking for orphaned resources (existing in Azure but not in state)"
STATE_RG_COUNT=$(terraform state list 2>/dev/null | grep -c "azurerm_resource_group" || true)
if [ "$STATE_RG_COUNT" -eq 0 ]; then
    EXISTING_RG=$(az group show --name "$RESOURCE_GROUP_NAME" --query name -o tsv 2>/dev/null || true)
    if [ -n "$EXISTING_RG" ]; then
        print_warning "Resource group '$RESOURCE_GROUP_NAME' already exists in Azure but is not in Terraform state."
        echo -n "  Delete it and start fresh? [y/N]: "
        read -r confirm
        if [[ "$confirm" =~ ^[yY]$ ]]; then
            print_step "Deleting resource group '$RESOURCE_GROUP_NAME'..."
            az group delete --name "$RESOURCE_GROUP_NAME" --yes
            print_success "Resource group deleted"
        else
            print_info "Importing existing resource group into Terraform state..."
            terraform import -var-file=terraform.tfvars \
                azurerm_resource_group.main \
                "/subscriptions/${AZURE_SUBSCRIPTION_ID}/resourceGroups/${RESOURCE_GROUP_NAME}"
            print_success "Resource group imported"
        fi
    fi
fi

print_step "Applying infrastructure (this may take 5-10 minutes)"
if ! terraform apply -auto-approve tfplan 2>&1; then
    apply_failed
fi

print_step "Reading infrastructure outputs"
export TF_ACR_LOGIN_SERVER=$(terraform output -raw acr_login_server)
export TF_ACR_ADMIN_USERNAME=$(terraform output -raw acr_admin_username)
export TF_ACR_ADMIN_PASSWORD=$(terraform output -raw acr_admin_password)
export TF_AKS_CLUSTER_NAME=$(terraform output -raw aks_cluster_name)
export TF_RESOURCE_GROUP=$(terraform output -raw resource_group_name)

# Persist outputs for subsequent steps
cat > "$DEPLOY_DIR/.terraform-outputs" <<EOF
TF_ACR_LOGIN_SERVER=${TF_ACR_LOGIN_SERVER}
TF_ACR_ADMIN_USERNAME=${TF_ACR_ADMIN_USERNAME}
TF_ACR_ADMIN_PASSWORD=${TF_ACR_ADMIN_PASSWORD}
TF_AKS_CLUSTER_NAME=${TF_AKS_CLUSTER_NAME}
TF_RESOURCE_GROUP=${TF_RESOURCE_GROUP}
EOF

cd "$PROJECT_ROOT"
print_success "Infrastructure created successfully"
echo ""
print_info "ACR:     ${TF_ACR_LOGIN_SERVER}"
print_info "Cluster: ${TF_AKS_CLUSTER_NAME}"
print_info "RG:      ${TF_RESOURCE_GROUP}"
