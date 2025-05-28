BROWSERS := chromium firefox msedge webkit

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
