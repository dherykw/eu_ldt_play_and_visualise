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
PROJECT_ROOT="$(cd "$PROD_DIR/../.." && pwd)"

# Load environment file
ENV_FILE="${PROD_DIR}/.env"
if [ ! -f "$ENV_FILE" ]; then
  echo -e "${RED}❌ File .env not found at: $ENV_FILE${NC}"
  echo -e "${YELLOW}💡 Create it: cp .env.sample .env${NC}"
  exit 1
fi

source "$ENV_FILE"

# Get build ID from argument or use timestamp
BUILD_ID="${1:-$(date +%Y%m%d-%H%M%S)}"

# Determine build mode
USE_LOCAL_IMAGES="${USE_LOCAL_IMAGES:-false}"

echo -e "${CYAN}════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}  Building Docker Images - PlayAndVisualise         ${NC}"
echo -e "${CYAN}════════════════════════════════════════════════════${NC}"
echo ""

# Check Docker is available
if ! command -v docker &> /dev/null; then
  echo -e "${RED}❌ Docker is not installed or not in PATH${NC}"
  exit 1
fi

if [ "$USE_LOCAL_IMAGES" = "true" ]; then
  echo -e "${CYAN}📌 Building for LOCAL Minikube...${NC}"

  # Check if Minikube is running
  if ! minikube status &>/dev/null; then
    echo -e "${RED}❌ Minikube is not running!${NC}"
    echo -e "${YELLOW}Start it with: minikube start${NC}"
    exit 1
  fi

  echo -e "${CYAN}🔗 Connecting to Minikube Docker daemon...${NC}"
  eval $(minikube docker-env)

  BACKEND_TAG="${BACKEND_IMAGE}"
  FRONTEND_TAG="${FRONTEND_IMAGE}"

  echo -e "${YELLOW}Backend Tag:  ${BACKEND_TAG}${NC}"
  echo -e "${YELLOW}Frontend Tag: ${FRONTEND_TAG}${NC}"
else
  echo -e "${CYAN}📌 Building for Azure Container Registry...${NC}"

  REGISTRY="${REGISTRY:-euldtshared.azurecr.io}"
  REPO_BACKEND="${REPO_BACKEND:-eu-ldt-pv-prod}"
  REPO_FRONTEND="${REPO_FRONTEND:-eu-ldt-pv-prod-fe}"

  BACKEND_TAG="${REGISTRY}/${REPO_BACKEND}:${BUILD_ID}"
  FRONTEND_TAG="${REGISTRY}/${REPO_FRONTEND}:${BUILD_ID}"

  echo -e "${YELLOW}Build ID:     ${BUILD_ID}${NC}"
  echo -e "${YELLOW}Registry:     ${REGISTRY}${NC}"
  echo -e "${YELLOW}Backend Tag:  ${BACKEND_TAG}${NC}"
  echo -e "${YELLOW}Frontend Tag: ${FRONTEND_TAG}${NC}"

  # Login to ACR
  echo ""
  echo -e "${CYAN}🔐 Logging in to Azure Container Registry...${NC}"
  if [ -z "${ACR_USERNAME:-}" ] || [ -z "${ACR_PASSWORD:-}" ]; then
    echo -e "${RED}❌ ACR credentials not found in .env${NC}"
    echo -e "${YELLOW}   Set ACR_USERNAME and ACR_PASSWORD${NC}"
    exit 1
  fi

  echo "${ACR_PASSWORD}" | docker login "${REGISTRY}" \
    --username "${ACR_USERNAME}" \
    --password-stdin || {
      echo -e "${RED}❌ ACR login failed${NC}"
      exit 1
    }

  echo -e "${GREEN}✅ Logged in to ACR${NC}"
fi

echo ""

# Build backend
echo -e "${CYAN}🔨 Building backend image...${NC}"
echo -e "${YELLOW}   Source: ${PROJECT_ROOT}/backend${NC}"
echo -e "${YELLOW}   Tag:    ${BACKEND_TAG}${NC}"

BACKEND_DIR="${PROJECT_ROOT}/backend"
if [ ! -d "$BACKEND_DIR" ]; then
  echo -e "${RED}❌ Backend directory not found: $BACKEND_DIR${NC}"
  exit 1
fi

if [ ! -f "${BACKEND_DIR}/Dockerfile" ]; then
  echo -e "${RED}❌ Dockerfile not found in: $BACKEND_DIR${NC}"
  exit 1
fi

docker build \
  -t "${BACKEND_TAG}" \
  -f "${BACKEND_DIR}/Dockerfile" \
  "${BACKEND_DIR}" || {
    echo -e "${RED}❌ Backend build failed${NC}"
    exit 1
  }

echo -e "${GREEN}✅ Backend image built${NC}"
echo ""

# Build frontend
echo -e "${CYAN}🔨 Building frontend image...${NC}"
echo -e "${YELLOW}   Source:   ${PROJECT_ROOT}/frontend${NC}"
echo -e "${YELLOW}   Tag:      ${FRONTEND_TAG}${NC}"
echo -e "${YELLOW}   API URL:  ${TOOL1_API_BASE_URL}/api${NC}"

FRONTEND_DIR="${PROJECT_ROOT}/frontend"
if [ ! -d "$FRONTEND_DIR" ]; then
  echo -e "${RED}❌ Frontend directory not found: $FRONTEND_DIR${NC}"
  exit 1
fi

if [ ! -f "${FRONTEND_DIR}/Dockerfile" ]; then
  echo -e "${RED}❌ Dockerfile not found in: $FRONTEND_DIR${NC}"
  exit 1
fi

docker build \
  --build-arg VITE_API_URL="${TOOL1_API_BASE_URL}/api" \
  -t "${FRONTEND_TAG}" \
  -f "${FRONTEND_DIR}/Dockerfile" \
  "${FRONTEND_DIR}" || {
    echo -e "${RED}❌ Frontend build failed${NC}"
    exit 1
  }

echo -e "${GREEN}✅ Frontend image built${NC}"
echo ""

# Push images if using ACR
if [ "$USE_LOCAL_IMAGES" = "false" ]; then
  echo -e "${CYAN}📤 Pushing images to registry...${NC}"

  docker push "${BACKEND_TAG}" || {
    echo -e "${RED}❌ Backend push failed${NC}"
    exit 1
  }
  echo -e "${GREEN}  ✓${NC} Backend pushed: ${BACKEND_TAG}"

  docker push "${FRONTEND_TAG}" || {
    echo -e "${RED}❌ Frontend push failed${NC}"
    exit 1
  }
  echo -e "${GREEN}  ✓${NC} Frontend pushed: ${FRONTEND_TAG}"
fi

echo ""
echo -e "${GREEN}════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}  ✅ Build completed successfully!${NC}"
echo -e "${GREEN}════════════════════════════════════════════════════${NC}"
echo ""

if [ "$USE_LOCAL_IMAGES" = "true" ]; then
  echo -e "${YELLOW}📋 Built images (local):${NC}"
  echo -e "   Backend:  ${BACKEND_TAG}"
  echo -e "   Frontend: ${FRONTEND_TAG}"
  echo ""
  echo -e "${YELLOW}💡 Next steps:${NC}"
  echo -e "   1. Run: make deploy"
  echo ""

  # Reset Docker env
  eval $(minikube docker-env -u)

  echo -e "${YELLOW}💡 Tip: Docker CLI is back to normal daemon${NC}"
else
  echo -e "${YELLOW}📋 Built images (ACR):${NC}"
  echo -e "   Backend:  ${BACKEND_TAG}"
  echo -e "   Frontend: ${FRONTEND_TAG}"
  echo ""
  echo -e "${YELLOW}💡 Next steps:${NC}"
  echo -e "   1. Update .env with:"
  echo -e "      CONTAINER_IMAGE_TOOL_BE_TAG=${BUILD_ID}"
  echo -e "      CONTAINER_IMAGE_TOOL_FE_TAG=${BUILD_ID}"
  echo -e "   2. Run: make deploy"
fi
echo ""
