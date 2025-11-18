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

# Load environment file
ENV_FILE="${PROD_DIR}/.env"
if [ -f "$ENV_FILE" ]; then
  source "$ENV_FILE"
fi

NAMESPACE="${NAMESPACE:-playvisualise}"

echo -e "${CYAN}════════════════════════════════════════════════════${NC}"
echo -e "${CYAN}  Deployment Verification - ${NAMESPACE}            ${NC}"
echo -e "${CYAN}════════════════════════════════════════════════════${NC}"
echo ""

# Check namespace exists
if ! kubectl get namespace "$NAMESPACE" &>/dev/null; then
  echo -e "${RED}❌ Namespace '${NAMESPACE}' does not exist${NC}"
  exit 1
fi

echo -e "${GREEN}✅ Namespace '${NAMESPACE}' exists${NC}"
echo ""

# Check pods
echo -e "${CYAN}📦 Pods:${NC}"
kubectl get pods -n "$NAMESPACE" -o wide

POD_STATUS=$(kubectl get pods -n "$NAMESPACE" -l app=tool1 -o jsonpath='{.items[0].status.phase}' 2>/dev/null || echo "NotFound")

echo ""
if [ "$POD_STATUS" = "Running" ]; then
  echo -e "${GREEN}✅ Pod is Running${NC}"

  # Check container statuses
  BACKEND_READY=$(kubectl get pods -n "$NAMESPACE" -l app=tool1 -o jsonpath='{.items[0].status.containerStatuses[?(@.name=="tool1-be")].ready}' 2>/dev/null || echo "false")
  FRONTEND_READY=$(kubectl get pods -n "$NAMESPACE" -l app=tool1 -o jsonpath='{.items[0].status.containerStatuses[?(@.name=="tool1-fe")].ready}' 2>/dev/null || echo "false")
  PG_READY=$(kubectl get pods -n "$NAMESPACE" -l app=tool1 -o jsonpath='{.items[0].status.containerStatuses[?(@.name=="tool1-pg")].ready}' 2>/dev/null || echo "false")

  echo -e "   Backend:   $([ "$BACKEND_READY" = "true" ] && echo "${GREEN}Ready${NC}" || echo "${RED}Not Ready${NC}")"
  echo -e "   Frontend:  $([ "$FRONTEND_READY" = "true" ] && echo "${GREEN}Ready${NC}" || echo "${RED}Not Ready${NC}")"
  echo -e "   PostgreSQL:$([ "$PG_READY" = "true" ] && echo "${GREEN}Ready${NC}" || echo "${RED}Not Ready${NC}")"
elif [ "$POD_STATUS" = "NotFound" ]; then
  echo -e "${RED}❌ No pod found with label app=tool1${NC}"
else
  echo -e "${YELLOW}⚠️  Pod status: ${POD_STATUS}${NC}"
fi

echo ""

# Check services
echo -e "${CYAN}🌐 Services:${NC}"
kubectl get svc -n "$NAMESPACE"
echo ""

# Check ingress
echo -e "${CYAN}🌍 Ingress:${NC}"
kubectl get ingress -n "$NAMESPACE"
echo ""

# Check PVC
echo -e "${CYAN}💾 Persistent Volume Claims:${NC}"
kubectl get pvc -n "$NAMESPACE"
echo ""

# Check secrets
echo -e "${CYAN}🔐 Secrets:${NC}"
kubectl get secrets -n "$NAMESPACE" | grep -v "default-token" | grep -v "TYPE"
echo ""

# Check recent events
echo -e "${CYAN}📰 Recent Events (last 10):${NC}"
kubectl get events -n "$NAMESPACE" --sort-by=.metadata.creationTimestamp | tail -10
echo ""

echo -e "${CYAN}════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}  Verification Complete${NC}"
echo -e "${CYAN}════════════════════════════════════════════════════${NC}"
