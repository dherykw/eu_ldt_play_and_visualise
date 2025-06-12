PROJECT_DIR := .

BASE_DIR = $(shell pwd)

# Variables
BACKEND_DIR:=backend
FRONTEND_DIR:=frontend
BROWSERS:=chromium firefox msedge webkit

# Default task
all: init build-all

# Environment initialization
init:
	@echo "Initializing environment..."
	@echo "Required Node, python and Docker"
	cd $(PROJECT_DIR) && npm install --legacy-peer-deps

replace-tokens: replace-tokens-build replace-tokens-local-deploy

replace-tokens-build:
	@echo Replace Tokens to Build process
	@echo -------- Replace --------------
	python CICD/replace_tokens.py backend/Dockerfile CICD/values.conf --formato=2
	@echo --------         --------------
	@echo
	@echo
	
replace-tokens-local-deploy:
	@echo Replace Tokens to Deploy process
	python CICD/replace_tokens.py Makefile CICD/values.conf --formato=1
	
replace-tokens-deploy:
	@echo Replace Tokens to Deploy process
	python CICD/replace_tokens.py infrastructure/int/tool5/configMap.yml CICD/values.conf --formato=1
	@echo --------Replace--------------
	python CICD/replace_tokens.py infrastructure/int/tool5/secretsMap.yml CICD/values.conf --formato=1
	@echo --------Replace--------------
	python CICD/replace_tokens.py infrastructure/int/tool5/statefulSet.yml CICD/values.conf --formato=1
	@echo --------       --------------
	@echo
	@echo

# Backend unit tests
test-backend:
	@echo "Running backend tests..."
	cd $(BACKEND_DIR) && npm run tests
	@echo "Backend coverage report generated"

# Frontend unit tests
test-frontend:
	@echo "Running frontend tests..."
	cd $(PROJECT_DIR) && npm run tests
	@echo "Frontend coverage report generated"

# All Tests
tests: test-backend test-frontend

# Start All Containers
build-all:
	docker compose -f docker-compose.yml up -d

# Start only PostgreSQL container
build-postgres:
	@echo "Starting PostgreSQL container..."
	docker compose -f docker-compose.yml up -d --build 'postgres'

# Start only Backend container
build-backend:
	@echo "Starting Backend container..."
	docker compose -f docker-compose.yml up -d --build 'play_and_visualise_backend'

# Start only Frontend container
build-frontend:
	@echo "Starting Frontend container..."
	docker compose -f docker-compose.yml up -d --build 'play_and_visualise_frontend'

# Optional: Clean node_modules
clean:
	@echo "Deleting root node_modules"
	cd $(PROJECT_DIR) && rm -rf node_modules

clean-frontend:
	@echo "Deleting frontend node_modules"
	cd $(FRONTEND_DIR) && rm -rf node_modules

clean-backend:
	@echo "Deleting backend node_modules"
	cd $(BACKEND_DIR) && rm -rf node_modules

clean-all: clean clean-frontend clean-backend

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
	--grep @contract || true;