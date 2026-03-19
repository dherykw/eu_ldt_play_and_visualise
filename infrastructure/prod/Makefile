# Makefile for PlayAndVisualise - Production Environment
# Usage: make <target>

.PHONY: help check-env check-certs setup start-minikube stop-minikube build-images render deploy verify logs logs-follow shell psql restart clean destroy clean-rendered

# Default target - shows help
.DEFAULT_GOAL := help

# Colors for output
CYAN := \033[0;36m
GREEN := \033[0;32m
YELLOW := \033[0;33m
RED := \033[0;31m
NC := \033[0m # No Color

# Configuration
NAMESPACE := playvisualise
SCRIPTS_DIR := scripts
MANIFESTS_DIR := manifests
RENDERED_DIR := rendered
CERTS_DIR := certs

# Build ID (can be overridden: make build BUILD_ID=v1.2.3)
BUILD_ID ?= $(shell date +%Y%m%d-%H%M%S)

# CA certificate path
CA_CERT_FILE := $(CERTS_DIR)/rootCA.pem

# Check if .env exists
check-env:
	@if [ ! -f .env ]; then \
		echo "$(RED)❌ The .env file does not exist!$(NC)"; \
		echo "$(YELLOW)Copy env.example to .env and configure it:$(NC)"; \
		echo "  cp .env.example .env"; \
		echo "  vim .env"; \
		exit 1; \
	fi

# Check if CA certificate exists
check-certs:
	@if [ ! -f "$(CA_CERT_FILE)" ]; then \
		echo "$(RED)❌ CA certificate not found: $(CA_CERT_FILE)$(NC)"; \
		echo ""; \
		echo "$(YELLOW)Please copy your rootCA.pem to the certs/ directory:$(NC)"; \
		echo "  mkdir -p $(CERTS_DIR)"; \
		echo "  cp ~/.local/share/mkcert/rootCA.pem $(CERTS_DIR)/"; \
		echo ""; \
		echo "$(YELLOW)Or if using a different CA certificate:$(NC)"; \
		echo "  cp /path/to/your/rootCA.pem $(CERTS_DIR)/"; \
		echo ""; \
		exit 1; \
	fi
	@echo "$(GREEN)✓$(NC) CA certificate found: $(CA_CERT_FILE)"

help: ## Shows this help
	@echo "$(CYAN)═══════════════════════════════════════════════════════$(NC)"
	@echo "$(CYAN)  PlayAndVisualise - Production Deployment            $(NC)"
	@echo "$(CYAN)═══════════════════════════════════════════════════════$(NC)"
	@echo ""
	@echo "$(GREEN)Available commands:$(NC)"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  $(CYAN)%-25s$(NC) %s\n", $$1, $$2}'
	@echo ""
	@echo "$(YELLOW)Example workflow:$(NC)"
	@echo "  1. make setup              # Install system tools (one time)"
	@echo "  2. make start-minikube     # Start Minikube cluster"
	@echo "  3. cp .env.example .env     # Create environment file"
	@echo "  4. vim .env                # Configure variables"
	@echo "  5. mkdir -p certs && cp ~/.local/share/mkcert/rootCA.pem certs/"
	@echo "  6. make build-images       # Build & push images"
	@echo "  7. make deploy             # Deploy to Kubernetes"
	@echo "  8. make verify             # Check deployment status"
	@echo "  9. make logs               # View application logs"
	@echo ""

setup: ## Installs Docker, kubectl, Helm (and optionally Minikube)
	@echo "$(CYAN)🔧 Installing required tools...$(NC)"
	@echo "$(YELLOW)⚠️  This operation requires sudo and may take a few minutes$(NC)"
	@./$(SCRIPTS_DIR)/setup-system.sh

start-minikube: ## Starts Minikube cluster & enables ingress
	@echo "$(CYAN)🚀 Starting Minikube...$(NC)"
	@if minikube status >/dev/null 2>&1; then \
		echo "$(GREEN)✅ Minikube is already running$(NC)"; \
	else \
		minikube start --cpus=4 --memory=10240 --disk-size=60g --driver=docker; \
		echo "$(GREEN)✅ Minikube started$(NC)"; \
	fi
	@echo "$(CYAN)📦 Enabling Ingress...$(NC)"
	@minikube addons enable ingress
	@echo "$(GREEN)✅ Ingress enabled$(NC)"
	@echo ""
	@echo "$(YELLOW)Minikube IP:$(NC) $$(minikube ip)"
	@echo "$(YELLOW)Add to /etc/hosts:$(NC) $$(minikube ip) tool1.server.example tool5.server.example"

stop-minikube: ## Stops Minikube cluster
	@echo "$(CYAN)⏸️  Stopping Minikube...$(NC)"
	@minikube stop
	@echo "$(GREEN)✅ Minikube stopped$(NC)"

build-images: check-env ## Builds Docker images (locally or pushes to ACR)
	@echo "$(CYAN)🐳 Building Docker images...$(NC)"
	@./$(SCRIPTS_DIR)/build-images.sh $(BUILD_ID)

render: check-env check-certs ## Renders manifests from templates using .env variables
	@echo "$(CYAN)🔧 Rendering manifests...$(NC)"
	@./$(SCRIPTS_DIR)/render-manifests.sh
	@echo "$(GREEN)✅ Manifests rendered to ./$(RENDERED_DIR)/$(NC)"

deploy: check-env check-certs render ## Deploys application to Kubernetes
	@echo "$(CYAN)🚀 Deploying PlayAndVisualise application...$(NC)"
	@echo ""
	@echo "$(CYAN)🔐 Creating CA certificate Secret...$(NC)"
	@kubectl create namespace $(NAMESPACE) --dry-run=client -o yaml | kubectl apply -f - >/dev/null 2>&1
	@kubectl create secret generic server-cert-secret \
		--from-file=rootCA.pem=$(CA_CERT_FILE) \
		--namespace=$(NAMESPACE) \
		--dry-run=client -o yaml | kubectl apply -f -
	@echo "$(GREEN)   ✓$(NC) Secret 'server-cert-secret' created/updated"
	@echo ""
	@. ./.env && \
	kubectl apply -f $(RENDERED_DIR)/namespace.yml && \
	echo "$(GREEN)   ✓$(NC) Namespace applied" && \
	kubectl apply -f $(RENDERED_DIR)/file-storage.yml && \
	echo "$(GREEN)   ✓$(NC) Storage applied" && \
	kubectl apply -f $(RENDERED_DIR)/acr-secret.yml && \
	echo "$(GREEN)   ✓$(NC) ACR Secret applied" && \
	kubectl apply -f $(RENDERED_DIR)/secretsMap.yml && \
	echo "$(GREEN)   ✓$(NC) Application Secrets applied" && \
	kubectl apply -f $(RENDERED_DIR)/configMap.yml && \
	echo "$(GREEN)   ✓$(NC) ConfigMap applied" && \
	kubectl apply -f $(RENDERED_DIR)/tool1-fe-config-configmap.yaml && \
	echo "$(GREEN)   ✓$(NC) Frontend Config applied" && \
	kubectl apply -f $(RENDERED_DIR)/statefulSet.yml && \
	echo "$(GREEN)   ✓$(NC) StatefulSet applied" && \
	kubectl apply -f $(RENDERED_DIR)/service.yml && \
	echo "$(GREEN)   ✓$(NC) Services applied" && \
	kubectl apply -f $(RENDERED_DIR)/ingress.yml && \
	echo "$(GREEN)   ✓$(NC) Ingress applied"
	@echo ""
	@echo "$(YELLOW)⏳ Waiting for tool1 pod to be ready (max 5min)...$(NC)"
	@kubectl wait --for=condition=ready pod -l app=tool1 -n $(NAMESPACE) --timeout=300s || \
		(echo "$(RED)⚠️  tool1 pod did not become ready in time. Check 'make logs' or 'make verify'.$(NC)" && true)
	@echo ""
	@echo "$(GREEN)✅ Deployment sequence completed!$(NC)"
	@echo ""
	@echo "$(CYAN)🌐 Application accessible at:$(NC)"
	@. ./.env && \
	echo "   • Frontend: $$FRONTEND_URL" && \
	echo "   • API:      $$TOOL1_API_BASE_URL/api"
	@echo ""
	@echo "$(YELLOW)📝 Check 'make verify' for detailed status.$(NC)"

verify: ## Checks deployment status
	@./$(SCRIPTS_DIR)/verify-deployment.sh

logs: ## Shows recent logs from main pod containers
	@echo "$(CYAN)📋 Logs from tool1-0...$(NC)"
	@echo ""
	@echo "$(YELLOW)=== Backend (tool1-be) ===$(NC)"
	@kubectl logs -n $(NAMESPACE) tool1-0 -c tool1-be --tail=30 || true
	@echo ""
	@echo "$(YELLOW)=== Frontend (tool1-fe) ===$(NC)"
	@kubectl logs -n $(NAMESPACE) tool1-0 -c tool1-fe --tail=30 || true
	@echo ""
	@echo "$(YELLOW)=== PostgreSQL (tool1-pg) ===$(NC)"
	@kubectl logs -n $(NAMESPACE) tool1-0 -c tool1-pg --tail=30 || true

logs-follow: ## Follows logs from backend container (Ctrl+C to exit)
	@echo "$(CYAN)📋 Following logs from tool1 backend container...$(NC)"
	@kubectl logs -n $(NAMESPACE) tool1-0 -c tool1-be -f

shell: ## Opens shell in backend container
	@echo "$(CYAN)🐚 Shell in tool1 backend container...$(NC)"
	@kubectl exec -it -n $(NAMESPACE) tool1-0 -c tool1-be -- /bin/sh

psql: ## Connects to PostgreSQL
	@echo "$(CYAN)🐘 Connecting to PostgreSQL...$(NC)"
	@. ./.env && \
	kubectl exec -it -n $(NAMESPACE) tool1-0 -c tool1-pg -- \
		psql -U $$TOOL1_PG_USER -d playvisualise

restart: ## Restarts the tool1 StatefulSet
	@echo "$(CYAN)🔄 Restarting tool1 StatefulSet...$(NC)"
	@kubectl rollout restart statefulset/tool1 -n $(NAMESPACE)
	@kubectl rollout status statefulset/tool1 -n $(NAMESPACE) --timeout=300s
	@echo "$(GREEN)✅ Restart completed$(NC)"

clean: ## Deletes deployment resources (keeps namespace, storage, CA cert)
	@echo "$(CYAN)🧹 Cleaning PlayAndVisualise deployment resources...$(NC)"
	@kubectl delete ingress tool1-ingress tool1-ingress-api -n $(NAMESPACE) --ignore-not-found=true
	@kubectl delete service tool1-api tool1-fe tool1-pg -n $(NAMESPACE) --ignore-not-found=true
	@kubectl delete statefulset tool1 -n $(NAMESPACE) --ignore-not-found=true
	@kubectl delete configmap tool1-config tool1-fe-config -n $(NAMESPACE) --ignore-not-found=true
	@kubectl delete secret tool1-secrets acr-secret -n $(NAMESPACE) --ignore-not-found=true
	@echo "$(GREEN)✅ tool1 resources deleted (CA cert and namespace preserved)$(NC)"

destroy: ## Deletes EVERYTHING (namespace, storage, PVs, CA cert Secret)
	@echo "$(RED)⚠️  WARNING: This will delete ALL data (namespace, PVs, everything)!$(NC)"
	@echo "$(YELLOW)Press Ctrl+C to cancel, Enter to continue...$(NC)"
	@read confirm
	@echo "$(CYAN)🔥 Deleting Kubernetes namespace...$(NC)"
	@kubectl delete namespace $(NAMESPACE) --ignore-not-found=true
	@echo "$(CYAN)🔥 Deleting Persistent Volumes (if any)...$(NC)"
	@kubectl delete pv postgres-pv --ignore-not-found=true
	@$(MAKE) clean-rendered
	@echo ""
	@echo "$(GREEN)✅ Everything destroyed$(NC)"
	@echo "$(YELLOW)Note: Local file certs/rootCA.pem was NOT deleted.$(NC)"

clean-rendered: ## Deletes rendered/ directory
	@echo "$(CYAN)🧹 Cleaning rendered/...$(NC)"
	@rm -rf $(RENDERED_DIR)/
	@echo "$(GREEN)✅ rendered/ directory deleted$(NC)"
