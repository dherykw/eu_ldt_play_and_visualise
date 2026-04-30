#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García

set -e

# ==============================================================================
# Script: 06-build-crud-webapps.sh
# Description: Build CRUD Web App Images - Jupyter, Volumes, Tensorboards (matches buildCrudWebApps job in pipeline)
# ==============================================================================

echo "=========================================="
echo "BUILD CRUD WEB APPS"
echo "=========================================="

# Source environment variables
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

if [ -f "$PROJECT_ROOT/.env-deploy-local" ]; then
    set -a
    source "$PROJECT_ROOT/.env-deploy-local"
    set +a
fi

# Configuration
CLUSTER_NAME="${KIND_CLUSTER_NAME:-kind}"
BUILD_ID="${BUILD_ID:-local-$(date +%Y%m%d%H%M%S)}"
REPOSITORY="${DOCKER_REPOSITORY:-eu-ldt-ain-int}"
KUBEFLOW_VERSION="v1.9-branch"

echo "Configuration:"
echo "  Project root: $PROJECT_ROOT"
echo "  Build ID: $BUILD_ID"
echo "  Repository: $REPOSITORY"
echo "  Kubeflow version: $KUBEFLOW_VERSION"
echo ""

# Create temporary build directory
BUILD_DIR="/tmp/kubeflow-crud-$$"
mkdir -p "$BUILD_DIR"
cd "$BUILD_DIR"

# Clone full Kubeflow repository
echo "Cloning Kubeflow repository ($KUBEFLOW_VERSION)..."
git clone --branch "$KUBEFLOW_VERSION" --depth 1 https://github.com/kubeflow/kubeflow.git
cd kubeflow

# Copy i18n translation files
echo "Copying i18n translation files..."
[ -d "$PROJECT_ROOT/patch/kubeflow/components/jupyter/frontend/i18n" ] && \
    cp -rv "$PROJECT_ROOT/patch/kubeflow/components/jupyter/frontend/i18n"/* \
    components/crud-web-apps/jupyter/frontend/i18n/ 2>/dev/null || true

[ -d "$PROJECT_ROOT/patch/kubeflow/components/volumes/frontend/i18n" ] && \
    cp -rv "$PROJECT_ROOT/patch/kubeflow/components/volumes/frontend/i18n"/* \
    components/crud-web-apps/volumes/frontend/i18n/ 2>/dev/null || true

[ -d "$PROJECT_ROOT/patch/kubeflow/components/tensorboards/frontend/i18n" ] && \
    cp -rv "$PROJECT_ROOT/patch/kubeflow/components/tensorboards/frontend/i18n"/* \
    components/crud-web-apps/tensorboards/frontend/i18n/ 2>/dev/null || true

# Apply patches
echo "Applying Jupyter patch..."
PATCH_FILE="$PROJECT_ROOT/patch/kubeflow/components/jupyter/kubeflow-jupyter.patch"
if [ -f "$PATCH_FILE" ]; then
    git apply --ignore-whitespace --reject "$PATCH_FILE" || true
else
    echo "Warning: Jupyter patch not found"
fi

echo "Applying Volumes patch..."
PATCH_FILE="$PROJECT_ROOT/patch/kubeflow/components/volumes/kubeflow-volumes.patch"
if [ -f "$PATCH_FILE" ]; then
    git apply --ignore-whitespace --reject "$PATCH_FILE" || true
else
    echo "Warning: Volumes patch not found"
fi

echo "Applying Tensorboards patch..."
PATCH_FILE="$PROJECT_ROOT/patch/kubeflow/components/tensorboards/kubeflow-tensorboards.patch"
if [ -f "$PATCH_FILE" ]; then
    git apply --ignore-whitespace --reject "$PATCH_FILE" || true
else
    echo "Warning: Tensorboards patch not found"
fi

# Build Jupyter Web App
echo ""
echo "--- Building Jupyter Web App ---"
cat > components/crud-web-apps/jupyter/Dockerfile << 'DOCKERFILE_EOF'
FROM python:3.10-slim AS backend-kubeflow-wheel
WORKDIR /src
COPY ./common/backend/setup.py ./
COPY ./common/backend/kubeflow ./kubeflow
RUN python3 setup.py bdist_wheel

FROM node:12-buster-slim as frontend-kubeflow-lib
WORKDIR /src
ENV NG_CLI_ANALYTICS "ci"
COPY ./common/frontend/kubeflow-common-lib/package.json ./
COPY ./common/frontend/kubeflow-common-lib/package-lock.json ./
RUN npm ci
COPY ./common/frontend/kubeflow-common-lib/projects ./projects
COPY ./common/frontend/kubeflow-common-lib/angular.json .
COPY ./common/frontend/kubeflow-common-lib/tsconfig.json .
RUN npm run build

FROM node:12-buster-slim as frontend
WORKDIR /src
COPY ./jupyter/frontend/package.json ./
COPY ./jupyter/frontend/package-lock.json ./
COPY ./jupyter/frontend/tsconfig.json ./
COPY ./jupyter/frontend/tsconfig.app.json ./
COPY ./jupyter/frontend/tsconfig.spec.json ./
COPY ./jupyter/frontend/angular.json ./
COPY ./jupyter/frontend/i18n ./i18n
COPY ./jupyter/frontend/src ./src
ENV NG_CLI_ANALYTICS "ci"
ENV CYPRESS_INSTALL_BINARY "0"
RUN npm ci
COPY --from=frontend-kubeflow-lib /src/dist/kubeflow/ ./node_modules/kubeflow/
RUN npm run build -- --output-path=./dist --configuration=production --localize

FROM python:3.10-slim
WORKDIR /package
COPY --from=backend-kubeflow-wheel /src .
RUN pip3 install .
WORKDIR /src
COPY ./jupyter/backend/requirements.txt .
RUN pip3 install -r requirements.txt
COPY ./jupyter/backend/apps/ ./apps
COPY ./jupyter/backend/entrypoint.py .
COPY --from=frontend /src/dist/en-US/ /src/apps/default/static/en-US/
COPY --from=frontend /src/dist/en/ /src/apps/default/static/en/
COPY --from=frontend /src/dist/es/ /src/apps/default/static/es/
COPY --from=frontend /src/dist/fr/ /src/apps/default/static/fr/
COPY --from=frontend /src/dist/de/ /src/apps/default/static/de/
ENTRYPOINT ["/bin/bash","-c","gunicorn -w 3 --bind 0.0.0.0:5000 --access-logfile - entrypoint:app"]
DOCKERFILE_EOF

docker build -t "${REPOSITORY}:jupyter-webapp-${BUILD_ID}" -t "${REPOSITORY}:jupyter-webapp-latest" \
    -f components/crud-web-apps/jupyter/Dockerfile components/crud-web-apps
kind load docker-image "${REPOSITORY}:jupyter-webapp-${BUILD_ID}" --name "$CLUSTER_NAME"
kind load docker-image "${REPOSITORY}:jupyter-webapp-latest" --name "$CLUSTER_NAME"
echo "✓ Jupyter Web App built"

# Build Volumes Web App
echo ""
echo "--- Building Volumes Web App ---"
cat > components/crud-web-apps/volumes/Dockerfile << 'DOCKERFILE_EOF'
FROM python:3.10-slim AS backend-kubeflow-wheel
WORKDIR /src
COPY ./common/backend/ .
RUN python3 setup.py bdist_wheel

FROM node:12-buster-slim as frontend-kubeflow-lib
WORKDIR /src
ENV NG_CLI_ANALYTICS "ci"
COPY ./common/frontend/kubeflow-common-lib/package.json ./
COPY ./common/frontend/kubeflow-common-lib/package-lock.json ./
RUN npm ci
COPY ./common/frontend/kubeflow-common-lib/projects ./projects
COPY ./common/frontend/kubeflow-common-lib/angular.json .
COPY ./common/frontend/kubeflow-common-lib/tsconfig.json .
RUN npm run build

FROM node:12-buster-slim as frontend
WORKDIR /src
COPY ./volumes/frontend/package.json ./
COPY ./volumes/frontend/package-lock.json ./
COPY ./volumes/frontend/tsconfig.json ./
COPY ./volumes/frontend/tsconfig.app.json ./
COPY ./volumes/frontend/tsconfig.spec.json ./
COPY ./volumes/frontend/angular.json ./
COPY ./volumes/frontend/i18n ./i18n
COPY ./volumes/frontend/src ./src
ENV NG_CLI_ANALYTICS "ci"
ENV CYPRESS_INSTALL_BINARY "0"
RUN npm ci
COPY --from=frontend-kubeflow-lib /src/dist/kubeflow/ ./node_modules/kubeflow/
RUN npm run build -- --output-path=./dist --configuration=production --localize

FROM python:3.10-slim
WORKDIR /package
COPY --from=backend-kubeflow-wheel /src .
RUN pip3 install .
WORKDIR /src
COPY ./volumes/backend/requirements.txt .
RUN pip3 install -r requirements.txt
COPY ./volumes/backend/apps/ ./apps
COPY ./volumes/backend/entrypoint.py .
COPY --from=frontend /src/dist/en-US/ /src/apps/default/static/en-US/
COPY --from=frontend /src/dist/en/ /src/apps/default/static/en/
COPY --from=frontend /src/dist/es/ /src/apps/default/static/es/
COPY --from=frontend /src/dist/fr/ /src/apps/default/static/fr/
COPY --from=frontend /src/dist/de/ /src/apps/default/static/de/
ENTRYPOINT ["/bin/bash","-c","gunicorn -w 3 --bind 0.0.0.0:5000 --access-logfile - entrypoint:app"]
DOCKERFILE_EOF

docker build -t "${REPOSITORY}:volumes-webapp-${BUILD_ID}" -t "${REPOSITORY}:volumes-webapp-latest" \
    -f components/crud-web-apps/volumes/Dockerfile components/crud-web-apps
kind load docker-image "${REPOSITORY}:volumes-webapp-${BUILD_ID}" --name "$CLUSTER_NAME"
kind load docker-image "${REPOSITORY}:volumes-webapp-latest" --name "$CLUSTER_NAME"
echo "✓ Volumes Web App built"

# Build Tensorboards Web App
echo ""
echo "--- Building Tensorboards Web App ---"
cat > components/crud-web-apps/tensorboards/Dockerfile << 'DOCKERFILE_EOF'
FROM python:3.10-slim AS backend-kubeflow-wheel
WORKDIR /src
COPY ./common/backend/setup.py ./
COPY ./common/backend/kubeflow ./kubeflow
RUN python3 setup.py bdist_wheel

FROM node:12-buster-slim as frontend-kubeflow-lib
WORKDIR /src
ENV NG_CLI_ANALYTICS "ci"
COPY ./common/frontend/kubeflow-common-lib/package.json ./
COPY ./common/frontend/kubeflow-common-lib/package-lock.json ./
RUN npm ci
COPY ./common/frontend/kubeflow-common-lib/projects ./projects
COPY ./common/frontend/kubeflow-common-lib/angular.json .
COPY ./common/frontend/kubeflow-common-lib/tsconfig.json .
RUN npm run build

FROM node:12-buster-slim as frontend
WORKDIR /src
COPY ./tensorboards/frontend/package.json ./
COPY ./tensorboards/frontend/package-lock.json ./
COPY ./tensorboards/frontend/tsconfig.json ./
COPY ./tensorboards/frontend/tsconfig.app.json ./
COPY ./tensorboards/frontend/tsconfig.spec.json ./
COPY ./tensorboards/frontend/angular.json ./
COPY ./tensorboards/frontend/i18n ./i18n
COPY ./tensorboards/frontend/src ./src
ENV NG_CLI_ANALYTICS "ci"
ENV CYPRESS_INSTALL_BINARY "0"
RUN npm ci
COPY --from=frontend-kubeflow-lib /src/dist/kubeflow/ ./node_modules/kubeflow/
RUN npm run build -- --output-path=./dist --configuration=production --localize

FROM python:3.10-slim
WORKDIR /package
COPY --from=backend-kubeflow-wheel /src .
RUN pip3 install .
WORKDIR /src
COPY ./tensorboards/backend/requirements.txt .
RUN pip3 install -r requirements.txt
COPY ./tensorboards/backend/app/ ./app
COPY ./tensorboards/backend/entrypoint.py .
COPY ./tensorboards/backend/Makefile .
COPY --from=frontend /src/dist/en-US/ /src/app/static/en-US/
COPY --from=frontend /src/dist/en/ /src/app/static/en/
COPY --from=frontend /src/dist/es/ /src/app/static/es/
COPY --from=frontend /src/dist/fr/ /src/app/static/fr/
COPY --from=frontend /src/dist/de/ /src/app/static/de/
ENTRYPOINT ["/bin/bash","-c","gunicorn -w 3 --bind 0.0.0.0:5000 --access-logfile - entrypoint:app"]
DOCKERFILE_EOF

docker build -t "${REPOSITORY}:tensorboards-webapp-${BUILD_ID}" -t "${REPOSITORY}:tensorboards-webapp-latest" \
    -f components/crud-web-apps/tensorboards/Dockerfile components/crud-web-apps
kind load docker-image "${REPOSITORY}:tensorboards-webapp-${BUILD_ID}" --name "$CLUSTER_NAME"
kind load docker-image "${REPOSITORY}:tensorboards-webapp-latest" --name "$CLUSTER_NAME"
echo "✓ Tensorboards Web App built"

# Cleanup
cd "$PROJECT_ROOT"
rm -rf "$BUILD_DIR"

echo ""
echo "=========================================="
echo "✓ All CRUD Web Apps built successfully"
echo "=========================================="
echo ""
