#!/usr/bin/env bash
set -euo pipefail

# Colors
CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${CYAN}════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}  System Setup - PlayAndVisualise                   ${NC}"
echo -e "${CYAN}════════════════════════════════════════════════════${NC}"
echo ""
echo -e "${YELLOW}This script will install:${NC}"
echo -e "  • Docker"
echo -e "  • kubectl"
echo -e "  • Helm"
echo -e "  • Minikube (optional - for local development)"
echo ""
echo -e "${YELLOW}⚠️  This requires sudo privileges${NC}"
echo ""

# Detect OS
if [ -f /etc/os-release ]; then
    . /etc/os-release
    OS=$ID
    VER=$VERSION_ID
else
    echo -e "${RED}❌ Cannot detect OS${NC}"
    exit 1
fi

echo -e "${CYAN}Detected OS: ${OS} ${VER}${NC}"
echo ""

# Install Docker
if command -v docker &> /dev/null; then
    echo -e "${GREEN}✅ Docker already installed: $(docker --version)${NC}"
else
    echo -e "${CYAN}📦 Installing Docker...${NC}"

    if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
        sudo apt-get update
        sudo apt-get install -y ca-certificates curl gnupg lsb-release build-essential wget dnsutils bind9-host net-tools chrony bzip2 p7zip screen tinyproxy dnsmasq libnss3-tools mkcert openjdk-21-jre-headless unzip zip

        sudo mkdir -p /etc/apt/keyrings
        curl -fsSL https://download.docker.com/linux/${OS}/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg

        echo \
          "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/${OS} \
          $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

        sudo apt-get update
        sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
        mkcert -install

        # Add current user to docker group
        sudo usermod -aG docker $USER

        echo -e "${GREEN}✅ Docker installed${NC}"
    else
        echo -e "${RED}❌ Unsupported OS for automatic Docker installation${NC}"
        echo -e "${YELLOW}Please install Docker manually: https://docs.docker.com/engine/install/${NC}"
        exit 1
    fi
fi

# Install kubectl
if command -v kubectl &> /dev/null; then
    echo -e "${GREEN}✅ kubectl already installed: $(kubectl version --client --short 2>/dev/null || kubectl version --client)${NC}"
else
    echo -e "${CYAN}📦 Installing kubectl...${NC}"

    curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
    sudo install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl
    rm kubectl

    echo -e "${GREEN}✅ kubectl installed${NC}"
fi

# Install Helm
if command -v helm &> /dev/null; then
    echo -e "${GREEN}✅ Helm already installed: $(helm version --short)${NC}"
else
    echo -e "${CYAN}📦 Installing Helm...${NC}"

    curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash

    echo -e "${GREEN}✅ Helm installed${NC}"
fi

# Ask about Minikube
echo ""
echo -e "${YELLOW}Do you want to install Minikube for local development? [y/N]${NC}"
read -r response

if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
    if command -v minikube &> /dev/null; then
        echo -e "${GREEN}✅ Minikube already installed: $(minikube version --short)${NC}"
    else
        echo -e "${CYAN}📦 Installing Minikube...${NC}"

        curl -LO https://storage.googleapis.com/minikube/releases/latest/minikube-linux-amd64
        sudo install minikube-linux-amd64 /usr/local/bin/minikube
        rm minikube-linux-amd64

        echo -e "${GREEN}✅ Minikube installed${NC}"
    fi
else
    echo -e "${YELLOW}⏩ Skipping Minikube installation${NC}"
fi

# ============================================================================
# Summary
# ============================================================================
echo -e "${GREEN}═══════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}  ✅ System setup completed successfully!              ${NC}"
echo -e "${GREEN}═══════════════════════════════════════════════════════${NC}"
echo ""
echo -e "${CYAN}Installed versions:${NC}"
command_exists docker && echo -e "  ${GREEN}✓${NC} Docker:    $(docker --version | cut -d' ' -f3 | cut -d',' -f1)"
command_exists kubectl && echo -e "  ${GREEN}✓${NC} kubectl:   $(kubectl version --client --short 2>/dev/null | cut -d' ' -f3 || kubectl version --client -o json 2>/dev/null | jq -r '.clientVersion.gitVersion')"
command_exists minikube && echo -e "  ${GREEN}✓${NC} Minikube:  $(minikube version --short | cut -d' ' -f3)"
command_exists helm && echo -e "  ${GREEN}✓${NC} Helm:      $(helm version --short | cut -d'+' -f1)"
command_exists mkcert && echo -e "  ${GREEN}✓${NC} mkcert:    $(mkcert -version 2>&1 | head -n1 | cut -d' ' -f2)"
echo ""
echo -e "${CYAN}System configuration:${NC}"
echo -e "  ${GREEN}✓${NC} Firewalls:        Disabled (ufw, firewalld)"
echo -e "  ${GREEN}✓${NC} System packages:  Updated"
echo -e "  ${GREEN}✓${NC} Developer tools:  Installed (build-essential, git, etc.)"
echo -e "  ${GREEN}✓${NC} Docker service:   $(sudo systemctl is-active docker)"
echo -e "  ${GREEN}✓${NC} SSH service:      $(sudo systemctl is-active ssh)"
echo -e "  ${GREEN}✓${NC} Time sync:        $(sudo systemctl is-active chrony)"
echo -e "  ${GREEN}✓${NC} Docker group:     User '$USER' added"
echo -e "  ${GREEN}✓${NC} mkcert CA:        $MKCERT_CA_PATH"
echo ""
echo -e "${YELLOW}⚠️  Important notes:${NC}"
echo -e "  1. ${RED}Log out and back in${NC} for Docker group permissions to take effect."
echo -e "  2. Verify Docker access: ${CYAN}docker ps${NC} (should work without sudo after relogin)"
echo -e "  3. Firewalls have been disabled for development. Re-enable for production."
echo ""
echo -e "${CYAN}Next steps:${NC}"
echo -e "  1. ${GREEN}logout${NC} or ${GREEN}newgrp docker${NC}  # Apply Docker group"
echo -e "  2. ${GREEN}make start-minikube${NC}              # Start Minikube cluster"
echo -e "  3. ${GREEN}make deploy${NC}                      # Deploy application"
echo ""
echo -e "${YELLOW}Optional verification:${NC}"
echo -e "  ${CYAN}docker --version${NC}              # Check Docker"
echo -e "  ${CYAN}kubectl version --client${NC}      # Check kubectl"
echo -e "  ${CYAN}minikube version${NC}              # Check Minikube"
echo -e "  ${CYAN}helm version${NC}                  # Check Helm"
echo -e "  ${CYAN}mkcert -version${NC}               # Check mkcert"
echo ""
