#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../../.." && pwd)"
ENV_FILE="$SCRIPT_DIR/../../.env"
CHART_DIR="$PROJECT_ROOT/infrastructure/chart"
VALUES_FILE="$SCRIPT_DIR/../../values-local.yaml"

if [ -z "${NAMESPACE:-}" ] && [ -f "$ENV_FILE" ]; then
    set -a; source "$ENV_FILE"; set +a
fi

GREEN='\033[0;32m'; RED='\033[0;31m'; BLUE='\033[0;34m'; NC='\033[0m'
ok()  { echo -e "${GREEN}  ✓ $1${NC}"; }
err() { echo -e "${RED}  ✗ $1${NC}"; exit 1; }

echo ""
echo -e "${BLUE}=============================================="
echo -e "  STEP 2 - HELM DEPLOY (AKS)"
echo -e "==============================================${NC}"
echo ""

command -v helm &>/dev/null || err "helm is not installed"

NAMESPACE="${NAMESPACE:-playvisualise}"
echo "  Namespace  : $NAMESPACE"
echo "  Context    : $(kubectl config current-context 2>/dev/null || echo '<unknown>')"
echo "  Images     : ACR (${REGISTRY:-?})"
echo ""

escape_yaml_value() { printf '%s' "${1:-}" | sed 's/\\/\\\\/g; s/"/\\"/g'; }

echo "  Generating values-local.yaml..."
cat > "$VALUES_FILE" <<EOF
# Auto-generated from .env — do not commit
postgres:
  user: "$(escape_yaml_value "${TOOL1_PG_USER:-postgres}")"
  password: "$(escape_yaml_value "${TOOL1_PG_PASSWORD:-}")"
  appUser: "$(escape_yaml_value "${TOOL1_APP_PG_USER:-app_user}")"
  appPassword: "$(escape_yaml_value "${TOOL1_APP_PG_PASSWORD:-}")"
  serviceHost: "$(escape_yaml_value "${TOOL1_PG_SERVICE_HOST:-localhost}")"

oauth2:
  baseUrl: "$(escape_yaml_value "${OAUTH2_BASE_URL:-}")"
  callbackUrl: "$(escape_yaml_value "${OAUTH2_CALLBACK_URL:-}")"
  clientSecret: "$(escape_yaml_value "${OAUTH2_CLIENT_SECRET:-}")"
  clientId: "$(escape_yaml_value "${OAUTH2_CLIENT_ID:-tool1}")"
  realm: "$(escape_yaml_value "${OAUTH2_REALM:-LDT}")"

app:
  hostname: "$(escape_yaml_value "${TOOL1_HOSTNAME:-}")"
  frontendUrl: "$(escape_yaml_value "${FRONTEND_URL:-}")"
  cookieDomain: "$(escape_yaml_value "${COOKIE_DOMAIN:-}")"
  toolsListApi: "$(escape_yaml_value "${TOOLS_LIST_API:-}")"
  apiBaseUrl: "$(escape_yaml_value "${TOOL1_API_BASE_URL:-}")"
  environmentName: cloud
  frontendPort: ${FRONTEND_PORT:-8080}

images:
  useLocal: false
  pullPolicy: "IfNotPresent"
  backend:
    image: "$(escape_yaml_value "${BACKEND_IMAGE:-${REGISTRY}/${REPO_BACKEND}}")"
    tag: "$(escape_yaml_value "${CONTAINER_IMAGE_TOOL_BE_TAG}")"
  frontend:
    image: "$(escape_yaml_value "${FRONTEND_IMAGE:-${REGISTRY}/${REPO_FRONTEND}}")"
    tag: "$(escape_yaml_value "${CONTAINER_IMAGE_TOOL_FE_TAG}")"

acr:
  registry: "$(escape_yaml_value "${REGISTRY:-}")"
  username: "$(escape_yaml_value "${ACR_USERNAME:-}")"
  password: "$(escape_yaml_value "${ACR_PASSWORD:-}")"
  repoBackend: "$(escape_yaml_value "${REPO_BACKEND:-}")"
  repoFrontend: "$(escape_yaml_value "${REPO_FRONTEND:-}")"
EOF
ok "values-local.yaml generated"
echo ""

kubectl create namespace "$NAMESPACE" --dry-run=client -o yaml | kubectl apply -f - 2>/dev/null || true
kubectl label namespace "$NAMESPACE" app.kubernetes.io/managed-by=Helm --overwrite 2>/dev/null || true
kubectl annotate namespace "$NAMESPACE" \
    meta.helm.sh/release-name=tool1 \
    meta.helm.sh/release-namespace="$NAMESPACE" \
    --overwrite 2>/dev/null || true
if ! kubectl get secret server-cert-secret -n "$NAMESPACE" &>/dev/null; then
    echo "  Creating server-cert-secret..."
    openssl req -x509 -newkey rsa:2048 -nodes \
        -subj '/CN=local-ca' \
        -keyout /tmp/_ca.key -out /tmp/_ca.crt -days 3650 2>/dev/null
    kubectl create secret generic server-cert-secret \
        --from-file=rootCA.pem=/tmp/_ca.crt \
        -n "$NAMESPACE" >/dev/null
    rm -f /tmp/_ca.crt /tmp/_ca.key
    ok "server-cert-secret created"
fi

echo "  Running helm upgrade --install..."
helm upgrade --install tool1 "$CHART_DIR" \
    --namespace "$NAMESPACE" \
    --create-namespace \
    --values "$VALUES_FILE" \
    --wait \
    --timeout 8m

echo ""
ok "Helm release deployed"
echo ""

echo -e "${GREEN}=============================================="
echo -e "  ACCESS INFORMATION"
echo -e "==============================================${NC}"
echo ""
echo "  URL : https://${TOOL1_HOSTNAME:-tool1.server.example}"
echo ""
ok "Step 2 complete"
