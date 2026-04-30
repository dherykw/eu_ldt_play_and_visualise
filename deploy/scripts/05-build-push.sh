#!/bin/bash
# ==============================================================================
# Step 5 - Build Docker images and push to ACR
# ==============================================================================
set -e
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/common.sh"
load_env

if [ -f "$DEPLOY_DIR/.terraform-outputs" ]; then
    set -a; source "$DEPLOY_DIR/.terraform-outputs"; set +a
fi

print_header "BUILDING AND PUSHING DOCKER IMAGES"

if [ -z "${TF_ACR_LOGIN_SERVER:-}" ]; then
    print_error "Terraform outputs not found. Run step 2 (Create Infrastructure) first."
    exit 1
fi

BUILD_TAG=$(date +%Y%m%d%H%M%S)
BE_IMAGE="${TF_ACR_LOGIN_SERVER}/playvisualise:be-${BUILD_TAG}"
FE_IMAGE="${TF_ACR_LOGIN_SERVER}/playvisualise:fe-${BUILD_TAG}"

print_step "Logging in to ACR: $TF_ACR_LOGIN_SERVER"
if ! echo "$TF_ACR_ADMIN_PASSWORD" | docker login "$TF_ACR_LOGIN_SERVER" \
    --username "$TF_ACR_ADMIN_USERNAME" \
    --password-stdin 2>&1; then
    print_error "Docker login to ACR failed."
    exit 1
fi
print_success "Logged in to ACR"

print_step "Building backend image"
if ! docker build -f "$PROJECT_ROOT/Dockerfile.backend" -t "$BE_IMAGE" "$PROJECT_ROOT" 2>&1; then
    print_error "Backend build failed. Check Dockerfile.backend and try again."
    exit 1
fi
print_success "Backend built: be-${BUILD_TAG}"

print_step "Pushing backend image"
if ! docker push "$BE_IMAGE" 2>&1; then
    print_error "Backend push failed."
    exit 1
fi
print_success "Backend pushed"

print_step "Building frontend image"
if ! docker build -f "$PROJECT_ROOT/Dockerfile.frontend" -t "$FE_IMAGE" "$PROJECT_ROOT" 2>&1; then
    print_error "Frontend build failed. Check Dockerfile.frontend and try again."
    exit 1
fi
print_success "Frontend built: fe-${BUILD_TAG}"

print_step "Pushing frontend image"
if ! docker push "$FE_IMAGE" 2>&1; then
    print_error "Frontend push failed."
    exit 1
fi
print_success "Frontend pushed"

# Persist image tags for deploy step
cat >> "$DEPLOY_DIR/.terraform-outputs" <<EOF
CONTAINER_IMAGE_TOOL_BE_TAG=be-${BUILD_TAG}
CONTAINER_IMAGE_TOOL_FE_TAG=fe-${BUILD_TAG}
EOF

print_success "Images pushed successfully"
print_info "Backend:  $BE_IMAGE"
print_info "Frontend: $FE_IMAGE"
