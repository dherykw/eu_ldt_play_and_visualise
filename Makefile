PROJECT_DIR := .

BASE_DIR = $(shell pwd)

# Variables
BACKEND_DIR:=backend
FRONTEND_DIR:=frontend
BROWSERS:= chromium
PLAYWRIGHT_IMAGE:=mcr.microsoft.com/playwright:v1.57.0-jammy
BACKEND_VARS := PORT \
            DB_DIALECT \
            DB_HOST \
            DB_USERNAME \
            DB_PASSWORD \
            DB_DATABASE \
            DB_PORT \
            DB_NAME \
            AUTH_PROVIDER \
            OAUTH2_REALM \
            OAUTH2_CLIENT_ID \
            OAUTH2_BASE_URL \
            OAUTH2_CLIENT_SECRET \
            OAUTH2_CALLBACK_URL \
            FRONTEND_URL \
            COOKIE_DOMAIN \
			MARKETPLACE_URL


# Default task
all: init generate-env replace-tokens build-all

# Environment initialization
init:
	@echo "Initializing environment..."
	@echo "Required Node, python and Docker"
	cd $(PROJECT_DIR) && npm install

replace-tokens:
	@echo "Replacing tokens in .env file..."
	python CICD/replace_tokens.py backend/.env CICD/values.conf
	@echo "Tokens replaced successfully."

generate-env:
	@echo "Generating .env file from .env.example"
	cp backend/.env.example backend/.env
	make replace-tokens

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

lint-backend:
	@echo Backend Lint Quality
	cd $(BACKEND_DIR) && npm run lint

lint-frontend:
	@echo Fronted Lint Quality
	cd $(FRONTEND_DIR) && npm run lint

lint: lint-backend lint-frontend

secret-discovery:
	@echo Secrets discovery
	MSYS_NO_PATHCONV=1 docker run --rm -v "$$(pwd -W):/src" ghcr.io/trufflesecurity/trufflehog:latest --fail --no-update filesystem /src/backend/ /src/frontend/ /src/infraastructure/

docker-stop:
	@if [ -n "$$(docker ps -aq)" ]; then \
		docker rm -f $$(docker ps -aq); \
	fi

save-backend-env:
	@echo "Saving environment variables to .env file..."
	@for var in $(BACKEND_VARS); do \
		eval val=\$$$$var; \
		if [ -n "$$val" ]; then \
			echo "$$var=$$val" >> backend/.env; \
		fi; \
	done
	@echo "PRIVATE_MASTER_KEY=$$(openssl rand -hex 32)" >> backend/.env
	printenv | sort > tests/acceptance/.env
	@echo "Environment variables have been saved to .env file"

acceptance-tests:
	@for browser in $(BROWSERS); do \
		make docker-stop \
		&& docker compose -f docker-compose.yml -p play-and-visualize-test-$$browser up -d \
		&& if [ "$$browser" = "firefox" ]; then \
			npm install --workspace=tests \
			&& export CI=true \
			&& npx playwright install --with-deps firefox  \
			&& npx bddgen \
			&& BROWSER=$$browser npx playwright test || true; \
		else \
			docker run --rm \
				--name playwright-$$browser \
				--network host \
				-v "$(BASE_DIR)":/app \
				-v /app/node_modules \
				-w /app \
				-e CI=true \
				-e NODE_ENV=test \
				-e BROWSER=$$browser \
				--env-file tests/acceptance/.env \
				$(PLAYWRIGHT_IMAGE) \
				sh -c "echo $$browser && npm install && npx bddgen --config playwright.config.ts && npx playwright test --config=playwright.config.ts" || true; \
		fi; \
	done


#ACCEPTANCE_FEATURE if specify than it will run only that file
one-feature-acceptance-tests:
	@for browser in $(BROWSERS); do \
  		make docker-stop \
    	&& docker compose -f docker-compose.yml -p play-and-visualize-test-$$browser up -d \
		npx bddgen \
		--config playwright.config.$$browser.ts \
		&& npx playwright test \
		--config=playwright.config.$$browser.ts || true ; \
	done

load-env-file:
	export $(grep -v '^#' .env | xargs -d '\n')

contract-tests:
	npx bddgen \
	--config playwright.config.chromium.ts \
	&& npx playwright test \
	--config=playwright.config.chromium.ts \
	--grep @contract;

accessibility-tests:
	npx bddgen \
	--config playwright.config.chromium.ts \
	&& npx playwright test \
	--config=playwright.config.chromium.ts \
	--grep @axe;

create-acceptance-report:
	cd frontend && npm run generate-report

acceptance-tests-browser:
	@if [ -z "$(BROWSER)" ]; then \
		echo "Error: BROWSER environment variable is not set. Please set BROWSER to one of: $(BROWSERS)"; \
		exit 1; \
	fi
	@echo "Running acceptance tests for browser: $(BROWSER)"
	@make docker-stop \
	&& docker compose -f docker-compose.yml -p play-and-visualize-test-$(BROWSER) up -d \
	&& if [ $(BROWSER) = "firefox" ]; then \
    			npm install --workspace=tests \
    			&& export CI=true \
    			&& npx playwright install --with-deps  \
    			&& npx bddgen --tags "not @webGL"\
    			&& BROWSER=$(BROWSER) npx playwright test; \
	else \
		docker run --rm \
			--name playwright-$$browser \
			--network host \
			-v "$(BASE_DIR)":/app \
			-v /app/node_modules \
			-w /app \
			-e CI=true \
			-e NODE_ENV=test \
			-e BROWSER=$(BROWSER) \
			--env-file tests/acceptance/.env \
			$(PLAYWRIGHT_IMAGE) \
			sh -c "echo $$browser && npm install && npx bddgen --config playwright.config.ts && npx playwright test --config=playwright.config.ts"; \
	fi;

api-tests:
	docker run --rm \
		--name playwright-api \
		--network host \
		-v "$(BASE_DIR)":/app \
		-v /app/node_modules \
		-w /app \
		-e CI=true \
		-e NODE_ENV=test \
		--env-file tests/acceptance/.env \
		$(PLAYWRIGHT_IMAGE) \
		sh -c "npm install && npm run api:tests";

# HTTPS Setup
https-setup:
	@command -v mkcert >/dev/null 2>&1 || { echo "[ERROR] mkcert is not installed. Please install it first (see Prerequisites)."; exit 1; }
	@mkdir -p development/haproxy/certs || { echo "[ERROR] Failed to create certs directory."; exit 1; }
	@if [ -z "$(IP)" ]; then \
		mkcert -cert-file development/haproxy/certs/localhost.crt -key-file development/haproxy/certs/localhost.key localhost 127.0.0.1 2>/dev/null || { echo "[ERROR] Failed to generate certificates."; exit 1; }; \
		echo "[SUCCESS] HTTPS certificates setup completed for localhost and 127.0.0.1."; \
	else \
		mkcert -cert-file development/haproxy/certs/localhost.crt -key-file development/haproxy/certs/localhost.key localhost 127.0.0.1 $(IP) 2>/dev/null || { echo "[ERROR] Failed to generate certificates."; exit 1; }; \
		echo "[SUCCESS] HTTPS certificates setup completed for localhost, 127.0.0.1, and $(IP)."; \
	fi
	@cat development/haproxy/certs/localhost.crt development/haproxy/certs/localhost.key > development/haproxy/certs/localhost.pem || { echo "[ERROR] Failed to combine certificates."; exit 1; }
