# Changelog from D03.04.Apr to HEAD
 
## feat
- add migration for new database schema and update cookie models
- SessionExpiredDialog test implementation
- tests components implementation
- mainRouter test implementation
- logger test implementation
- add jest-environment-jsdom package for frontend unit tests
- install ajv-draft-04 package in backend during CI pipeline
- add ajv-draft-04 package to backend
- unit test implementation
- refresh token unit test
- upload missing files
- remove dummy files
- generate API documentation with swagger
- refine tests
- upgrade health-check controller and service tests
- Implemented Session expired design and main front logic
- REST API implementation to refresh session
- Add new folders and files to sonar's exclusions
- logout tests
- logout linter and backend test
- Add backend/src folder to sonar-project.properties Add lcov.info file to sonar-project.properties
- Change backend vite.config.js file to generate a lcov.info and cobertura.xml Add backend/src folder to sonar-project.properties Add lcov.info file to sonar-project.properties
- Create a vitest file
- Change the coverageReport for Sonarqube
- Change the coverageReport for Sonarqube. Change the summaryFileLocation on Pipeline
- Add Publish coverage on qualityChecks.yml
- Fix backend, frontend test to generate a coverage
- Copy the .env first before run backend tests
- Add .env.example to backend folder
- Add backend and frontend test to ci
- change name of test folder
- implement logout
- implement logout
- migrate test to vitest
- enhance OAuth2 endpoints and schemas with detailed descriptions and examples #10453
- refine swagger
- migrate test to vitest
- remove eslint-plugin-react-hooks override from package.json
- add Jest setup file and update configurations for improved testing and linting
- update ESLint configuration and improve lint command for better performance
- remove diskusage and use check-disk-space lib
- logout dialog
- Change --no-validation to --no-validate
- Skip validation schema in cyclone
- Fixing installing depencensies SBOM
- Cleaning pipeline and improving front part
- Trying to find node_modules
- Trying to find node_modules
- Trying to find node_modules
- Trying to find node_modules
- Trying to find node_modules
- :green_heart: Trying to know current directory
- :green_heart: Trying to know current directory
- :green_heart: Trying to know current directory
- :green_heart: Trying to know current directory
- fix pipeline parsing
- fix pipeline parsing
- :green_heart: Add confirmation node module installation
- :green_heart: Change installation order in synkScans
- :green_heart: Run snyk backend
- :green_heart: Add libraries installation from snyk
- :green_heart: Fix secrects check dependence
- :green_heart: Fix job name
- :green_heart: Fix error with more than displayName
- :green_heart: Merge Lint & Unit job to share npm installation
- :white_check_mark: Configure the tscofig node to recognize jest setup
- :sparkles: Add Jest setup file for mocking translations
- review eslint pipeline problem
- unit test run only front
- fix pipeline run lint problem
- fix pipeline run lint problem
- fix pipeline installation problem
- format code for consistency and readability, no lint errors or warnings
- sidebar and navigation
- update project configuration and improve code structure and merge
- refactor pipelines
- add base model and multiple new models with associations
- implement database existence check and initialization in setupDB #10436
- app scaffold
- health check
- implement health check
- add base model and multiple new models with associations
- implementation access logs
- login unit test
- login unit test
- implement database existence check and initialization in setupDB #10436
- login oauth2 protocol
- add Locust command to package.json for load testing
- add initial Locust load testing script #10442
- add Playwright testing framework and initial tests

## PR Merge
- Database creation- coverage- Manage active session- Logout- feat(backend): Logger implementation- Playwright and Locust configuration- Add coverage to Sonarqube- Change test folder name- Login with oauth2- Health check- Add changelog- ci(qa): fix pipeline installation problem- ci(qa): refactor pipelines

## refactor
- improve database setup logging and clean up imports
- remove unnecessary models in this branch and clean up configuration
- simplify config function and improve schema descriptions #10453
- create schemas and controllers and clear routes

## fix
- update database existence messages to English
- update import path for initializeModels in db configuration
- sonar issue
- eslintrc
- update ESLint configuration and add tsconfig.lint.json
- include tests-examples in TypeScript configuration
- resolve import
- resolve linter issues
- resolve linter issues
- resolve linter issues
- :white_check_mark: Get default language as constant
- :art: Add eslintignre file to ignore the access log
- update targetKey for associations to use user_id

## file_changes
- added properties to sonar config


# Changelog from D03.04.Mar to D03.04.Apr (2025-04-02)
 
## feat
- refactor pipelines
- :hammer: Include a global as scopte
- :construction_worker: Add backend as workspace in global package.json
- export API documentation as an artifact
- lot5 repo sync pipeline
- Update README to include environment variable configuration for backend and frontend

## PR Merge
- ci(qa): refactor pipelines- Linter errors and README- ci(pipeline): export API documentation as an artifact- Renamed tol5 to lot5- Update EU LDT Play and Visualise - Repo Mirror to Lot5.yml- Updated EU LDT Play and Visualise - Repo Mirror to Lot5.yml- CI(QA): lot5 repo sync pipeline

## refactor
- :zap: Update title dynamically and enhance language default handling
- :recycle: Improove plugin use and configuration #12063

## fix
- :art: Fix sonar error with a error don't responsed
- :art: Fix linter configuration with unussed vars

## file_changes
- Renamed tol5 to lot5- Deleted EU LDT Play and Visualise - Repo Mirror to Lot5.yml- Added EU LDT Play and Visualise - Repo Mirror to Lot5.yml- Renamed EU LDT AI Notebook - Repo Mirror to Lot5.yml to EU LDT Play and Visualise - Repo Mirror to Lot5.yml


# Changelog from Initial Commit to D03.04.Mar (2025-03-05)
 
## refactor
- :truck: Move styles from public to src
- :art: Comply with the standard project structure
- :art: Comply with the standard project structure

## ci
- add SBOM generation
- publish SBOM file #8628
- publish SBOM file #8628
- publish SBOM file
- Add generate SBOM task #11934
- Comment sonar and first SBOM
- Add generate SBOM fix problem
- Add generate SBOM with 4 types
- Add generate SBOM task #11934
- Add generate SBOM task
- Configure sonar properties
- Remove SonarQube configuration
- remove triggers
- :green_heart: Temporarely disable SonarQube
- :construction_worker: Add SonarQube to the CI pipeline
- :green_heart: Remove package-locks from the repository
- :green_heart: Fix UseNode task typo
- :construction_worker: Fix node version in the agent
- :construction_worker: Remove global instalation of the npm
- :construction_worker: Update the npm version in the build pipeline
- :construction_worker: Add build job to the CI pipeline

## build
- :green_heart: Remove unused variable
- Insert an unused variable to test the linter in the CI pipeline
- :green_heart: Fix typo in tests script
- :construction_worker: Add test results and coverage reports
- :pencil2: Fix typos on the TruffleHog tasks' display names #10213
- :construction_worker: Change TruffleHog to checkout the full git history #10213
- :construction_worker: Add TruffleHog to the CI pipeline #10207 #10213
- :rotating_light: Fix ESLint configuration
- :heavy_minus_sign: Remove husky
- :arrow_up: Upgraded dependencies to latest version and solved vulnerabilities
- :globe_with_meridians: Add language files #10142
- :technologist: Configure frontend project #10438
- :heavy_minus_sign: Remove husky
- :arrow_up: Upgraded dependencies to latest version and solved vulnerabilities
- :pencil2: Fix typos on the TruffleHog tasks' display names #10213
- :construction_worker: Change TruffleHog to checkout the full git history #10213
- :construction_worker: Add TruffleHog to the CI pipeline #10207 #10213
- :globe_with_meridians: Add language files #10142
- :technologist: Configure frontend project #10438

## PR Merge
- CI(build): add SBOM and SQ
- CI(build): add SBOM generation
- CI(build): publish SBOM file
- style(backend): :art: Fix prettier format
- Configure backend libraries
- CI(build): Add generate SBOM fix problem
- CI(build): Add generate SBOM with 4 types
- CI(build): Add generate SBOM task #11934
- CI(build): Add generate SBOM task #11934
- CI(build): Add generate SBOM task #11934
- CI(Build): Configure sonar properties
- CI(Build): Configure SonarQube
- CI(Build): remove trigger
- chore(frontend): :globe_with_meridians: Configure i18n library, task 10142
- Create CI pipeline
- [P&V-INI04] Initializate project (frontend)
- Initializate project documentation

## test
- :white_check_mark: Add Jest for unit tests

## file_changes
- Added README.md, .gitignore (Node) files

## feat
- :art: Fix prettier format
- :art: Clean up comments and formatting in migration and plugin files
- :package: Delete lint fix command, modify lint command to fix by default
- :package: Initialize backend and configure libraries #10435
- :wrench: Add eslint and prettier for linting #11939
- :globe_with_meridians: Change translation file structure
- :mag: Clean line ends and add linter fix command
- :globe_with_meridians: Configure i18n library, task 10142
- :rotating_light: Fix linter errors on App.tsx
- :arrow_down: Change to eslint 8.57.1
- :memo: Update CODEBASE_STRUCTURE with frontend folder structure
- :see_no_evil: Remove auto-generated public files
- :technologist: Add draft of new eslint configuration
- :rotating_light: Ignore vite configuration file on the linter
- :coffin: Remove dead eslint configuration files
- :technologist: Add frontend as a conventional commit scope
- Add .gitignore
- :technologist: Add draft of new eslint configuration
- :rotating_light: Ignore vite configuration file on the linter
- :coffin: Remove dead eslint configuration files
- :memo: Add README #10431
- :pencil2: Fix the date of the first ADR #11937
- :memo: Start using Architecture Decision Records (ADR) #11937
- :memo: Update CONTRIBUTING #11916
- :memo: Add CODEBASE_STRUCTURE #11919
- :memo: Add CODING_GUIDELINES #11917
- :memo: Add CODE_OF_CONDUCT #11918
- :memo: Add CHANGELOG #10433
- :memo: Add CONTRIBUTING #11916
- :busts_in_silhouette: Add CONTRIBUTORS #11915
- :page_facing_up: Add LICENSE #10432
- :memo: Add README #10431
- :pencil2: Fix the date of the first ADR #11937
- :memo: Start using Architecture Decision Records (ADR) #11937
- :memo: Update CONTRIBUTING #11916
- :memo: Add CODEBASE_STRUCTURE #11919
- :memo: Add CODING_GUIDELINES #11917
- :technologist: Add frontend as a conventional commit scope
- :memo: Add CODE_OF_CONDUCT #11918
- :memo: Add CHANGELOG #10433
- :memo: Add CONTRIBUTING #11916
- :busts_in_silhouette: Add CONTRIBUTORS #11915
- :page_facing_up: Add LICENSE #10432
- Add .gitignore





