# HTTPS Local Setup

## Overview
This guide explains how to configure the application to run with HTTPS in local development.

## Prerequisites
- mkcert installed on your system
  - **Windows**: Install with Chocolatey: `choco install mkcert` or download from https://github.com/FiloSottile/mkcert/releases
  - **Linux**: `sudo apt install mkcert` or download from https://github.com/FiloSottile/mkcert/releases
  - **macOS**: `brew install mkcert`

## Certificate Security

Since mkcert creates certificates signed by a local CA installed in your system, your browser will trust the certificate without warnings - this is secure for local development.

## Configuration Steps

**Execute this setup only once** to generate the HTTPS certificates:

### Quick Setup (Automated)

For **localhost development** (default):

```bash
make https-setup
```

For **local network access**, replace `192.168.1.11` with your actual IP address:

```bash
make https-setup IP=192.168.1.11
```

This will:
1. Install the mkcert root certificate authority
2. Create the `certs` directory
3. Generate local certificates for localhost, 127.0.0.1, and (optionally) your IP address
4. Combine certificate and key into a single `.pem` file

Once this is complete, you're ready to run the application with HTTPS. Follow the steps below each time you want to start the development environment.

## Prerequisites for Running HTTPS

**Execute these steps every time** you want to start the application with HTTPS:

### 1. Clean Up Previous Containers

From the root directory, stop any running containers:

```bash
docker compose down
```

This ensures a clean state before starting the development environment.

### 2. Update Backend Environment Configuration

Update your `backend/.env` file to use HTTPS:

**If you used `make https-setup` (localhost only):**
```env
OAUTH2_CALLBACK_URL=https://localhost/api/auth/callback
FRONTEND_URL=https://localhost
```

**If you used `make https-setup IP=192.168.1.11` (network access), replace `192.168.1.11` with your actual IP:**
```env
OAUTH2_CALLBACK_URL=https://192.168.1.11/api/auth/callback
FRONTEND_URL=https://192.168.1.11
```

### 3. Start PostgreSQL Database

From the root directory, start the PostgreSQL container:

```bash
docker compose -f docker-compose.yml up -d postgres
```

### 4. Start Backend Development Server

From the root directory, start the backend development server:

```bash
cd backend
npm run dev
```

The backend will run on `http://localhost:3000`

### 5. Configure Frontend for HTTPS

Create a file at `frontend/public/setup.local.json` with the following content:

**If you used `make https-setup` (localhost only):**
```json
{
  "apiBaseUrl": "https://localhost/api"
}
```

**If you used `make https-setup IP=192.168.1.11` (network access), replace `192.168.1.11` with your actual IP:**
```json
{
  "apiBaseUrl": "https://192.168.1.11/api"
}
```

This tells the frontend where to find the API when running over HTTPS.

### 6. Start Frontend Development Server

In a new terminal, from the root directory, start the frontend development server:

```bash
cd frontend
npm run dev
```

The frontend will run on `http://localhost:5173`

### 7. Start HTTPS Proxy

In a new terminal, from the root directory, now start the reverse proxy that handles HTTPS:

```bash
# From the root directory
docker compose -f development/haproxy/docker-compose.yml up -d
```

## Accessing the Application

- **Frontend**: https://localhost (requires frontend dev server running on localhost:5173)
- **Backend API**: https://localhost/api (requires backend dev server running on localhost:3000)

## Stopping the Application

When you're done developing and want to stop all services:

```bash
# From the root directory
docker compose -f development/haproxy/docker-compose.yml down
```

This will stop the https reverse proxy. The backend and frontend dev servers can be stopped with `Ctrl+C` in their respective terminals.

## Troubleshooting

### Error: "Certificate file not found"
Re-run the setup command:
```bash
make https-setup
```

### Error: "mkcert command not found"
mkcert is not installed. Install it according to your operating system (see Prerequisites).

### HTTPS proxy cannot connect to frontend/backend
Check frontend and backend are running on dev mode

### Browser still shows certificate warning
Run the setup command to reinstall the root certificate:
```bash
make https-setup
```
