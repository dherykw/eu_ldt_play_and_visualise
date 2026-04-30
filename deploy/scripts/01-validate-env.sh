#!/bin/bash
# ==============================================================================
# Step 1 - Validate environment configuration
# ==============================================================================
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"
load_env

print_header "VALIDATING CONFIGURATION"

REQUIRED_VARS=(
    "AZURE_SUBSCRIPTION_ID"
    "AZURE_TENANT_ID"
    "SP_CLIENT_ID"
    "SP_CLIENT_SECRET"
    "LOCATION"
    "RESOURCE_GROUP_NAME"
    "ENVIRONMENT_NAME"
    "ACR_NAME"
    "OAUTH2_BASE_URL"
    "OAUTH2_CALLBACK_URL"
    "OAUTH2_CLIENT_SECRET"
    "TOOL1_PG_USER"
    "TOOL1_PG_PASSWORD"
    "TOOL1_APP_PG_USER"
    "TOOL1_APP_PG_PASSWORD"
)

# Optional — can be set later once DNS is configured
OPTIONAL_DNS_VARS=(
    "TOOL1_INGRESS_HOST"
    "FRONTEND_URL"
    "TOOL1_API_BASE_URL"
    "COOKIE_DOMAIN"
)

MISSING=()
for var in "${REQUIRED_VARS[@]}"; do
    if [ -z "${!var:-}" ]; then
        MISSING+=("$var")
    fi
done

if [ ${#MISSING[@]} -gt 0 ]; then
    print_error "The following required variables are missing in deploy/.env:"
    echo ""
    for v in "${MISSING[@]}"; do
        echo -e "    ${RED}• $v${NC}"
    done
    echo ""
    print_info "Edit deploy/.env and fill in all required values."
    exit 1
fi

MISSING_DNS=()
for var in "${OPTIONAL_DNS_VARS[@]}"; do
    if [ -z "${!var:-}" ]; then
        MISSING_DNS+=("$var")
    fi
done
if [ ${#MISSING_DNS[@]} -gt 0 ]; then
    print_warning "DNS/URL variables not set (optional — needed before step 6):"
    for v in "${MISSING_DNS[@]}"; do
        echo -e "    ${YELLOW}• $v${NC}"
    done
    echo ""
    print_info "You can run steps 1-5 now and fill these in before deploying to Kubernetes."
fi

print_step "Checking prerequisites"
check_command "az"       "https://docs.microsoft.com/en-us/cli/azure/install-azure-cli"
check_command "terraform" "https://developer.hashicorp.com/terraform/install"
check_command "kubectl"  "https://kubernetes.io/docs/tasks/tools/"
check_command "helm"     "https://helm.sh/docs/intro/install/"
check_command "docker"   "https://docs.docker.com/engine/install/"

print_step "Checking Azure login"
CURRENT_SUB=$(az account show --query id -o tsv 2>/dev/null || true)
if [ -z "$CURRENT_SUB" ]; then
    print_info "Logging in to Azure with Service Principal..."
    az login --service-principal \
        --username "$SP_CLIENT_ID" \
        --password "$SP_CLIENT_SECRET" \
        --tenant "$AZURE_TENANT_ID" \
        --output none
fi

az account set --subscription "$AZURE_SUBSCRIPTION_ID"
ACCOUNT_NAME=$(az account show --query name -o tsv)
print_success "Logged in — subscription: $ACCOUNT_NAME"

print_step "Validating ACR name"
ACR_LENGTH=${#ACR_NAME}
if [ "$ACR_LENGTH" -lt 5 ] || [ "$ACR_LENGTH" -gt 50 ]; then
    print_error "ACR_NAME must be between 5 and 50 characters (current: $ACR_LENGTH)"
    exit 1
fi
if [[ ! "$ACR_NAME" =~ ^[a-z0-9]+$ ]]; then
    print_error "ACR_NAME must contain only lowercase letters and numbers (no hyphens)"
    exit 1
fi
print_success "ACR name '$ACR_NAME' is valid"

echo ""
print_success "Configuration is valid — ready to deploy"
