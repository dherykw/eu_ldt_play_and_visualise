#!/bin/bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../../.env"

PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../../.." && pwd)"
TF_SRC="$PROJECT_ROOT/infrastructure/terraform"
TF_RENDERED="$SCRIPT_DIR/../../rendered-tf"
TF_STATE="$SCRIPT_DIR/../../.tfstate/tool1.tfstate"
ENV_FILE="$SCRIPT_DIR/../../.env"
mkdir -p "$(dirname "$TF_STATE")"

GREEN='\033[0;32m'; RED='\033[0;31m'; BLUE='\033[0;34m'; NC='\033[0m'
ok()  { echo -e "${GREEN}  ✓ $1${NC}"; }
err() { echo -e "${RED}  ✗ $1${NC}"; exit 1; }

echo ""
echo -e "${BLUE}=============================================="
echo -e "  STEP 1 - AKS CLUSTER PROVISIONING"
echo -e "==============================================${NC}"
echo ""

bash "$(dirname "$SCRIPT_DIR")/install/validatePrerequisites.sh"
echo ""

# Login with Service Principal
echo "  Logging in to Azure..."
az login --service-principal \
    --username  "$TF_SP_CLIENT_ID" \
    --password  "$TF_SP_CLIENT_SECRET" \
    --tenant    "$AZURE_TENANT_ID" \
    --output none
az account set --subscription "$AZURE_SUBSCRIPTION_ID"
ok "Azure login OK"
echo ""

# Resource group (idempotent — shared across all tools)
echo "  Creating resource group '$RG_SHARED_NAME'..."
az group create \
    --name     "$RG_SHARED_NAME" \
    --location "$RG_LOCATION" \
    --output none
ok "Resource group ready"

echo "  Creating shared VNet 'eu-ldt-${VNET_NAME}'..."
az network vnet show \
    --name           "eu-ldt-${VNET_NAME}" \
    --resource-group "$RG_SHARED_NAME" \
    --output none 2>/dev/null || \
az network vnet create \
    --name           "eu-ldt-${VNET_NAME}" \
    --resource-group "$RG_SHARED_NAME" \
    --location       "$RG_LOCATION" \
    --address-prefix "$VNET_ADDRESS_SPACE" \
    --output none
ok "VNet ready (eu-ldt-${VNET_NAME})"
echo ""

# Generate terraform.tfvars (no sed token replacement needed — native TF variables)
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
ok "terraform.tfvars generated"
echo ""

# Terraform init (override backend path to persist state outside rendered-tf)
cd "$TF_RENDERED"
echo "  Running terraform init..."
terraform init -backend-config="path=$TF_STATE"
ok "Terraform initialized"
echo ""

echo "  Running terraform apply..."
terraform apply -auto-approve
ok "Cluster provisioned"
echo ""

# Get AKS credentials
CLUSTER_NAME="eu-ldt-tool-01-${AKS_CLUSTER_NAME}-${ENVIRONMENT_NAME}"
echo "  Fetching AKS credentials for '$CLUSTER_NAME'..."
az aks get-credentials \
    --resource-group "$RG_SHARED_NAME" \
    --name "$CLUSTER_NAME" \
    --overwrite-existing
ok "kubectl context set to $CLUSTER_NAME"
echo ""

rm -rf "$TF_RENDERED"
ok "Step 1 complete — AKS cluster ready"
