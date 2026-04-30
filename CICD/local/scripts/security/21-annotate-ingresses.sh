#!/bin/bash
# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García
# ==============================================================================
# SECURITY: Apply Security Headers to Ingresses
# ==============================================================================
# This script applies security headers to all ingresses in the cluster.
# It enables nginx snippets and applies CSP, Permissions-Policy headers.

set -e

echo "=========================================="
echo "21 - SECURITY: APPLY INGRESS SECURITY"
echo "=========================================="

echo "This script applies security headers to all ingresses."
echo ""

# Check if cluster is running
if ! kubectl cluster-info &>/dev/null; then
    echo "ERROR: Cluster is not running. Please start the cluster first."
    exit 1
fi

# Step 1: Check nginx controller
echo "Step 1: Checking nginx controller..."
if kubectl get deployment ingress-nginx-controller -n ingress-nginx &>/dev/null; then
    echo "  ✓ Nginx controller found"

    # Check if deep-inspect is disabled (allows snippets)
    DEEP_INSPECT=$(kubectl get deployment ingress-nginx-controller -n ingress-nginx -o jsonpath='{.spec.template.spec.containers[0].args}' | grep -o "deep-inspect=false" || echo "")

    if [ -n "$DEEP_INSPECT" ]; then
        echo "  ✓ Snippets are allowed (deep-inspect disabled)"
    else
        echo "  ⚠ Snippets may be restricted by deep-inspect"
        echo "  Note: Continuing anyway, some nginx versions allow snippets by default"
    fi
else
    echo "  ⚠ Nginx controller not found"
fi

echo ""

# Step 2: Apply global security headers via ConfigMap
echo "Step 2: Applying global security headers..."
kubectl patch configmap ingress-nginx-controller -n ingress-nginx --type=merge -p '
data:
  hsts: "true"
  hsts-max-age: "31536000"
  hsts-include-subdomains: "true"
  hsts-preload: "true"
  x-content-type-options: "nosniff"
  x-frame-options: "DENY"
  x-xss-protection: "1; mode=block"
  server-tokens: "false"
' 2>/dev/null && echo "  ✓ Global headers applied" || echo "  ✗ Failed to apply global headers"

echo ""

# Step 3: Apply per-ingress security headers
echo "Step 3: Applying per-ingress security headers..."

# Get all ingresses
INGRESS_COUNT=$(kubectl get ingress --all-namespaces --no-headers 2>/dev/null | wc -l)

if [ "$INGRESS_COUNT" -eq 0 ]; then
    echo "  WARNING: No ingresses found"
    exit 0
fi

echo "  Found $INGRESS_COUNT ingresses"
echo ""

UPDATED=0
SKIPPED=0
FAILED=0

# CSP header value - relaxed for Kubeflow compatibility
CSP_VALUE="default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: https:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' https://ain-kubeflow-int.ldttoolbox.app; frame-ancestors 'self'; base-uri 'self'; form-action 'self' https:"

# Permissions-Policy header value
PERMISSIONS_POLICY="geolocation=(), microphone=(), camera=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()"

while read -r namespace name; do
    [ -z "$namespace" ] && continue

    echo -n "  $namespace/$name: "

    # Check if already has the annotation
    EXISTING=$(kubectl get ingress "$name" -n "$namespace" -o jsonpath='{.metadata.annotations.nginx\.ingress\.kubernetes\.io/configuration-snippet}' 2>/dev/null || echo "")

    # Skip if already configured
    if echo "$EXISTING" | grep -q "Content-Security-Policy"; then
        echo "⊙ Already configured"
        SKIPPED=$((SKIPPED + 1))
        continue
    fi

    # Preserve existing snippet if present
    NEW_SNIPPET="more_set_headers \"Content-Security-Policy: $CSP_VALUE\"; more_set_headers \"Permissions-Policy: $PERMISSIONS_POLICY\"; more_set_headers \"Cache-Control: no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0\";"

    if [ -n "$EXISTING" ]; then
        NEW_SNIPPET="$EXISTING
$NEW_SNIPPET"
    fi

    # Apply configuration-snippet annotation
    if kubectl annotate ingress "$name" -n "$namespace" \
        "nginx.ingress.kubernetes.io/configuration-snippet=$NEW_SNIPPET" \
        --overwrite &>/dev/null; then
        echo "✓ Applied"
        UPDATED=$((UPDATED + 1))
    else
        echo "✗ Failed"
        FAILED=$((FAILED + 1))
    fi

done < <(kubectl get ingress --all-namespaces -o custom-columns=NAMESPACE:.metadata.namespace,NAME:.metadata.name --no-headers)

echo ""
echo "=========================================="
echo "Summary:"
echo "  - Total ingresses: $INGRESS_COUNT"
echo "  - Successfully updated: $UPDATED"
echo "  - Already configured: $SKIPPED"
echo "  - Failed: $FAILED"
echo "=========================================="
echo ""
echo "✓ Security headers applied!"
echo ""
