# Acceptance Tests

This folder contains end-to-end acceptance tests using Playwright and BDD (Cucumber).

## Prerequisites

- Node.js 22+
- Docker and Docker Compose
- npm dependencies installed (`npm install` from project root)

## Quick Start

### 1. Start Docker Compose

From the project root directory:

```bash
docker compose up -d
```

This starts:
- PostgreSQL database (port 5433)
- Backend service (port 3000)
- Frontend service (port 8080)

### 2. Setup Test Data

```bash
npm run acceptance:setup
```

This creates test data (data sources, municipalities, data layers, plots, maps, reports) via API calls.

### 3. Run Acceptance Tests

```bash
npm run acceptance
```

## Available Commands

| Command | Description |
|---------|-------------|
| `npm run acceptance` | Run all tests on all browsers |
| `npm run acceptance:chromium` | Run tests on Chromium only |
| `npm run acceptance:firefox` | Run tests on Firefox (excludes @webGL tests) |
| `npm run acceptance:msedge` | Run tests on Microsoft Edge |
| `npm run acceptance:webkit` | Run tests on WebKit |
| `npm run acceptance:debug` | Run tests in debug mode (Chromium) |
| `npm run acceptance:setup` | Setup test data via API |

## Configuration

### Environment Variables

Edit `tests/acceptance/.env`:

```bash
# Local development
API_URL=http://localhost:3000/
HOME_URL=http://localhost:8080/

# Or use integration environment
# API_URL=https://pv-int.ldttoolbox.app/
# HOME_URL=https://pv-int.ldttoolbox.app/
```

### Run Specific Feature

```bash
ACCEPTANCE_FEATURE="001_data_source-create.feature" npm run acceptance:chromium
```

## Project Structure

```
tests/acceptance/
├── features/           # BDD feature files (.feature)
├── steps/              # Step definitions (.steps.ts)
│   └── pageObject/     # Page Object classes
├── support/            # Helper functions and hooks
├── downloads/          # Downloaded files during tests
└── .env                # Environment configuration

tests/acceptance_setup/
├── setup_data.ts       # Main setup script
├── getToken.ts         # OAuth token retrieval
├── dataSources.json    # Test data for data sources
├── municipalities.json # Test data for municipalities
├── dataLayers.json     # Test data for data layers
├── plots.json          # Test data for plots
├── maps.json           # Test data for maps
├── reports.json        # Test data for reports
└── temp/               # Generated IDs from setup
```

## Full Setup Example

```bash
# 1. Start services
docker compose up -d

# 2. Wait for services to be ready
sleep 30

# 3. Setup test data
npm run acceptance:setup

# 4. Run tests
npm run acceptance:chromium

# 5. Stop services when done
docker compose down
```

## Troubleshooting

### Docker services not starting
Check logs: `docker compose logs -f`

### Test data setup fails
- Verify services are running: `docker compose ps`
- Check API is accessible: `curl http://localhost:3000/api/health`
- Verify `.env` configuration

### Tests fail with timeout
- Increase timeout in `playwright.config.ts`
- Check if frontend is accessible: `http://localhost:8080`
