<!--
SPDX-License-Identifier: EUPL-1.2
Copyright (c) 2025, European Commission

Authors:
- Pablo García
-->

# Image Mappings: Azure Pipeline → Local Kind

This document maps the container images built in the Azure Pipeline to their local Kind equivalents.

## Summary

The Azure Pipeline builds images and pushes them to Azure Container Registry (ACR): `euldtshared.azurecr.io`.

For local Kind deployment, we:
1. Build the same images with local tags
2. Load them directly into the Kind cluster
3. Patch deployment files to reference local images

## Image Mapping Table

| Component | Azure Pipeline Image | Local Kind Image | Deployment File | Build Script |
|-----------|---------------------|------------------|-----------------|--------------|
| **tool8-api backend** | `euldtshared.azurecr.io/eu-ldt-ain-int:be-{BUILD_ID}` | `eu-ldt-ain-int:be-latest` | `infrastructure/api/deployment.yml` | `03-build-backend.sh` |
| **KServe Proxy** | `euldtshared.azurecr.io/eu-ldt-ain-int:kserve-proxy-{BUILD_ID}` | `eu-ldt-ain-int:kserve-proxy-latest` | `infrastructure/kserve-proxy/kustomize/base/deployment.yaml` | `04-build-kserve-proxy.sh` |
| **Central Dashboard** | `euldtshared.azurecr.io/eu-ldt-ain-int:centraldashboard-{BUILD_ID}` | `eu-ldt-ain-int:centraldashboard-latest` | `infrastructure/model-manager/manifests/apps/centraldashboard/upstream/base/deployment.yaml` | `05-build-central-dashboard.sh` |
| **Jupyter Web App** | `euldtshared.azurecr.io/eu-ldt-ain-int:jupyter-webapp-{BUILD_ID}` | `eu-ldt-ain-int:jupyter-webapp-latest` | `infrastructure/model-manager/manifests/apps/jupyter/jupyter-web-app/upstream/base/deployment.yaml` | `06-build-crud-webapps.sh` |
| **Volumes Web App** | `euldtshared.azurecr.io/eu-ldt-ain-int:volumes-webapp-{BUILD_ID}` | `eu-ldt-ain-int:volumes-webapp-latest` | Not yet in manifests | `06-build-crud-webapps.sh` |
| **Tensorboards Web App** | `euldtshared.azurecr.io/eu-ldt-ain-int:tensorboards-webapp-{BUILD_ID}` | `eu-ldt-ain-int:tensorboards-webapp-latest` | Not yet in manifests | `06-build-crud-webapps.sh` |
| **KServe Models Web App** | `euldtshared.azurecr.io/eu-ldt-ain-int:kserve-models-webapp-{BUILD_ID}` | `eu-ldt-ain-int:kserve-models-webapp-latest` | Not yet in manifests | `07-build-kserve-models-webapp.sh` |
| **Pipelines Frontend** | `euldtshared.azurecr.io/eu-ldt-ain-int:kubeflow-pipelines-frontend-{BUILD_ID}` | `eu-ldt-ain-int:kubeflow-pipelines-frontend-latest` | Not yet in manifests | `08-build-pipelines.sh` |
| **Pipelines API Server** | `euldtshared.azurecr.io/eu-ldt-ain-int:kubeflow-pipelines-apiserver-{BUILD_ID}` | `eu-ldt-ain-int:kubeflow-pipelines-apiserver-latest` | Not yet in manifests | `08-build-pipelines.sh` |

## Deployment File Token Replacements

The Azure Pipeline uses token replacement (`replacetokens@5` task) to inject build IDs into deployment files.

### Current Tokens in Deployment Files

| File | Original Token | Local Replacement |
|------|----------------|-------------------|
| `infrastructure/api/deployment.yml` | `_%CONTAINER_IMAGE_TOOL_BE_TAG%_` | `be-latest` |
| `infrastructure/kserve-proxy/kustomize/base/deployment.yaml` | `_%CONTAINER_IMAGE_KSERVE_PROXY_TAG%_` | `kserve-proxy-latest` |
| `infrastructure/model-manager/manifests/apps/centraldashboard/upstream/base/deployment.yaml` | No token (bare image) | `centraldashboard-latest` |

## Patching Process

The script `09-patch-deployments-for-local.sh` performs the following changes:

### 1. Image Registry Change
```yaml
# Before (Azure)
image: euldtshared.azurecr.io/eu-ldt-ain-int:_%CONTAINER_IMAGE_TOOL_BE_TAG%_

# After (Local Kind)
image: eu-ldt-ain-int:be-latest
```

### 2. ImagePullPolicy Change
```yaml
# Before (Azure - always pull from ACR)
imagePullPolicy: Always

# After (Local Kind - use cached images)
imagePullPolicy: IfNotPresent
```

### 3. ImagePullSecrets Removal
```yaml
# Before (Azure - needs ACR credentials)
imagePullSecrets:
  - name: acr-secret

# After (Local Kind - no credentials needed)
# imagePullSecrets: # Disabled for local Kind
# - name: acr-secret # Disabled for local Kind
```

## Environment Variables

From `.env-deploy-local`:

```bash
DOCKER_REPOSITORY=eu-ldt-ain-int
BUILD_ID=local
KIND_CLUSTER_NAME=kind
```

## Build and Load Process

Each build script follows this pattern:

```bash
# 1. Build image with two tags
docker build -t ${REPOSITORY}:${COMPONENT}-${BUILD_ID} \
             -t ${REPOSITORY}:${COMPONENT}-latest .

# 2. Load both tags into Kind cluster
kind load docker-image ${REPOSITORY}:${COMPONENT}-${BUILD_ID} --name ${CLUSTER_NAME}
kind load docker-image ${REPOSITORY}:${COMPONENT}-latest --name ${CLUSTER_NAME}
```

## Verification

After building and loading images, verify they're in the Kind cluster:

```bash
# List all images in Kind cluster
docker exec kind-control-plane crictl images | grep eu-ldt-ain-int

# Expected output:
# eu-ldt-ain-int    be-latest
# eu-ldt-ain-int    kserve-proxy-latest
# eu-ldt-ain-int    centraldashboard-latest
# eu-ldt-ain-int    jupyter-webapp-latest
# eu-ldt-ain-int    volumes-webapp-latest
# eu-ldt-ain-int    tensorboards-webapp-latest
# eu-ldt-ain-int    kserve-models-webapp-latest
# eu-ldt-ain-int    kubeflow-pipelines-frontend-latest
# eu-ldt-ain-int    kubeflow-pipelines-apiserver-latest
```

## Missing Deployment Integrations

Some images are built but not yet integrated into deployment manifests:

- **Jupyter Web App**: Needs kustomization patch
- **Volumes Web App**: Needs kustomization patch
- **Tensorboards Web App**: Needs kustomization patch
- **KServe Models Web App**: Needs kustomization patch
- **Pipelines Frontend**: Needs kustomization patch
- **Pipelines API Server**: Needs kustomization patch

These will need additional kustomization patches or new deployment YAMLs to be created in the `infrastructure/model-manager/kustomize/base/` directory.

## Restore Original Files

If you need to restore the original Azure-based deployment files:

```bash
# Backups are created in /tmp/deployment-backups-{PID}/
# Copy them back to restore originals
```

Or restore from git:

```bash
git checkout infrastructure/api/deployment.yml
git checkout infrastructure/kserve-proxy/kustomize/base/deployment.yaml
git checkout infrastructure/model-manager/manifests/apps/centraldashboard/upstream/base/deployment.yaml
```
