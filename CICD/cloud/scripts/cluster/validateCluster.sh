#!/bin/bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../../.env"

GREEN='\033[0;32m'; RED='\033[0;31m'; BLUE='\033[0;34m'; NC='\033[0m'
ok()  { echo -e "${GREEN}  ✓ $1${NC}"; }
err() { echo -e "${RED}  ✗ $1${NC}"; exit 1; }

echo ""
echo -e "${BLUE}=============================================="
echo -e "  VALIDATE AKS CLUSTER"
echo -e "==============================================${NC}"
echo ""

echo "  Checking kubectl connectivity..."
kubectl cluster-info &>/dev/null || err "kubectl cannot reach the cluster"
ok "kubectl connected"

echo "  Checking node status..."
TOTAL=$(kubectl get nodes --no-headers 2>/dev/null | wc -l)
READY=$(kubectl get nodes --no-headers 2>/dev/null | awk '$2=="Ready"' | wc -l)
[ "$TOTAL" -eq "$READY" ] || err "$((TOTAL - READY)) of $TOTAL node(s) not Ready"
ok "$READY/$TOTAL node(s) Ready"

echo ""
ok "Cluster validation complete"
