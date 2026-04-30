<!--
SPDX-License-Identifier: EUPL-1.2
Copyright (c) 2025, European Commission

Authors:
- Alejandro Lalaguna
- Pablo García
-->

# Tool 8 - Local Deployment Scripts

This directory contains scripts for deploying Tool 8 (EU LDT AI Notebook) to a local Kind cluster. These scripts mirror the Azure Pipeline (`CICD/build-and-deploy.yml`) for local development and testing.

## Overview

The local deployment consists of:
- **Individual build scripts** - One script per Azure Pipeline job
- **Interactive orchestration script** - Main `deploy.sh` for easy execution
- **Environment configuration** - `.env-deploy-local` file for all settings

## Prerequisites

### Required Tools
- **Kind** - Kubernetes in Docker ([installation](https://kind.sigs.k8s.io/docs/user/quick-start/#installation))
- **kubectl** - Kubernetes CLI ([installation](https://kubernetes.io/docs/tasks/tools/))
- **Docker** - Container runtime ([installation](https://docs.docker.com/get-docker/))
- **Helm** - Kubernetes package manager ([installation](https://helm.sh/docs/intro/install/))

### System Requirements
- **CPU**: 16 vCPUs (minimum)
- **RAM**: 32 GB (minimum)
- **Storage**: 50 GB free space
- **OS**: Linux (Debian-based recommended)

### System Configuration (Debian-based)
```bash
sudo sysctl -w fs.inotify.max_user_watches=1048576
sudo sysctl -w fs.inotify.max_user_instances=8192
sudo sysctl -w fs.file-max=1048576
```

## Quick Start

### 1. Configure Environment Variables

Edit `.env-deploy-local` in the project root:
```bash
vi .env-deploy-local
```

Key variables to configure:
```bash
KIND_CLUSTER_NAME=kind
KIND_HTTP_PORT=9080
KIND_HTTPS_PORT=9443
DOCKER_REPOSITORY=eu-ldt-ain-int
KUBEFLOW_DOMAIN=kubeflow.example.com
GITLAB_DOMAIN=gitlab.example.com
```

### 2. Run Interactive Deployment

```bash
cd CICD/local
./deploy.sh
```

This will show an interactive menu with all options.

### 3. Quick Full Deployment

```bash
./deploy.sh full
```

This will:
1. Setup a new Kind cluster
2. Build all container images
3. Deploy all components

## Script Structure

### Main Scripts

| Script | Description | Azure Pipeline Job |
|--------|-------------|-------------------|
| `deploy.sh` | Interactive orchestration script | - |
| `scripts/01-setup-kind.sh` | Setup Kind cluster | Pre-deployment |
| `scripts/03-build-backend.sh` | Build tool8-api backend | `buildTool8Backend` |
| `scripts/04-build-kserve-proxy.sh` | Build KServe proxy | `BuildKServeProxy` |
| `scripts/05-build-central-dashboard.sh` | Build custom central dashboard | `buildCentralDashboard` |
| `scripts/06-build-crud-webapps.sh` | Build CRUD web apps | `buildCrudWebApps` |
| `scripts/07-build-kserve-models-webapp.sh` | Build KServe models web app | `buildKServeModelsWebApp` |
| `scripts/08-build-pipelines.sh` | Build Kubeflow Pipelines | `buildPipelinesFrontend` + `buildPipelinesBackend` |
| `scripts/09-patch-deployments-for-local.sh` | Patch deployments for local Kind | Pre-deployment |
| `scripts/10-deploy-kubeflow.sh` | Deploy Kubeflow (Model Manager) | Deployment |
| `scripts/11-deploy-backend.sh` | Deploy Backend API | Deployment |
| `scripts/12-build-dex.sh` | Build Dex authentication | `buildDex` |
| `scripts/13-build-gitlab.sh` | Build GitLab Webservice & Workhorse | `buildGitLab` |
| `scripts/14-deploy-model-registry.sh` | Deploy Model Registry (GitLab) | Deployment |
| `scripts/15-deploy-kserve-proxy.sh` | Deploy KServe Proxy | Deployment |
| `scripts/16-deploy-inference-infra.sh` | Deploy Inference Infrastructure | Deployment |
| `scripts/17-deploy-swagger-docs.sh` | Deploy Swagger API Documentation | Deployment |

## Usage Examples

### Interactive Menu
```bash
cd CICD/local
./deploy.sh
```

### Command-Line Usage
```bash
# Setup cluster only
./deploy.sh setup

# Build all containers
./deploy.sh build-all

# Full deployment
./deploy.sh full

# Show cluster status
./deploy.sh status

# Show help
./deploy.sh --help
```

### Individual Scripts
```bash
# Run individual build scripts
cd CICD/local/scripts

# Setup cluster
./01-setup-kind.sh

# Build specific component
./03-build-backend.sh
# ... etc
```

## Environment Variables

All scripts read from `.env-deploy-local` in the project root. Key variables:

### Kind Cluster
- `KIND_CLUSTER_NAME` - Cluster name (default: `kind`)
- `KIND_HTTP_PORT` - HTTP port mapping (default: `9080`)
- `KIND_HTTPS_PORT` - HTTPS port mapping (default: `9443`)

### Docker/Build
- `DOCKER_REPOSITORY` - Docker repository name (default: `eu-ldt-ain-int`)
- `BUILD_ID` - Build identifier (default: `local`)

### Domains
- `KUBEFLOW_DOMAIN` - Kubeflow dashboard domain
- `GITLAB_DOMAIN` - GitLab domain
- `MINIO_DOMAIN` - MinIO domain
- `PARENT_DOMAIN` - Parent domain

### OIDC
- `OIDC_ISSUER` - OIDC issuer URL
- `OIDC_REALM` - OIDC realm
- `OIDC_GITLAB_CLIENT_ID` - GitLab OIDC client ID
- `OIDC_KUBEFLOW_CLIENT_ID` - Kubeflow OIDC client ID

See `.env-deploy-local` for complete list.

## Access Information

After deployment, access services at:

### Kubeflow Dashboard
- **URL**: `http://kubeflow.example.com:9080`
- **Email**: `user@example.com`
- **Password**: `12341234`

### GitLab (Model Registry)
- **URL**: `http://gitlab.example.com`
- **Username**: `root`
- **Password**: Retrieve with:
  ```bash
  kubectl get secret -n model-registry model-registry-gitlab-initial-root-password \
    -ojsonpath='{.data.password}' | base64 --decode
  ```

### API Documentation (Swagger)
- **Kubeflow API Docs**: `https://kubeflow.example.com:9443/docs/`
- **GitLab API Docs**: `https://gitlab.example.com:9443/docs/`

### /etc/hosts Configuration
Add to `/etc/hosts`:
```bash
127.0.0.1 kubeflow.example.com
127.0.0.1 gitlab.example.com
127.0.0.1 minio.example.com
```

## Troubleshooting

### Cluster Not Accessible
```bash
# Check cluster status
kind get clusters

# Verify kubectl context
kubectl cluster-info --context kind-kind

# Recreate cluster
kind delete cluster --name kind
./scripts/01-setup-kind.sh
```

### Image Not Found in Cluster
```bash
# List images in Kind cluster
docker exec kind-control-plane crictl images

# Manually load image
kind load docker-image <image-name> --name kind
```

### Build Failures
```bash
# Check Docker daemon
docker ps

# Clean Docker cache
docker system prune -a

# Rebuild specific component
./scripts/0X-build-<component>.sh
```

### Port Conflicts
If ports 9080 or 9443 are in use, update `.env-deploy-local`:
```bash
KIND_HTTP_PORT=8080
KIND_HTTPS_PORT=8443
```

Then recreate the cluster.

## Development Workflow

### 1. Initial Setup
```bash
# Setup cluster and build all
./deploy.sh full
```

### 2. Development Cycle
```bash
# Make changes to code
# Rebuild specific component
./scripts/03-build-backend.sh

# Deploy changes
kubectl rollout restart deployment <deployment-name> -n <namespace>
```

### 3. Testing
```bash
# Check logs
kubectl logs -n kubeflow <pod-name> -f

# Check deployment status
kubectl get pods --all-namespaces
```

### 4. Cleanup
```bash
# Delete cluster
./deploy.sh
# Select option 'd' to delete cluster
```

## Comparison with Azure Pipeline

| Azure Pipeline Stage | Local Equivalent |
|---------------------|------------------|
| `BuildContainers` stage | `./deploy.sh` option 9 (Build ALL) |
| `buildTool8Backend` job | `./scripts/03-build-backend.sh` |
| `BuildKServeProxy` job | `./scripts/04-build-kserve-proxy.sh` |
| `buildCentralDashboard` job | `./scripts/05-build-central-dashboard.sh` |
| `buildCrudWebApps` job | `./scripts/06-build-crud-webapps.sh` |
| `buildKServeModelsWebApp` job | `./scripts/07-build-kserve-models-webapp.sh` |
| `clonePipelinesRepo` + `buildPipelinesFrontend` + `buildPipelinesBackend` | `./scripts/08-build-pipelines.sh` |
| `buildDex` job | `./scripts/12-build-dex.sh` |
| `buildGitLab` job | `./scripts/13-build-gitlab.sh` |
| Deployment stage | `./scripts/09-patch-deployments-for-local.sh` |
| Deployment stage | `./scripts/10-deploy-kubeflow.sh` |
| Deployment stage | `./scripts/11-deploy-backend.sh` |
| Deployment stage | `./scripts/14-deploy-model-registry.sh` |
| Deployment stage | `./scripts/15-deploy-kserve-proxy.sh` |

## Complete Pipeline Coverage

Total: **17 scripts** matching the Azure Pipeline

### BUILD (10 scripts):
- 01 - Setup Kind
- 03 - Build backend
- 04 - Build KServe Proxy
- 05 - Build Central Dashboard
- 06 - Build CRUD Web Apps (Jupyter, Volumes, Tensorboards)
- 07 - Build KServe Models Web App
- 08 - Build Kubeflow Pipelines (Frontend & Backend)
- 12 - Build Dex
- 13 - Build GitLab (Webservice & Workhorse)

### DEPLOY (7 scripts):
- 09 - Patch deployments for local
- 10 - Deploy Kubeflow (Model Manager)
- 11 - Deploy Backend API
- 14 - Deploy Model Registry (GitLab)
- 15 - Deploy KServe Proxy
- 16 - Deploy Inference Infrastructure
- 17 - Deploy Swagger API Documentation

## Known Limitations

1. **No ACR push** - Images are only loaded into Kind cluster
2. **No token replacement** - Azure Pipeline's `replacetokens@5` task not fully implemented
3. **Build time** - Full build can take 1-2 hours depending on system specs

## Support

For issues or questions:
1. Check the logs: `kubectl logs -n <namespace> <pod-name>`
2. Check cluster status: `./deploy.sh status`
3. Refer to installation manual: `CICD/local/LDT Toolbox_D03_06_EU_LDT_Installation_Manual_v3_Tool 8_EU_LDT_AI_Notebook.pdf`
