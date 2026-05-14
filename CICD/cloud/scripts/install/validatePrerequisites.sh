#!/bin/bash
set -euo pipefail
GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
ok()   { echo -e "${GREEN}  ✓ $1${NC}"; }
warn() { echo -e "${YELLOW}  ⚠ $1${NC}"; }
err()  { echo -e "${RED}  ✗ $1${NC}"; exit 1; }

echo "  Checking prerequisites..."

if ! command -v az &>/dev/null; then
    warn "az not found — installing Azure CLI..."
    curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash
    ok "Azure CLI installed"
else
    ok "az $(az version --query '"azure-cli"' -o tsv 2>/dev/null || echo 'found')"
fi

if ! command -v terraform &>/dev/null; then
    warn "terraform not found — installing Terraform..."
    sudo apt-get install -y gnupg software-properties-common curl lsb-release
    wget -O- https://apt.releases.hashicorp.com/gpg \
        | sudo gpg --dearmor -o /usr/share/keyrings/hashicorp-archive-keyring.gpg
    echo "deb [signed-by=/usr/share/keyrings/hashicorp-archive-keyring.gpg] \
https://apt.releases.hashicorp.com $(lsb_release -cs) main" \
        | sudo tee /etc/apt/sources.list.d/hashicorp.list
    sudo apt-get update && sudo apt-get install -y terraform
    ok "Terraform installed"
else
    ok "terraform $(terraform version -json 2>/dev/null | grep -o '"[0-9]*\.[0-9]*\.[0-9]*"' | head -1 || echo 'found')"
fi

for cmd in kubectl helm git; do
    command -v "$cmd" &>/dev/null && ok "$cmd found" || err "$cmd is not installed or not in PATH"
done
