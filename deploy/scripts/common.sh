#!/bin/bash
# ==============================================================================
# Common utilities sourced by all deploy scripts
# ==============================================================================

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

DEPLOY_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PROJECT_ROOT="$(cd "$DEPLOY_DIR/.." && pwd)"
TERRAFORM_DIR="$PROJECT_ROOT/terraform"
INFRA_DIR="$PROJECT_ROOT/infrastructure/demo"
ENV_FILE="$DEPLOY_DIR/.env"

print_header() {
    echo ""
    echo -e "${BLUE}${BOLD}=================================================="
    echo -e "  $1"
    echo -e "==================================================${NC}"
    echo ""
}

print_success() { echo -e "${GREEN}  ✓ $1${NC}"; }
print_error()   { echo -e "${RED}  ✗ $1${NC}"; }
print_warning() { echo -e "${YELLOW}  ⚠ $1${NC}"; }
print_info()    { echo -e "${CYAN}  → $1${NC}"; }
print_step()    { echo -e "\n${BOLD}  ▶ $1${NC}"; }

load_env() {
    if [ ! -f "$ENV_FILE" ]; then
        print_error ".env file not found at $ENV_FILE"
        echo ""
        if [ -f "$DEPLOY_DIR/.env.example" ]; then
            print_info "Run: cp deploy/.env.example deploy/.env"
            print_info "Then fill in all required values and re-run."
        fi
        exit 1
    fi
    set -a
    # shellcheck disable=SC1090
    source "$ENV_FILE"
    set +a
}

# Replace _%TOKEN%_ patterns in a file (outputs to stdout)
replace_tokens() {
    local file="$1"
    sed \
        -e "s|_%TOOL1-PG-USER%_|${TOOL1_PG_USER:-}|g" \
        -e "s|_%TOOL1-APP-PG-USER%_|${TOOL1_APP_PG_USER:-}|g" \
        -e "s|_%TOOL1-PG-PASSWORD%_|${TOOL1_PG_PASSWORD:-}|g" \
        -e "s|_%TOOL1-APP-PG-PASSWORD%_|${TOOL1_APP_PG_PASSWORD:-}|g" \
        -e "s|_%OAUTH2-CLIENT-SECRET%_|${OAUTH2_CLIENT_SECRET:-}|g" \
        -e "s|_%OAUTH2_BASE_URL%_|${OAUTH2_BASE_URL:-}|g" \
        -e "s|_%OAUTH2_CALLBACK_URL%_|${OAUTH2_CALLBACK_URL:-}|g" \
        -e "s|_%FRONTEND_URL%_|${FRONTEND_URL:-}|g" \
        -e "s|_%COOKIE_DOMAIN%_|${COOKIE_DOMAIN:-}|g" \
        -e "s|_%TOOLS_LIST_API%_|${TOOLS_LIST_API:-}|g" \
        -e "s|_%TOOL0_ALLOY_PIP%_|${TOOL0_ALLOY_PIP:-}|g" \
        -e "s|_%TOOL1_API_BASE_URL%_|${TOOL1_API_BASE_URL:-}|g" \
        -e "s|_%TOOL1_HELPER_URL%_|${TOOL1_HELPER_URL:-}|g" \
        -e "s|_%TOOL1_SUPPORT_URL%_|${TOOL1_SUPPORT_URL:-}|g" \
        -e "s|_%TOOL1_INGRESS_HOST%_|${TOOL1_INGRESS_HOST:-}|g" \
        -e "s|_%CONTAINER_IMAGE_TOOL_BE_TAG%_|${CONTAINER_IMAGE_TOOL_BE_TAG:-}|g" \
        -e "s|_%CONTAINER_IMAGE_TOOL_FE_TAG%_|${CONTAINER_IMAGE_TOOL_FE_TAG:-}|g" \
        -e "s|_%TF_ACR_LOGIN_SERVER%_|${TF_ACR_LOGIN_SERVER:-}|g" \
        "$file"
}

check_command() {
    if ! command -v "$1" &>/dev/null; then
        print_error "'$1' is not installed or not in PATH."
        print_info "Install it and re-run: $2"
        exit 1
    fi
    print_success "$1 $(${1} --version 2>/dev/null | head -1 || echo 'found')"
}
