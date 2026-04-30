#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Alejandro Lalaguna
# - Pablo García


# ==============================================================================
# Tool 8 (EU LDT AI Notebook) - Local Deployment Script
# ==============================================================================
# This script automates the deployment of Tool 8 to a local Kind cluster
# It mirrors the Azure Pipeline (build-and-deploy.yml) for local development
# ==============================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
SCRIPTS_DIR="$SCRIPT_DIR/scripts"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# ==============================================================================
# Helper Functions
# ==============================================================================

print_header() {
    echo ""
    echo -e "${BLUE}=============================================="
    echo -e "$1"
    echo -e "==============================================  ${NC}"
    echo ""
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

confirm() {
    read -p "$1 (y/N): " -n 1 -r
    echo
    [[ $REPLY =~ ^[Yy]$ ]]
}

run_script() {
    local script_name="$1"
    local script_path="$SCRIPTS_DIR/$script_name"

    if [ ! -f "$script_path" ]; then
        print_error "Script not found: $script_path"
        exit 1
    fi

    chmod +x "$script_path"
    bash "$script_path"
}

# ==============================================================================
# Main Menu
# ==============================================================================

show_menu() {
    clear
    print_header "TOOL 8 - LOCAL DEPLOYMENT MENU"
    echo "Project: $PROJECT_ROOT"
    echo ""
    echo "CLUSTER SETUP:"
    echo "  1) Setup Kind cluster"
    echo "  2) Install Reflector (secret replication)"
    echo "2.1) Pull images from external registry"
    echo ""
    echo "BUILD CONTAINERS (matches Azure Pipeline jobs):"
    echo "  3) Build tool8-api backend"
    echo "  4) Build KServe proxy"
    echo "  5) Build central dashboard"
    echo "  6) Build CRUD web apps (Jupyter, Volumes, Tensorboards)"
    echo "  7) Build KServe models web app"
    echo "  8) Build Kubeflow Pipelines (Frontend & Backend)"
    echo "  9) Build Dex"
    echo " 10) Build GitLab (Webservice & Workhorse)"
    echo " 11) Build ALL containers"
    echo ""
    echo "DEPLOYMENT PREPARATION:"
    echo " 12) Patch deployment files for local Kind"
    echo ""
    echo "DEPLOYMENT:"
    echo " 13) Deploy Kubeflow (Model Manager)"
    echo " 14) Deploy Model Registry (GitLab)"
    echo " 15) Deploy Backend API"
    echo " 16) Deploy KServe Proxy"
    echo " 17) Deploy Inference Infrastructure"
    echo " 18) Deploy Swagger API Documentation"
    echo " 19) Apply Security Remediations"
    echo " 20) Sync msdk-docs repository"
    echo " 21) Deploy Edge Infrastructure (KubeEdge)"
    echo " 22) Deploy Keycloak-Kubeflow Sync CronJob"
    echo " 23) Deploy Access Denied Page (403)"
    echo " 24) Deploy ALL components"
    echo ""
    echo "AUTOMATED WORKFLOWS:"
    echo "  a) Full deployment (setup + build + deploy)"
    echo "  r) Registry deployment (setup + pull + deploy)"
    echo "  w) Build all containers only"
    echo "  c) Deploy to existing cluster"
    echo ""
    echo "UTILITIES:"
    echo "  s) Show cluster status"
    echo "  l) Show logs"
    echo "  z) Delete Kind cluster"
    echo ""
    echo "  q) Quit"
    echo ""
}

# ==============================================================================
# Individual Build Functions
# ==============================================================================

setup_cluster() {
    print_header "SETTING UP KIND CLUSTER"
    run_script "01-setup-kind.sh"
    print_success "Kind cluster setup complete"
}

install_reflector() {
    print_header "INSTALLING REFLECTOR (SECRET REPLICATION)"
    run_script "02-install-reflector.sh"
}

pull_registry_images() {
    print_header "PULL IMAGES FROM EXTERNAL REGISTRY"
    run_script "02.1-pull-registry-images.sh"
}

build_backend() {
    print_header "BUILDING TOOL8-API BACKEND"
    run_script "03-build-backend.sh"
}

build_kserve_proxy() {
    print_header "BUILDING KSERVE PROXY"
    run_script "04-build-kserve-proxy.sh"
}

build_central_dashboard() {
    print_header "BUILDING CENTRAL DASHBOARD"
    run_script "05-build-central-dashboard.sh"
}

build_crud_webapps() {
    print_header "BUILDING CRUD WEB APPS"
    run_script "06-build-crud-webapps.sh"
}

build_kserve_models() {
    print_header "BUILDING KSERVE MODELS WEB APP"
    run_script "07-build-kserve-models-webapp.sh"
}

build_pipelines() {
    print_header "BUILDING KUBEFLOW PIPELINES"
    run_script "08-build-pipelines.sh"
}

build_dex() {
    print_header "BUILDING DEX"
    run_script "12-build-dex.sh"
}

build_gitlab() {
    print_header "BUILDING GITLAB"
    run_script "13-build-gitlab.sh"
}

build_all() {
    print_header "BUILDING ALL CONTAINERS"

    local start_time=$(date +%s)

    build_backend
    build_kserve_proxy
    build_central_dashboard
    build_crud_webapps
    build_kserve_models
    build_pipelines
    build_dex
    build_gitlab

    local end_time=$(date +%s)
    local duration=$((end_time - start_time))
    local minutes=$((duration / 60))
    local seconds=$((duration % 60))

    print_success "All containers built successfully in ${minutes}m ${seconds}s"
}

patch_deployments() {
    print_header "PATCH DEPLOYMENTS FOR LOCAL KIND"
    run_script "09-patch-deployments-for-local.sh"
}

deploy_kubeflow() {
    print_header "DEPLOY KUBEFLOW"
    run_script "10-deploy-kubeflow.sh"
}

deploy_backend() {
    print_header "DEPLOY BACKEND API"
    run_script "11-deploy-backend.sh"
}

deploy_model_registry() {
    print_header "DEPLOY MODEL REGISTRY (GITLAB)"
    run_script "14-deploy-model-registry.sh"
}

deploy_kserve_proxy() {
    print_header "DEPLOY KSERVE PROXY"
    run_script "15-deploy-kserve-proxy.sh"
}

deploy_inference_infra() {
    print_header "DEPLOY INFERENCE INFRASTRUCTURE"
    run_script "16-deploy-inference-infra.sh"
}

deploy_swagger_docs() {
    print_header "DEPLOY SWAGGER API DOCUMENTATION"
    run_script "17-deploy-swagger-docs.sh"
}

deploy_edge_infra() {
    print_header "DEPLOY EDGE INFRASTRUCTURE (KUBEEDGE)"
    run_script "18-deploy-edge-infra.sh"
}

deploy_sync_cronjob() {
    print_header "DEPLOY KEYCLOAK-KUBEFLOW SYNC CRONJOB"
    run_script "19-deploy-sync-cronjob.sh"
}

deploy_access_denied_page() {
    print_header "DEPLOY ACCESS DENIED PAGE (403)"
    run_script "20-deploy-access-denied-page.sh"
}

provision_pipeline_runner() {
    print_header "PROVISION PIPELINE-RUNNER RBAC"

    local PROVISION_SCRIPT="$PROJECT_ROOT/infrastructure/model-manager/integration/17_provision_pipeline_runner_rbac.sh"

    if [ ! -f "$PROVISION_SCRIPT" ]; then
        print_warning "Provisioning script not found: $PROVISION_SCRIPT"
        return 0
    fi

    echo "Waiting for Kubeflow components to be ready..."

    # Wait for kubeflow-edit ClusterRole (indicates RBAC is configured)
    echo -n "  Waiting for Kubeflow RBAC... "
    for i in {1..30}; do
        if kubectl get clusterrole kubeflow-edit &>/dev/null; then
            echo "✓"
            break
        fi
        sleep 2
    done

    # Find the default user namespace
    echo -n "  Waiting for default user namespace... "
    local DEFAULT_NS=""
    for i in {1..30}; do
        for ns in "kubeflow-ldt-user" "kubeflow-user-example-com"; do
            if kubectl get namespace "$ns" &>/dev/null; then
                DEFAULT_NS="$ns"
                echo "✓ ($DEFAULT_NS)"
                break 2
            fi
        done
        sleep 2
    done

    if [ -z "$DEFAULT_NS" ]; then
        print_warning "Default user namespace not found after 60s"
        print_warning "You may need to run manually: $PROVISION_SCRIPT <namespace>"
        return 0
    fi

    echo ""
    print_success "Prerequisites ready!"
    echo ""
    echo "Provisioning pipeline-runner ServiceAccount and RBAC..."
    bash "$PROVISION_SCRIPT" "$DEFAULT_NS"
}

apply_cluster_hardening() {
    print_header "APPLY CLUSTER HARDENING (PSS BASELINE)"

    local HARDENING_SCRIPT="$PROJECT_ROOT/infrastructure/model-manager/integration/18_cluster_hardening.sh"

    if [ ! -f "$HARDENING_SCRIPT" ]; then
        print_warning "Cluster hardening script not found: $HARDENING_SCRIPT"
        return 0
    fi

    # Find the default user namespace (same logic as provision_pipeline_runner)
    echo -n "  Waiting for default user namespace... "
    local DEFAULT_NS=""
    for i in {1..30}; do
        for ns in "kubeflow-ldt-user" "kubeflow-user-example-com"; do
            if kubectl get namespace "$ns" &>/dev/null; then
                DEFAULT_NS="$ns"
                echo "✓ ($DEFAULT_NS)"
                break 2
            fi
        done
        sleep 2
    done

    if [ -z "$DEFAULT_NS" ]; then
        print_warning "Default user namespace not found after 60s"
        print_warning "You may need to run manually: $HARDENING_SCRIPT --namespace <ns>"
        return 0
    fi

    echo ""
    echo "Applying PSS Baseline to user namespace '$DEFAULT_NS'..."
    chmod +x "$HARDENING_SCRIPT"
    bash "$HARDENING_SCRIPT" --namespace "$DEFAULT_NS"
}

apply_security_remediations() {
    print_header "APPLY SECURITY REMEDIATIONS"

    local SECURITY_SCRIPT="$PROJECT_ROOT/infrastructure/security/scripts/apply-all-remediations.sh"

    if [ ! -f "$SECURITY_SCRIPT" ]; then
        print_error "Security script not found: $SECURITY_SCRIPT"
        return 1
    fi

    print_success "Found security script: $SECURITY_SCRIPT"
    echo ""
    echo "This will apply:"
    echo "  - NetworkPolicies (MinIO, Registry, Egress)"
    echo "  - LimitRanges and ResourceQuotas"
    echo ""

    chmod +x "$SECURITY_SCRIPT"
    "$SECURITY_SCRIPT" --no-restart

    print_success "Security remediations applied successfully!"
}

deploy_all() {
    print_header "DEPLOYING ALL COMPONENTS"

    echo "Step 1: Patching deployment files for local Kind..."
    patch_deployments

    echo ""
    echo "Step 2: Deploying Kubeflow (Model Manager)..."
    deploy_kubeflow

    echo ""
    echo "Step 2.1: Provisioning pipeline-runner RBAC..."
    provision_pipeline_runner

    echo ""
    echo "Step 2.2: Applying cluster hardening (PSS Baseline)..."
    apply_cluster_hardening

    echo ""
    echo "Step 3: Deploying Model Registry (GitLab)..."
    deploy_model_registry

    echo ""
    echo "Step 4: Deploying Backend API..."
    deploy_backend

    echo ""
    echo "Step 5: Deploying KServe Proxy..."
    deploy_kserve_proxy

    echo ""
    echo "Step 6: Deploying Inference Infrastructure..."
    deploy_inference_infra

    echo ""
    echo "Step 7: Deploying Swagger API Documentation..."
    deploy_swagger_docs

    echo ""
    echo "Step 8: Applying Security Remediations..."
    apply_security_remediations

    echo ""
    echo "Step 9: Syncing msdk-docs repository..."
    run_script "14.2-sync-msdk-docs.sh"

    echo ""
    echo "Step 10: Deploying Keycloak-Kubeflow Sync CronJob..."
    deploy_sync_cronjob

    echo ""
    echo "Step 11: Deploying Access Denied Page (403)..."
    deploy_access_denied_page

    echo ""
    echo "Step 12: Deploying Edge Infrastructure (KubeEdge)..."
    deploy_edge_infra

    print_success "All components deployed successfully!"
}

# ==============================================================================
# Automated Workflows
# ==============================================================================

full_deployment() {
    print_header "FULL DEPLOYMENT"
    print_warning "This will:"
    echo "  1. Setup a new Kind cluster"
    echo "  2. Install Reflector (secret replication)"
    echo "  3. Build all container images"
    echo "  4. Patch deployment files for local"
    echo "  5. Deploy all components"
    echo ""

    if ! confirm "Continue?"; then
        return
    fi

    setup_cluster
    install_reflector
    build_all
    deploy_all

    print_success "Full deployment complete!"
    show_access_info
}

registry_deployment() {
    print_header "REGISTRY DEPLOYMENT"
    print_warning "This will:"
    echo "  1. Setup a new Kind cluster"
    echo "  2. Install Reflector (secret replication)"
    echo "  3. Pull images from external registry"
    echo "  4. Patch deployment files for local"
    echo "  5. Deploy all components"
    echo ""

    if ! confirm "Continue?"; then
        return
    fi

    setup_cluster
    install_reflector
    pull_registry_images
    deploy_all

    print_success "Registry deployment complete!"
    show_access_info
}

deploy_existing() {
    print_header "DEPLOY TO EXISTING CLUSTER"
    print_warning "This assumes:"
    echo "  - Kind cluster is running"
    echo "  - All container images are built"
    echo ""

    if ! confirm "Continue?"; then
        return
    fi

    deploy_all
    show_access_info
}

# ==============================================================================
# Utilities
# ==============================================================================

show_status() {
    print_header "CLUSTER STATUS"

    if ! command -v kubectl &> /dev/null; then
        print_error "kubectl not found"
        return
    fi

    echo "Nodes:"
    kubectl get nodes || print_error "Cluster not accessible"

    echo ""
    echo "Namespaces:"
    kubectl get namespaces || true

    echo ""
    echo "All pods:"
    kubectl get pods --all-namespaces || true

    echo ""
    echo "Docker images in Kind cluster:"
    docker exec kind-control-plane crictl images 2>/dev/null | grep -E "eu-ldt|tool8|kserve|kubeflow" || true
}

show_logs() {
    print_header "SHOW LOGS"
    echo "Available namespaces:"
    kubectl get namespaces -o name 2>/dev/null || print_error "Cluster not accessible"

    echo ""
    read -p "Enter namespace: " namespace
    read -p "Enter pod name (or part of it): " pod_pattern

    pod=$(kubectl get pods -n "$namespace" 2>/dev/null | grep "$pod_pattern" | head -1 | awk '{print $1}')

    if [ -z "$pod" ]; then
        print_error "No pod found matching '$pod_pattern' in namespace '$namespace'"
        return
    fi

    print_success "Showing logs for pod: $pod"
    kubectl logs -n "$namespace" "$pod" --tail=100 -f
}

delete_cluster() {
    print_header "DELETE KIND CLUSTER"
    print_warning "This will permanently delete the Kind cluster and all data"

    if ! confirm "Are you sure?"; then
        return
    fi

    CLUSTER_NAME="${KIND_CLUSTER_NAME:-kind}"
    kind delete cluster --name "$CLUSTER_NAME"
    print_success "Cluster '$CLUSTER_NAME' deleted"
}

show_access_info() {
    print_header "ACCESS INFORMATION"

    if [ -f "$PROJECT_ROOT/.env-local" ]; then
        source "$PROJECT_ROOT/.env-local"
    fi

    echo -e "${GREEN}Kubeflow Dashboard:${NC}"
    echo "  URL: https://${KUBEFLOW_DOMAIN:-kubeflow.example.com}:${KIND_HTTPS_PORT:-9443}"
    echo "  Email: user@example.com"
    echo "  Password: 12341234"
    echo ""
    echo -e "${GREEN}GitLab (Model Registry):${NC}"
    echo "  URL: https://${GITLAB_DOMAIN:-gitlab.example.com}:${KIND_HTTPS_PORT:-9443}"
    echo "  Username: root"
    echo "  Password: (run: kubectl get secret -n model-registry model-registry-gitlab-initial-root-password -ojsonpath='{.data.password}' | base64 --decode)"
    echo ""
    echo -e "${YELLOW}Add to /etc/hosts:${NC}"
    echo "  127.0.0.1 ${KUBEFLOW_DOMAIN:-kubeflow.example.com}"
    echo "  127.0.0.1 ${GITLAB_DOMAIN:-gitlab.example.com}"
    echo "  127.0.0.1 ${MINIO_DOMAIN:-minio.example.com}"
}

# ==============================================================================
# Main Loop
# ==============================================================================

main() {
    while true; do
        show_menu
        read -p "Enter choice: " choice

        case $choice in
            1) setup_cluster; read -p "Press Enter to continue..." ;;
            2) install_reflector; read -p "Press Enter to continue..." ;;
            2.1) pull_registry_images; read -p "Press Enter to continue..." ;;
            3) build_backend; read -p "Press Enter to continue..." ;;
            4) build_kserve_proxy; read -p "Press Enter to continue..." ;;
            5) build_central_dashboard; read -p "Press Enter to continue..." ;;
            6) build_crud_webapps; read -p "Press Enter to continue..." ;;
            7) build_kserve_models; read -p "Press Enter to continue..." ;;
            8) build_pipelines; read -p "Press Enter to continue..." ;;
            9) build_dex; read -p "Press Enter to continue..." ;;
            10) build_gitlab; read -p "Press Enter to continue..." ;;
            11) build_all; read -p "Press Enter to continue..." ;;
            12) patch_deployments; read -p "Press Enter to continue..." ;;
            13) deploy_kubeflow; read -p "Press Enter to continue..." ;;
            14) deploy_model_registry; read -p "Press Enter to continue..." ;;
            15) deploy_backend; read -p "Press Enter to continue..." ;;
            16) deploy_kserve_proxy; read -p "Press Enter to continue..." ;;
            17) deploy_inference_infra; read -p "Press Enter to continue..." ;;
            18) deploy_swagger_docs; read -p "Press Enter to continue..." ;;
            19) apply_security_remediations; read -p "Press Enter to continue..." ;;
            20) run_script "14.2-sync-msdk-docs.sh"; read -p "Press Enter to continue..." ;;
            21) deploy_edge_infra; read -p "Press Enter to continue..." ;;
            22) deploy_sync_cronjob; read -p "Press Enter to continue..." ;;
            23) deploy_access_denied_page; read -p "Press Enter to continue..." ;;
            24) deploy_all; read -p "Press Enter to continue..." ;;
            a|A) full_deployment; read -p "Press Enter to continue..." ;;
            r|R) registry_deployment; read -p "Press Enter to continue..." ;;
            w|W) build_all; read -p "Press Enter to continue..." ;;
            c|C) deploy_existing; read -p "Press Enter to continue..." ;;
            s|S) show_status; read -p "Press Enter to continue..." ;;
            l|L) show_logs; read -p "Press Enter to continue..." ;;
            z|Z) delete_cluster; read -p "Press Enter to continue..." ;;
            q|Q) print_success "Goodbye!"; exit 0 ;;
            *) print_error "Invalid choice"; sleep 1 ;;
        esac
    done
}

# ==============================================================================
# Entry Point
# ==============================================================================

if [ "$1" == "--help" ] || [ "$1" == "-h" ]; then
    cat << EOF
Tool 8 (EU LDT AI Notebook) - Local Deployment Script

This script automates the deployment of Tool 8 to a local Kind cluster.
It mirrors the Azure Pipeline (build-and-deploy.yml) for local development.

Usage:
  $0                  Interactive menu
  $0 --help          Show this help message
  $0 setup            Setup Kind cluster
  $0 build-all        Build all containers
  $0 full             Full deployment (setup + build + deploy)
  $0 status           Show cluster status

Environment variables are loaded from .env-local in the project root.

For more information, see: CICD/local/README.md
EOF
    exit 0
fi

# Non-interactive mode
case "$1" in
    setup) setup_cluster ;;
    build-all) build_all ;;
    full) full_deployment ;;
    status) show_status ;;
    *) main ;;
esac
