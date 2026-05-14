#!/bin/bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../../.env"

PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../../.." && pwd)"
TF_SRC="$PROJECT_ROOT/infrastructure/terraform"
TF_RENDERED="$SCRIPT_DIR/../../rendered-tf"
TF_STATE="$SCRIPT_DIR/../../.tfstate/tool1.tfstate"

echo "▶ Logging in to Azure..."
az login --service-principal \
    --username  "$TF_SP_CLIENT_ID" \
    --password  "$TF_SP_CLIENT_SECRET" \
    --tenant    "$AZURE_TENANT_ID" \
    --output none
az account set --subscription "$AZURE_SUBSCRIPTION_ID"

rm -rf "$TF_RENDERED" && cp -r "$TF_SRC" "$TF_RENDERED"

cat > "$TF_RENDERED/terraform.tfvars" <<EOF
subscription_id              = "$AZURE_SUBSCRIPTION_ID"
client_id                    = "$TF_SP_CLIENT_ID"
client_secret                = "$TF_SP_CLIENT_SECRET"
tenant_id                    = "$AZURE_TENANT_ID"
resource_group_name          = "$RG_SHARED_NAME"
location                     = "$RG_LOCATION"
environment_name             = "$ENVIRONMENT_NAME"
aks_cluster_name             = "$AKS_CLUSTER_NAME"
aks_node_count               = $AKS_NODE_COUNT
aks_min_node_count           = $AKS_MIN_NODE_COUNT
aks_max_node_count           = $AKS_MAX_NODE_COUNT
aks_kubernetes_version       = "$AKS_KUBERNETES_VERSION"
aks_vm_size                  = "$AKS_VM_SIZE"
vnet_name                    = "$VNET_NAME"
tool_subnet_address_prefixes = "$TOOL_SUBNET_ADDRESS_PREFIXES"
EOF

cd "$TF_RENDERED"
terraform init -backend-config="path=$TF_STATE"
terraform destroy -auto-approve

rm -rf "$TF_RENDERED"
echo "  ✓ EU LDT Play & Visualise AKS cluster destroyed"
