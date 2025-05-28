
PROJECT_DIR := .
BROWSERS := chromium firefox msedge webkit

acceptance-tests:
	@for browser in $(BROWSERS); do \
		npx bddgen \
		--config playwright.config.$$browser.ts \
		&& npx playwright test \
		--config=playwright.config.$$browser.ts || true; \
	done

one-feature-acceptance-tests:
	@for browser in $(BROWSERS); do \
 	 	npx bddgen \
  		--config playwright.config.$$browser.ts \
  		&& npx playwright test \
  		--config=playwright.config.$$browser.ts; \
		tests/acceptance/features/$$ACCEPTANCE_FEATURE || true; \
	done

load-env-file:
	export $(grep -v '^#' .env | xargs -d '\n')