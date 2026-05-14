#!/bin/bash
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../../.env"

GREEN='\033[0;32m'; RED='\033[0;31m'; BLUE='\033[0;34m'; NC='\033[0m'
ok()  { echo -e "${GREEN}  ✓ $1${NC}"; }
err() { echo -e "${RED}  ✗ $1${NC}"; exit 1; }

echo ""
echo -e "${BLUE}=============================================="
echo -e "  CONFIGURE CLUSTER CONTEXT"
echo -e "==============================================${NC}"
echo ""

echo "  Available contexts:"
kubectl config get-contexts --output=name 2>/dev/null | sed "s/^/    /" || true
echo ""

if [ -n "${KUBE_CONTEXT:-}" ]; then
    kubectl config use-context "$KUBE_CONTEXT" || err "Context '$KUBE_CONTEXT' not found"
    ok "Context set to: $KUBE_CONTEXT"
else
    CURRENT=$(kubectl config current-context 2>/dev/null) \
        || err "No active kubectl context — set KUBE_CONTEXT in .env or run kubectl config use-context first"
    ok "Using current context: $CURRENT"
fi
