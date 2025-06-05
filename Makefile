PROJECT_DIR := .

BASE_DIR = $(shell pwd)

# Variables
BACKEND_DIR:=backend
FRONTEND_DIR:=frontend
BROWSERS:=chromium firefox msedge webkit

# Default task
all: init tests

# Environment initialization
init:
	@echo "Initializing environment..."
	cd $(BACKEND_DIR) && npm install
	cd $(FRONTEND_DIR) && npm install
	cd $(PROJECT_DIR) && npm install

# Backend unit tests
test-backend:
	@echo "Running backend tests..."
	cd $(BACKEND_DIR) && npm run coverage
	@echo "Backend coverage report generated"

# Frontend unit tests
test-frontend:
	@echo "Running frontend tests..."
	cd $(PROJECT_DIR) && npm run tests:coverage
	@echo "Frontend coverage report generated"

# All Tests
tests: test-backend test-frontend

# Optional: Clean node_modules
clean:
	rm -rf $(BACKEND_DIR)/node_modules $(FRONTEND_DIR)/node_modules $(PROJECT_DIR)/node_modules 

# Conventional commit
git-conventional-commit:
	cz commit
	# or manually git commit -m "<conventional-commit-message>"

# Conventional commit  retry
git-conventional-commit-retry:
	cz commit --retry

# Generate API Documentation
generate_api_doc:
	cd $(BACKEND_DIR) && npm run swagger
	@echo "API Documentation generated"
 
acceptance-tests:
    @for browser in $(BROWSERS); do \
        npx bddgen \
        --config playwright.config.$$browser.ts \
        && npx playwright test \
        --config=playwright.config.$$browser.ts || true; \
    done
 
#ACCEPTANCE_FEATURE if specify than it will run only that file
one-feature-acceptance-tests:
    @for browser in $(BROWSERS); do \
        npx bddgen \
        --config playwright.config.$$browser.ts \
        && npx playwright test \
        --config=playwright.config.$$browser.ts; \
    done
 
load-env-file:
    export $(grep -v '^#' .env | xargs -d '\n')
 
contract-tests:
    npx bddgen \
    --config playwright.config.chromium.ts \
    && npx playwright test \
    --config=playwright.config.chromium.ts \
    --grep @contract || true; \