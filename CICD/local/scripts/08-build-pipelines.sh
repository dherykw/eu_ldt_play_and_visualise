#!/bin/bash

# SPDX-License-Identifier: EUPL-1.2
# Copyright (c) 2025, European Commission
#
# Authors:
# - Pablo García

set -e

# ==============================================================================
# Script: 08-build-pipelines.sh
# Description: Build Kubeflow Pipelines Frontend & Backend (matches pipeline jobs)
# ==============================================================================

echo "=========================================="
echo "BUILD KUBEFLOW PIPELINES"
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
PIPELINES_VERSION="2.3.0"

echo "Configuration:"
echo "  Project root: $PROJECT_ROOT"
echo "  Build ID: $BUILD_ID"
echo "  Repository: $REPOSITORY"
echo "  Pipelines version: $PIPELINES_VERSION"
echo ""

# Create temporary build directory
BUILD_DIR="/tmp/kubeflow-pipelines-$$"
mkdir -p "$BUILD_DIR"
cd "$BUILD_DIR"

# Clone Kubeflow Pipelines repository
echo "Cloning Kubeflow Pipelines repository ($PIPELINES_VERSION)..."
git clone --branch "$PIPELINES_VERSION" --depth 1 https://github.com/kubeflow/pipelines.git
cd pipelines

# Apply patch
if [ -f "$PROJECT_ROOT/patch/kubeflow/components/pipelines/kubeflow-pipelines.patch" ]; then
    echo "Applying patch to Pipelines..."
    git apply --ignore-whitespace --reject "$PROJECT_ROOT/patch/kubeflow/components/pipelines/kubeflow-pipelines.patch" || {
        if find . -type f -name "*.rej" | grep -q .; then
            echo "ERROR: Patch application failed with reject files"
            find . -type f -name "*.rej" -ls
            exit 1
        fi
    }
else
    echo "Warning: Pipelines patch not found, skipping"
fi

# Build Pipelines Frontend
echo ""
echo "--- Building Pipelines Frontend ---"
cat > frontend/Dockerfile << 'DOCKERFILE_EOF'
FROM node:18.18.2 AS build

ARG COMMIT_HASH
ENV COMMIT_HASH=${COMMIT_HASH}
ARG TAG_NAME
ENV TAG_NAME=${TAG_NAME}
ARG DATE

WORKDIR /app

COPY . .

RUN npm install && \
    npm run postinstall

RUN npm run build

RUN mkdir -p ./server/dist && \
    echo ${COMMIT_HASH} > ./server/dist/COMMIT_HASH && \
    echo ${DATE} > ./server/dist/BUILD_DATE && \
    echo ${TAG_NAME} > ./server/dist/TAG_NAME

FROM node:18.18.2-alpine3.17

COPY --from=build /app/server /server
COPY --from=build /app/build /client

WORKDIR /server

EXPOSE 3000
RUN npm ci
RUN npm run build
ENV API_SERVER_ADDRESS http://localhost:8888

CMD ["node", "dist/server.js", "../client/", "3000"]
DOCKERFILE_EOF

echo "Building Kubeflow Pipelines Frontend..."
docker build -t "${REPOSITORY}:kubeflow-pipelines-frontend-${BUILD_ID}" \
    -t "${REPOSITORY}:kubeflow-pipelines-frontend-latest" \
    -f frontend/Dockerfile frontend

kind load docker-image "${REPOSITORY}:kubeflow-pipelines-frontend-${BUILD_ID}" --name "$CLUSTER_NAME"
kind load docker-image "${REPOSITORY}:kubeflow-pipelines-frontend-latest" --name "$CLUSTER_NAME"

# Tag the frontend image as gcr.io/ml-pipeline/frontend:2.3.0 for viewer-crd-controller compatibility
echo "Tagging frontend image for viewer-crd-controller..."
docker exec "$CLUSTER_NAME-control-plane" ctr -n k8s.io images tag \
    "${REPOSITORY}:kubeflow-pipelines-frontend-${BUILD_ID}" \
    "gcr.io/ml-pipeline/frontend:2.3.0"

echo "✓ Pipelines Frontend built and tagged"

# Build Pipelines Backend (API Server)
echo ""
echo "--- Building Pipelines Backend (API Server) ---"
cat > backend/Dockerfile.apiserver << 'DOCKERFILE_EOF'
# Copyright 2021-2024 The Kubeflow Authors
# Licensed under the Apache License, Version 2.0

# 1. Build api server application
FROM golang:1.21.7-bookworm as builder
RUN apt-get update && apt-get install -y cmake clang musl-dev openssl
WORKDIR /go/src/github.com/kubeflow/pipelines
COPY . .

RUN GO111MODULE=on go build -o /bin/apiserver backend/src/apiserver/*.go

RUN chmod +x ./hack/install-go-licenses.sh && ./hack/install-go-licenses.sh
RUN go-licenses check ./backend/src/apiserver

# 2. Compile preloaded pipeline samples
FROM python:3.9 as compiler
RUN apt-get update -y && apt-get install --no-install-recommends -y -q default-jdk python3-setuptools python3-dev jq
RUN wget https://bootstrap.pypa.io/get-pip.py && python3 get-pip.py
COPY backend/requirements.txt .
RUN python3 -m pip install -r requirements.txt --no-cache-dir

# Downloading Argo CLI so that the samples are validated
ENV ARGO_VERSION v3.4.17
RUN curl -sLO https://github.com/argoproj/argo-workflows/releases/download/${ARGO_VERSION}/argo-linux-amd64.gz && \
    gunzip argo-linux-amd64.gz && \
    chmod +x argo-linux-amd64 && \
    mv ./argo-linux-amd64 /usr/local/bin/argo

WORKDIR /
COPY ./samples /samples
COPY backend/src/apiserver/config/sample_config.json /samples/

# Compiling the preloaded samples
RUN set -e; \
    < /samples/sample_config.json jq .[].file --raw-output | while read pipeline_yaml; do \
    pipeline_py="${pipeline_yaml%.yaml}"; \
    python3 "$pipeline_py"; \
    done

# 3. Start api web server
FROM debian:bookworm-slim

ARG COMMIT_SHA=unknown
ENV COMMIT_SHA=${COMMIT_SHA}

WORKDIR /bin

COPY backend/src/apiserver/config/ /config
COPY --from=builder /bin/apiserver /bin/apiserver
COPY --from=compiler /samples/ /samples/
RUN chmod +x /bin/apiserver

RUN apt-get update && \
    apt-get install -y ca-certificates wget && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/*

ENV NAMESPACE ""

CMD ["/bin/apiserver", "--config=/config", "--sampleconfig=/config/sample_config.json"]
DOCKERFILE_EOF

echo "Building Kubeflow Pipelines Backend (API Server)..."
docker build -t "${REPOSITORY}:kubeflow-pipelines-backend-${BUILD_ID}" \
    -t "${REPOSITORY}:kubeflow-pipelines-backend-latest" \
    -f backend/Dockerfile.apiserver .

kind load docker-image "${REPOSITORY}:kubeflow-pipelines-backend-${BUILD_ID}" --name "$CLUSTER_NAME"
kind load docker-image "${REPOSITORY}:kubeflow-pipelines-backend-latest" --name "$CLUSTER_NAME"
echo "✓ Pipelines API Server built"

# Cleanup
cd "$PROJECT_ROOT"
rm -rf "$BUILD_DIR"

echo ""
echo "=========================================="
echo "✓ Kubeflow Pipelines built successfully"
echo "=========================================="
echo ""
