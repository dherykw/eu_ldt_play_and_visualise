#!/usr/bin/env bash
set -euo pipefail

# Colors
CYAN='\033[0;36m'
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
RED='\033[0;31m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROD_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

cd "$PROD_DIR"

# Load .env
if [ ! -f .env ]; then
  echo -e "${RED}❌ File .env not found.${NC}"
  exit 1
fi

source .env

# Determine if using local images or ACR
USE_LOCAL_IMAGES="${USE_LOCAL_IMAGES:-false}"

if [ "$USE_LOCAL_IMAGES" = "true" ]; then
  echo -e "${CYAN}🔧 Using LOCAL images (Minikube)...${NC}"
  echo -e "${YELLOW}   Backend:  ${BACKEND_IMAGE}${NC}"
  echo -e "${YELLOW}   Frontend: ${FRONTEND_IMAGE}${NC}"
  echo -e "${YELLOW}   Pull Policy: ${IMAGE_PULL_POLICY}${NC}"

  # For local builds, ACR secret is not needed
  SKIP_ACR_SECRET=true
else
  echo -e "${CYAN}🔧 Using ACR images...${NC}"
  echo -e "${YELLOW}   Registry: ${REGISTRY}${NC}"
  echo -e "${YELLOW}   Backend:  ${REGISTRY}/${REPO_BACKEND}:${CONTAINER_IMAGE_TOOL_BE_TAG}${NC}"
  echo -e "${YELLOW}   Frontend: ${REGISTRY}/${REPO_FRONTEND}:${CONTAINER_IMAGE_TOOL_FE_TAG}${NC}"

  # Validate ACR credentials
  echo -e "${CYAN}🔧 Validating ACR...${NC}"
  if [ -z "${ACR_USERNAME:-}" ] || [ -z "${ACR_PASSWORD:-}" ]; then
    echo -e "${RED}❌ ACR variables not found in .env.${NC}"
    echo -e "${YELLOW}   Check content of ACR_USERNAME and ACR_PASSWORD.${NC}"
    exit 1
  else
    echo -e "${GREEN}   ✓ Found ACR credentials.${NC}"
  fi

  echo -e "${CYAN}🔧 Generating ACR secret content...${NC}"
  ACR_JSON=$(cat <<EOF
{
  "auths": {
    "${REGISTRY}": {
      "username": "${ACR_USERNAME}",
      "password": "${ACR_PASSWORD}"
    }
  }
}
EOF
)

  ACR_DOCKERCONFIG_JSON=$(echo -n "${ACR_JSON}" | base64 | tr -d '\n')
  echo -e "${GREEN}   ✓ ACR secret content generated.${NC}"

  SKIP_ACR_SECRET=false
fi

# Create rendered directories
mkdir -p rendered
echo ""

# Export variables for rendering
export CONTAINER_IMAGE_TOOL_BE_TAG="${CONTAINER_IMAGE_TOOL_BE_TAG:-latest}"
export CONTAINER_IMAGE_TOOL_FE_TAG="${CONTAINER_IMAGE_TOOL_FE_TAG:-latest}"

# Set image names based on mode
if [ "$USE_LOCAL_IMAGES" = "true" ]; then
  FULL_BACKEND_IMAGE="${BACKEND_IMAGE}"
  FULL_FRONTEND_IMAGE="${FRONTEND_IMAGE}"
  PULL_POLICY="${IMAGE_PULL_POLICY:-Never}"
else
  FULL_BACKEND_IMAGE="${REGISTRY}/${REPO_BACKEND}:${CONTAINER_IMAGE_TOOL_BE_TAG}"
  FULL_FRONTEND_IMAGE="${REGISTRY}/${REPO_FRONTEND}:${CONTAINER_IMAGE_TOOL_FE_TAG}"
  PULL_POLICY="Always"
fi

render_file() {
  local src="$1"
  local dst="$2"

  echo -e "  ${CYAN}→${NC} Processing: $(basename $src)"

  sed \
    -e "s|_%NAMESPACE%_|${NAMESPACE}|g" \
    -e "s|_%TOOL1_PG_USER%_|${TOOL1_PG_USER}|g" \
    -e "s|_%TOOL1_APP_PG_USER%_|${TOOL1_APP_PG_USER}|g" \
    -e "s|_%TOOL1_PG_SERVICE_HOST%_|${TOOL1_PG_SERVICE_HOST}|g" \
    -e "s|_%DB_USERNAME%_|${TOOL1_APP_PG_USER}|g" \
    -e "s|_%OAUTH2_BASE_URL%_|${OAUTH2_BASE_URL}|g" \
    -e "s|_%OAUTH2_CALLBACK_URL%_|${OAUTH2_CALLBACK_URL}|g" \
    -e "s|_%OAUTH2_CLIENT_ID%_|${OAUTH2_CLIENT_ID}|g" \
    -e "s|_%OAUTH2_REALM%_|${OAUTH2_REALM}|g" \
    -e "s|_%FRONTEND_URL%_|${FRONTEND_URL}|g" \
    -e "s|_%TOOL1_HOSTNAME%_|${TOOL1_HOSTNAME}|g" \
    -e "s|_%COOKIE_DOMAIN%_|${COOKIE_DOMAIN}|g" \
    -e "s|_%TOOLS_LIST_API%_|${TOOLS_LIST_API}|g" \
    -e "s|_%TOOL1_API_BASE_URL%_|${TOOL1_API_BASE_URL}|g" \
    -e "s|_%BACKEND_IMAGE%_|${FULL_BACKEND_IMAGE}|g" \
    -e "s|_%FRONTEND_IMAGE%_|${FULL_FRONTEND_IMAGE}|g" \
    -e "s|_%IMAGE_PULL_POLICY%_|${PULL_POLICY}|g" \
    -e "s|_%CONTAINER_IMAGE_TOOL_BE_TAG%_|${CONTAINER_IMAGE_TOOL_BE_TAG}|g" \
    -e "s|_%CONTAINER_IMAGE_TOOL_FE_TAG%_|${CONTAINER_IMAGE_TOOL_FE_TAG}|g" \
    "$src" > "$dst"
}

render_secrets() {
  local src="$1"
  local dst="$2"

  echo -e "  ${CYAN}→${NC} Processing: $(basename $src) ${YELLOW}(with base64)${NC}"

  sed \
    -e "s|_%TOOL1_PG_PASSWORD%_|${TOOL1_PG_PASSWORD}|g" \
    -e "s|_%TOOL1_APP_PG_PASSWORD%_|${TOOL1_APP_PG_PASSWORD}|g" \
    -e "s|_%DB_PASSWORD%_|${TOOL1_APP_PG_PASSWORD}|g" \
    -e "s|_%NAMESPACE%_|${NAMESPACE}|g" \
    -e "s|_%OAUTH2_CLIENT_SECRET%_|${OAUTH2_CLIENT_SECRET}|g" \
    "$src" > "$dst"
}

echo -e "${CYAN}🔧 Rendering manifests...${NC}"
echo ""

render_file "manifests/namespace.yml" "rendered/namespace.yml"
render_file "manifests/configMap.yml" "rendered/configMap.yml"
render_file "manifests/tool1-fe-config-configmap.yaml" "rendered/tool1-fe-config-configmap.yaml"

# Render ACR secret only if not using local images
if [ "$SKIP_ACR_SECRET" = "false" ]; then
  echo -e "${CYAN}🔧 Rendering ACR secret...${NC}"
  cat > rendered/acr-secret.yml <<EOF
apiVersion: v1
kind: Secret
metadata:
  name: acr-secret
  namespace: ${NAMESPACE}
type: kubernetes.io/dockerconfigjson
data:
  .dockerconfigjson: ${ACR_DOCKERCONFIG_JSON}
EOF
  echo -e "${GREEN}   ✓${NC} ACR secret rendered"
else
  echo -e "${YELLOW}⚠️  Skipping ACR secret (using local images)${NC}"
  # Create empty file to avoid errors in Makefile
  touch rendered/acr-secret.yml
fi

render_secrets "manifests/secretsMap.yml" "rendered/secretsMap.yml"
render_file "manifests/file-storage.yml" "rendered/file-storage.yml"
render_file "manifests/statefulSet.yml" "rendered/statefulSet.yml"
render_file "manifests/service.yml" "rendered/service.yml"
render_file "manifests/ingress.yml" "rendered/ingress.yml"

echo ""
echo -e "${GREEN}✅ All manifests and secrets rendered!${NC}"
echo -e "${CYAN}   Output: ./rendered/${NC}"
echo ""
