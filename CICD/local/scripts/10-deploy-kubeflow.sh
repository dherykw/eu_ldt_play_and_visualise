#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Alejandro Lalaguna
# - Pablo García

set -e

# ==============================================================================
# Script: 10-deploy-kubeflow.sh
# Description: Deploy Kubeflow (Model Manager) to Kind cluster
# ==============================================================================

echo "=========================================="
echo "10 - DEPLOY KUBEFLOW (MODEL MANAGER)"
echo "=========================================="

# Source environment variables
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

if [ -f "$PROJECT_ROOT/.env-deploy-local" ]; then
    set -a
    source "$PROJECT_ROOT/.env-deploy-local"
    set +a
fi

# Configuration (matching Azure pipeline - uses overlay/cloud)
KUSTOMIZE_OVERLAY="$PROJECT_ROOT/infrastructure/model-manager/kustomize/overlay/cloud"
DEPLOYMENT_FILE="$PROJECT_ROOT/infrastructure/model-manager/deployment.yml"

# Export TAG and IMAGE_REPOSITORY for integration scripts
export TAG="${BUILD_ID:-local}"
export IMAGE_PULL_POLICY="${IMAGE_PULL_POLICY:-IfNotPresent}"
export IMAGE_REPOSITORY="${DOCKER_REPOSITORY:-eu-ldt-ain-int}"

echo "Configuration:"
echo "  Project root: $PROJECT_ROOT"
echo "  Kustomize overlay: $KUSTOMIZE_OVERLAY"
echo "  Deployment file: $DEPLOYMENT_FILE"
echo "  TAG: $TAG"
echo "  IMAGE_REPOSITORY: $IMAGE_REPOSITORY"
echo ""

cd "$PROJECT_ROOT"

# Check if kustomize exists
if ! command -v kustomize &> /dev/null; then
    echo "Installing kustomize..."
    KUSTOMIZE_DIR="$PROJECT_ROOT/bin"
    mkdir -p "$KUSTOMIZE_DIR"

    curl -s "https://raw.githubusercontent.com/kubernetes-sigs/kustomize/release-kustomize-v5.3/hack/install_kustomize.sh" | bash

    if [ -f "./kustomize" ]; then
        mv ./kustomize "$KUSTOMIZE_DIR/"
        export PATH="$KUSTOMIZE_DIR:$PATH"
        echo "✓ kustomize installed"
    fi
fi

# Clone Kubeflow manifests repository (matching Azure pipeline)
echo ""
echo "Cloning Kubeflow manifests repository..."
cd "$PROJECT_ROOT/infrastructure/model-manager"

if [ -d "manifests" ]; then
    echo "Directory 'manifests' already exists"
else
    git clone \
        --branch v1.9.1-branch \
        --single-branch https://github.com/kubeflow/manifests.git manifests || {
        echo "Failed to clone kubeflow manifests repository"
        exit 1
    }
    echo "✓ Kubeflow manifests cloned"
fi

cd "$PROJECT_ROOT"

# Run integration patch scripts (matching Azure pipeline)
echo ""
echo "Running Model Manager integration patches..."
if [ -d "$PROJECT_ROOT/infrastructure/model-manager/integration" ]; then
    cd "$PROJECT_ROOT/infrastructure/model-manager/integration"
    if [ -f "patch.sh" ]; then
        chmod +x patch.sh *.sh 2>/dev/null || true
        ./patch.sh
        echo "✓ Model Manager integration patches applied"
    fi
    cd "$PROJECT_ROOT"
else
    echo "Warning: Model Manager integration directory not found"
fi

# Install prerequisites
echo ""
echo "Installing prerequisites..."

# Deploy Redis for OAuth2 Proxy (matching Azure pipeline)
echo ""
echo "Deploying Redis for OAuth2 Proxy..."
kubectl create namespace oauth2-proxy --dry-run=client -o yaml | kubectl apply -f -

if kubectl get deployment redis -n oauth2-proxy &> /dev/null; then
    echo "Redis deployment already exists. Skipping creation."
else
    echo "Creating Redis deployment..."
    kubectl create deployment redis --image=redis:7-alpine -n oauth2-proxy

    echo "Exposing Redis service..."
    kubectl expose deployment redis --port=6379 -n oauth2-proxy
fi

echo "Waiting for Redis to be ready..."
kubectl wait --for=condition=available --timeout=60s deployment/redis -n oauth2-proxy || echo "Redis not yet ready, continuing..."

echo "✓ Redis deployed"

# Configure CoreDNS to resolve kubeflow.example.com to Istio Ingress Gateway
echo ""
echo "Configuring CoreDNS for internal domain resolution..."

# Wait for Istio Ingress Gateway to be deployed
echo "Waiting for Istio Ingress Gateway service..."
for i in {1..30}; do
  if kubectl get svc -n istio-system istio-ingressgateway &>/dev/null; then
    break
  fi
  sleep 2
done

# Install Ingress Controller
echo ""
echo "Installing nginx ingress controller..."
kubectl apply -f https://kind.sigs.k8s.io/examples/ingress/deploy-ingress-nginx.yaml || true

echo "Waiting for ingress controller to be ready..."
kubectl wait --namespace ingress-nginx \
    --for=condition=ready pod \
    --selector=app.kubernetes.io/component=controller \
    --timeout=5m || true

# Enable configuration snippets for GitLab ingress compatibility
echo ""
echo "Configuring NGINX for configuration-snippet annotations..."
kubectl patch configmap ingress-nginx-controller -n ingress-nginx \
  --type merge \
  -p '{"data":{"allow-snippet-annotations":"true","annotations-risk-level":"Critical","client-header-buffer-size":"128k","large-client-header-buffers":"8 128k","proxy-buffer-size":"128k","proxy-buffers":"8 128k","proxy-busy-buffers-size":"256k"}}' || echo "Warning: Failed to configure NGINX"

echo "Restarting NGINX controller to apply changes..."
kubectl delete pod -n ingress-nginx -l app.kubernetes.io/component=controller || echo "Warning: Failed to restart controller"
kubectl wait --for=condition=ready pod -l app.kubernetes.io/component=controller -n ingress-nginx --timeout=2m || echo "Warning: Controller restart timeout"

# Always regenerate deployment file to ensure latest changes are applied
echo ""
echo "Regenerating Kubeflow deployment file..."

# Remove old deployment file
if [ -f "$DEPLOYMENT_FILE" ]; then
    echo "Removing old deployment file..."
    rm -f "$DEPLOYMENT_FILE"
fi

if [ ! -d "$KUSTOMIZE_OVERLAY" ]; then
    echo "Error: Kustomize overlay directory not found at $KUSTOMIZE_OVERLAY"
    exit 1
fi

cd "$KUSTOMIZE_OVERLAY"

echo "Building kubeflow manifests from overlay/cloud..."
if command -v kustomize &> /dev/null; then
    kustomize build . > "$DEPLOYMENT_FILE" || {
        echo "Failed to build kubeflow manifests"
        exit 1
    }
elif [ -f "$PROJECT_ROOT/bin/kustomize" ]; then
    "$PROJECT_ROOT/bin/kustomize" build . > "$DEPLOYMENT_FILE" || {
        echo "Failed to build kubeflow manifests"
        exit 1
    }
else
    echo "Error: kustomize not found"
    exit 1
fi

echo "✓ Deployment file generated at $DEPLOYMENT_FILE"
cd "$PROJECT_ROOT"

# Deploy Kubeflow (3 iterations due to dependencies)
# Each iteration includes CoreDNS and Istio port configuration to ensure proper setup

# Helper function to configure Istio and CoreDNS
configure_istio_and_coredns() {
  local iteration=$1
  echo ""
  echo "Configuring Istio and CoreDNS (iteration $iteration)..."

  # Wait for Istio Ingress Gateway to be deployed
  echo "Waiting for Istio Ingress Gateway service..."
  for i in {1..30}; do
    if kubectl get svc -n istio-system istio-ingressgateway &>/dev/null; then
      break
    fi
    sleep 2
  done

  # Get host machine IP (for Kind cluster access via host ports)
  HOST_IP=$(hostname -I | awk '{print $1}')

  if [ -z "$HOST_IP" ]; then
    # Fallback to localhost if hostname -I fails
    HOST_IP="127.0.0.1"
  fi

  if [ -n "$HOST_IP" ]; then
    echo "Host machine IP: $HOST_IP (for Kind cluster access)"

    # Patch CoreDNS ConfigMap to add hosts entry
    kubectl get configmap coredns -n kube-system -o yaml > /tmp/coredns-original.yaml

    # Check if hosts plugin already exists
    if kubectl get configmap coredns -n kube-system -o yaml | grep -q "kubeflow.example.com"; then
      echo "CoreDNS already configured for kubeflow.example.com"
    else
      # Add hosts entry pointing to host machine IP (for Kind cluster access via host ports 9080/9443)
      kubectl patch configmap coredns -n kube-system --type merge -p '{"data":{"Corefile":".:53 {\n    errors\n    health {\n       lameduck 5s\n    }\n    ready\n    kubernetes cluster.local in-addr.arpa ip6.arpa {\n       pods insecure\n       fallthrough in-addr.arpa ip6.arpa\n       ttl 30\n    }\n    hosts {\n      '"$HOST_IP"' kubeflow.example.com\n      '"$HOST_IP"' gitlab.example.com\n      fallthrough\n    }\n    prometheus :9153\n    forward . /etc/resolv.conf {\n       max_concurrent 1000\n    }\n    cache 30\n    loop\n    reload\n    loadbalance\n}\n"}}' || echo "Failed to patch CoreDNS, continuing..."

      # Restart CoreDNS
      kubectl rollout restart -n kube-system deployment/coredns || true
      sleep 5
    fi

    echo "✓ CoreDNS configured for kubeflow.example.com -> $HOST_IP (via Kind host ports)"
  else
    echo "Warning: Could not get host machine IP, skipping CoreDNS configuration"
  fi
}

echo ""
echo "Deploying Kubeflow (1st iteration)..."
kubectl apply -f "$DEPLOYMENT_FILE" || true

configure_istio_and_coredns "1"

echo "Waiting for pods (1st iteration)..."
sleep 30
kubectl wait --for=condition=Ready pods --all -n kubeflow --timeout=15m 2>/dev/null || true
kubectl wait --for=condition=Ready pods --all -n knative-serving --timeout=15m 2>/dev/null || true

# Deploy Fluent-bit ConfigMap for audit logging
echo ""
echo "Deploying Fluent-bit ConfigMap for audit logging..."

# Generate ConfigMap with optional Loki OUTPUT section
FLUENTBIT_CONFIGMAP_TEMP="/tmp/fluentbit-configmap-$$.yaml"
cp "$PROJECT_ROOT/infrastructure/kubeflow/fluentbit-configmap.yaml" "$FLUENTBIT_CONFIGMAP_TEMP"

# If LOKI_ENDPOINT is set, add OUTPUT section to fluent-bit.conf
if [ -n "$LOKI_ENDPOINT" ]; then
    LOKI_PORT="${LOKI_PORT:-3100}"
    echo "  Loki endpoint configured: $LOKI_ENDPOINT:$LOKI_PORT"

    # Add OUTPUT section to fluent-bit.conf using sed
    sed -i '/parsers.conf:/i\
\    [OUTPUT]\
        Name        loki\
        Match       *\
        Host        '"$LOKI_ENDPOINT"'\
        Port        '"$LOKI_PORT"'\
        URI         /loki/api/v1/push\
        Labels      job=kubeflow\
        Line_Format json\
' "$FLUENTBIT_CONFIGMAP_TEMP"
else
    echo "  No Loki endpoint configured, logs will be collected but not forwarded"
fi

# Apply the ConfigMap
kubectl apply -f "$FLUENTBIT_CONFIGMAP_TEMP"
rm -f "$FLUENTBIT_CONFIGMAP_TEMP"

echo "✓ Fluent-bit ConfigMap deployed"

# Deploy Istio CNI (matching PreDeploy stage in Azure pipeline)
# Required for PSS Baseline compatibility: replaces istio-init (which needs NET_ADMIN)
# with a node-level DaemonSet, so user namespace pods remain non-privileged.
echo ""
echo "Deploying Istio CNI..."
if [ -f "$PROJECT_ROOT/infrastructure/istio-cni-config.yaml" ] && \
   [ -f "$PROJECT_ROOT/infrastructure/istio-cni-node.yaml" ]; then
    kubectl apply -f "$PROJECT_ROOT/infrastructure/istio-cni-config.yaml" || true
    kubectl apply -f "$PROJECT_ROOT/infrastructure/istio-cni-node.yaml" || true

    echo "Waiting for Istio CNI DaemonSet..."
    for ns in kube-system istio-system; do
        if kubectl get daemonset istio-cni-node -n "$ns" &>/dev/null; then
            kubectl rollout status daemonset/istio-cni-node -n "$ns" --timeout=120s || true
            break
        fi
    done
    echo "✓ Istio CNI deployed"
else
    echo "Warning: Istio CNI manifests not found at infrastructure/istio-cni-config.yaml"
    echo "  PSS Baseline enforcement may block pods with Istio sidecar injection."
fi

echo ""
echo "Deploying Kubeflow (2nd iteration)..."
kubectl apply -f "$DEPLOYMENT_FILE" || true

configure_istio_and_coredns "2"

echo "Waiting for pods (2nd iteration)..."
sleep 30
kubectl wait --for=condition=Ready pods --all -n kubeflow --timeout=15m 2>/dev/null || true
kubectl wait --for=condition=Ready pods --all -n knative-serving --timeout=15m 2>/dev/null || true

echo ""
echo "Deploying Kubeflow (3rd iteration - final)..."
kubectl apply -f "$DEPLOYMENT_FILE" || true

configure_istio_and_coredns "3"

echo "Waiting for pods (3rd iteration)..."
sleep 30
kubectl wait --for=condition=Ready pods --all -n kubeflow --timeout=15m 2>/dev/null || true
kubectl wait --for=condition=Ready pods --all -n knative-serving --timeout=15m 2>/dev/null || true

# Patch Argo Workflow Controller to use valid argoexec image from quay.io
# The gcr.io/ml-pipeline images are no longer available in the public registry
echo ""
echo "Patching Argo Workflow Controller to use quay.io images..."
if kubectl get deployment workflow-controller -n kubeflow &>/dev/null; then
    # Patch the deployment to use quay.io images
    kubectl patch deployment workflow-controller -n kubeflow --type='json' -p='[
      {"op": "replace", "path": "/spec/template/spec/containers/0/image", "value": "quay.io/argoproj/workflow-controller:v3.4.17"},
      {"op": "replace", "path": "/spec/template/spec/containers/0/args", "value": ["--configmap", "workflow-controller-configmap", "--executor-image", "quay.io/argoproj/argoexec:v3.4.17"]}
    ]'
    echo "Waiting for workflow-controller rollout..."
    kubectl rollout status deployment workflow-controller -n kubeflow --timeout=120s || true
    echo "✓ Argo Workflow Controller patched to use quay.io/argoproj images"
else
    echo "Warning: workflow-controller deployment not found, skipping patch"
fi

# Patch kube-rbac-proxy containers to use quay.io/brancz images
# gcr.io/kubebuilder/kube-rbac-proxy has been deprecated and removed
echo ""
echo "Patching kube-rbac-proxy images to use quay.io/brancz..."
for deployment in kserve-controller-manager pvcviewer-controller-manager; do
    if kubectl get deployment "$deployment" -n kubeflow &>/dev/null; then
        kubectl patch deployment "$deployment" -n kubeflow --type='json' -p='[
          {"op": "replace", "path": "/spec/template/spec/containers/1/image", "value": "quay.io/brancz/kube-rbac-proxy:v0.13.1"}
        ]' && echo "✓ $deployment patched" || echo "Warning: failed to patch $deployment"
    fi
done
if kubectl get deployment tensorboard-controller-deployment -n kubeflow &>/dev/null; then
    kubectl patch deployment tensorboard-controller-deployment -n kubeflow --type='json' -p='[
      {"op": "replace", "path": "/spec/template/spec/containers/1/image", "value": "quay.io/brancz/kube-rbac-proxy:v0.8.0"}
    ]' && echo "✓ tensorboard-controller-deployment patched" || echo "Warning: failed to patch tensorboard-controller-deployment"
fi

# Ensure KServe webhook certificate is issued by cert-manager
# The Certificate + Issuer resources are in the kubeflow manifests but cert-manager
# may not have processed them yet.  Without the secret the controller cannot start.
echo ""
echo "Ensuring KServe webhook certificate exists..."
if ! kubectl get secret kserve-webhook-server-cert -n kubeflow &>/dev/null; then
    echo "Secret kserve-webhook-server-cert not found — ensuring cert-manager resources exist..."
    kubectl apply -f - <<'CERT_EOF'
apiVersion: cert-manager.io/v1
kind: Issuer
metadata:
  name: selfsigned-issuer
  namespace: kubeflow
spec:
  selfSigned: {}
---
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: serving-cert
  namespace: kubeflow
spec:
  commonName: kserve-webhook-server-service.kubeflow.svc
  dnsNames:
    - kserve-webhook-server-service.kubeflow.svc
  issuerRef:
    kind: Issuer
    name: selfsigned-issuer
  secretName: kserve-webhook-server-cert
CERT_EOF
    echo "Waiting for certificate to be issued..."
    kubectl wait --for=condition=Ready certificate/serving-cert \
        -n kubeflow --timeout=120s 2>/dev/null \
        && echo "✓ KServe webhook certificate issued" \
        || echo "Warning: certificate not ready in time"
else
    echo "✓ kserve-webhook-server-cert already exists"
fi

# Wait for KServe controller and webhook to be ready before applying runtimes
echo ""
echo "Waiting for kserve-controller-manager to be ready..."
kubectl wait --for=condition=available deployment/kserve-controller-manager \
    -n kubeflow --timeout=180s 2>/dev/null \
    && echo "✓ kserve-controller-manager is ready" \
    || echo "Warning: kserve-controller-manager did not become ready in time, proceeding anyway"

# Apply KServe default ClusterServingRuntimes
# These are not included in the Kubeflow manifests and must be applied separately
echo ""
echo "Applying KServe ClusterServingRuntimes..."
KSERVE_VERSION="$(kubectl get deployment kserve-controller-manager -n kubeflow \
    -o jsonpath='{.spec.template.spec.containers[?(@.name=="manager")].image}' 2>/dev/null \
    | grep -oP 'v\d+\.\d+\.\d+' || echo 'v0.13.1')"
LOCAL_RUNTIMES="$PROJECT_ROOT/infrastructure/model-manager/manifests/contrib/kserve/kserve/kserve-cluster-resources.yaml"
if kubectl apply -k "https://github.com/kserve/kserve/config/runtimes?ref=${KSERVE_VERSION}" 2>/dev/null; then
    echo "✓ KServe ClusterServingRuntimes applied from GitHub (${KSERVE_VERSION})"
elif [ -f "$LOCAL_RUNTIMES" ]; then
    echo "GitHub URL failed, falling back to local kserve-cluster-resources.yaml..."
    kubectl apply -f "$LOCAL_RUNTIMES" \
        && echo "✓ KServe ClusterServingRuntimes applied from local manifests" \
        || { echo "✗ Failed to apply KServe ClusterServingRuntimes"; exit 1; }
else
    echo "✗ Could not apply KServe ClusterServingRuntimes: GitHub URL failed and local file not found at $LOCAL_RUNTIMES"
    exit 1
fi

# Check deployment status
echo ""
echo "=========================================="
echo "Kubeflow Deployment Status"
echo "=========================================="

echo ""
echo "Kubeflow namespace pods:"
kubectl get pods -n kubeflow 2>/dev/null || echo "No pods in kubeflow namespace yet"

echo ""
echo "Knative Serving namespace pods:"
kubectl get pods -n knative-serving 2>/dev/null || echo "No pods in knative-serving namespace yet"

echo ""
echo "Knative Eventing namespace pods:"
kubectl get pods -n knative-eventing 2>/dev/null || echo "No pods in knative-eventing namespace yet"

echo ""
echo "=========================================="
echo "Kubeflow deployment completed!"
echo "=========================================="
