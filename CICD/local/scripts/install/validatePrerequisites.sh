#!/bin/bash
# SPDX-License-Identifier: EUPL-1.2
set -euo pipefail
GREEN='\033[0;32m'; RED='\033[0;31m'; NC='\033[0m'
ok()  { echo -e "${GREEN}  ✓ $1${NC}"; }
err() { echo -e "${RED}  ✗ $1${NC}"; exit 1; }
echo "  Validating prerequisites..."
for cmd in minikube kubectl docker helm git; do
  command -v "$cmd" &>/dev/null && ok "$cmd found" || err "$cmd is not installed or not in PATH"
done
