#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García

set -e

# ==============================================================================
# Script: 07-build-kserve-models-webapp.sh
# Description: Build KServe Models Web App (matches buildKServeModelsWebApp job in pipeline)
# ==============================================================================

echo "=========================================="
echo "BUILD KSERVE MODELS WEB APP"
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
KSERVE_VERSION="v0.13.0-rc.0"
TAG="kserve-models-webapp-${BUILD_ID}"
TAG_LATEST="kserve-models-webapp-latest"

echo "Configuration:"
echo "  Project root: $PROJECT_ROOT"
echo "  Build ID: $BUILD_ID"
echo "  Repository: $REPOSITORY"
echo "  KServe version: $KSERVE_VERSION"
echo "  Tags: $TAG, $TAG_LATEST"
echo ""

# Create temporary build directory
BUILD_DIR="/tmp/kserve-models-$$"
mkdir -p "$BUILD_DIR"
cd "$BUILD_DIR"

# Clone KServe Models Web App repository
echo "Cloning KServe Models Web App repository ($KSERVE_VERSION)..."
git clone --branch "$KSERVE_VERSION" --depth 1 https://github.com/kserve/models-web-app.git
cd models-web-app

# Copy i18n translation files
echo "Copying i18n translation files for Models Web App..."
if [ -d "$PROJECT_ROOT/patch/kubeflow/components/models-web-app/frontend" ]; then
    cp -rv "$PROJECT_ROOT/patch/kubeflow/components/models-web-app/frontend"/* frontend/ || true
fi

# Apply patch
if [ -f "$PROJECT_ROOT/patch/kubeflow/components/models-web-app/kubeflow-models-web-app.patch" ]; then
    echo "Applying patch to Models Web App..."
    git apply --ignore-whitespace --reject "$PROJECT_ROOT/patch/kubeflow/components/models-web-app/kubeflow-models-web-app.patch" || {
        if find . -type f -name "*.rej" | grep -q .; then
            echo "ERROR: Patch application failed with reject files"
            find . -type f -name "*.rej" -ls
            exit 1
        fi
    }
fi

# Replace Dockerfile with custom version
echo "Creating custom Dockerfile..."
cat > Dockerfile << 'DOCKERFILE_EOF'
FROM ubuntu AS fetch-kubeflow-kubeflow

RUN apt-get update && apt-get install git -y

WORKDIR /kf
COPY ./frontend/COMMIT ./
RUN git clone https://github.com/kubeflow/kubeflow.git && \
    COMMIT=$(cat ./COMMIT) && \
    cd kubeflow && \
    git checkout $COMMIT

FROM python:3.12-slim AS backend-kubeflow-wheel

WORKDIR /src

ARG BACKEND_LIB=/kf/kubeflow/components/crud-web-apps/common/backend
COPY --from=fetch-kubeflow-kubeflow $BACKEND_LIB .
RUN pip install --no-cache-dir setuptools wheel
RUN python setup.py sdist bdist_wheel

FROM node:16-buster-slim AS frontend-kubeflow-lib

WORKDIR /src

ARG LIB=/kf/kubeflow/components/crud-web-apps/common/frontend/kubeflow-common-lib
COPY --from=fetch-kubeflow-kubeflow $LIB/package*.json ./
RUN npm install

COPY --from=fetch-kubeflow-kubeflow $LIB/ ./
RUN npm run build

FROM node:16-buster-slim AS frontend

WORKDIR /src
COPY ./frontend/package*.json ./
RUN npm install
COPY --from=frontend-kubeflow-lib /src/dist/kubeflow/ ./node_modules/kubeflow/

COPY ./frontend/ .

RUN npm run copyLibAssets
RUN npx ng build --configuration production --deploy-url static/ --output-path=./dist --localize

FROM python:3.12-slim

WORKDIR /package
COPY --from=backend-kubeflow-wheel /src/dist .
RUN pip3 install *.whl

COPY ./backend/kubeflow_patches/__init__.py /usr/local/lib/python3.12/site-packages/kubeflow/kubeflow/crud_backend/__init__.py
COPY ./backend/kubeflow_patches/helpers.py /usr/local/lib/python3.12/site-packages/kubeflow/kubeflow/crud_backend/helpers.py
COPY ./backend/kubeflow_patches/serving.py /usr/local/lib/python3.12/site-packages/kubeflow/kubeflow/crud_backend/serving.py

WORKDIR /src
COPY ./backend/requirements.txt .
RUN pip3 install -r requirements.txt

COPY ./backend/apps/ ./apps
COPY ./backend/audit/ ./audit
COPY ./backend/entrypoint.py .
COPY ./backend/Makefile .

COPY --from=frontend /src/dist/en-US/ /src/apps/v1beta1/static/en-US/
COPY --from=frontend /src/dist/en/ /src/apps/v1beta1/static/en/
COPY --from=frontend /src/dist/es/ /src/apps/v1beta1/static/es/
COPY --from=frontend /src/dist/de/ /src/apps/v1beta1/static/de/
COPY --from=frontend /src/dist/fr/ /src/apps/v1beta1/static/fr/

ENV APP_PREFIX=/models
ENV APP_VERSION=v1beta1
ENTRYPOINT ["gunicorn", "-w", "3", "--bind", "0.0.0.0:5000", "--access-logfile", "-",  "entrypoint:app"]
DOCKERFILE_EOF

# Build and tag image
echo "Building KServe Models Web App..."
docker build -t "${REPOSITORY}:${TAG}" -t "${REPOSITORY}:${TAG_LATEST}" .

# Load images into Kind cluster
echo "Loading images into Kind cluster..."
kind load docker-image "${REPOSITORY}:${TAG}" --name "$CLUSTER_NAME"
kind load docker-image "${REPOSITORY}:${TAG_LATEST}" --name "$CLUSTER_NAME"

# Cleanup
cd "$PROJECT_ROOT"
rm -rf "$BUILD_DIR"

echo ""
echo "✓ KServe Models Web App built and loaded successfully"
echo "  Image tags:"
echo "    - ${REPOSITORY}:${TAG}"
echo "    - ${REPOSITORY}:${TAG_LATEST}"
echo ""
