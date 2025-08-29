# Changelog from D03.04.Aug to D03.04.Sep

## feat
- remove base layers from datalayers select at map layers
- add base layers from dataLayers
- add isReadOnly prop to MapsFormItem and MapsFormListItem components
- add NAV03 and NAV04 unit tests
- update layers keys on maps
- add circles size related to zoom level
- add private maps
- add overrideCrumb prop to getCrumbCfg
- map view implementation
- show map view implementation
- add a domain cookie
- add 'view' option to map actions and implement read-only context for maps
- add EU LDT Data Platform data
- fronted: added functionality to edit and delete layers
- add geojson transformations to api responses at dataLayerData
- add fiware to geojson transformations
- update apiResponseAnalyzer utils
- add apiResponseAnalyzer functions
- add error handling for map loading in MapView component
- add error handling callback to MapController and MapsFormItem
- add hook for fetching new layers sources
- add message for no additional data layers available on Maps
- add new  sources fetching in map components
- check duplicated layers name on a map
- add layers on maps
- update maps
- new component for data of maps

## fix
- show errors on layer
- update maxWidth for sidebar to be responsive
- makefile
- municipalitiesForm input spaces
- standardize accordion background to pass accesibility standars
- issue with visual check
- update margin and helper text in PVSelect and PVTextField, enhance typography in MapsFormMap
- adjust styling and layout in Forms and Maps components
- reduce space at MapsFormItem
- try to fix Mark the props of the component as read-only
- update navigation and button text for error handling
- erroPageButton translations
- reorganize imports and add missing route for 403 error page
- (CD): fix saving map 413 error
- (CD): try with nginx.ingress.kubernetes.io/proxy-body-size
- (CD): fix saving map 413 error
- mark the props of the component as read-only at MapsFormGeneral
- (backend): Add missing cookieHeader for EU_LDT_IDENTITY_MANAGEMENT authentication
- remove dependency from playwright config
- try to fix more minor SonarQ issues
- (CI/CD): run pipeline automatically on PR to main only
- more minor SonarQ issues
- (backend, frontend): fix more new minor SonarQ issues
- (backend, frontend): fix some new minor SonarQ issues
- sonarq new security issues
- (frontend, backend): fix sonarq new major issues
- some new sonar issues
- (backend): handle transaction in updateDataLayer
- update max length validation in  MapsFormMap #16548
- add max length validation messages #16548
- add maxLength to description input in MapsFormMap #16548
- (backend): update dataLayerData and model associations

## refactor
- update map components
- update map service and tests to include configuration attributes for DataLayers and Plots
- update map service and mapper to include configuration attributes for layers and plots

## chore
- move shared interfaces to commonGeoJsonUtils
- update package-lock.json
- remove public class fields for attributes on models
- fix sonarq warning
- show layerCannotBeDisplayed error message
- reduce Cognitive Complexity
- add geojson @types/geojson deps
- update Maps components
- update max length name fields across forms
- update error messages in getDataFromAPI at dataLayerData.service
- uodate maps components
- update MapsForms unit tests
- update toMapResponse
- update CrudView list actions
- consolidate onEdit and onRemove into actions across components
- update map image capture

## test
- fix frontend build errors
- add more tests to maps
- add some tests to maps
- update unit tests
- update tests naming
- update unit tests
- Add MAP03 tests
- Update tests for Maps Visualistaion
- add unit tests for Maps and MapsForm components

## PR Merge
- 1328: Add tests to MAP06
- 1282: update tests
- 1269: Update Maps tests
- 1270: Add missing route for 403 error page
- 1257: fix(CD): fix saving map 413 error
- 1171: Add an additional data layer to a map
- 1174: Updated qualityChecks.yml
- 1100: Fix Maps API´s to response correctly configuration attribute
- 1055: Review Lot5

# Changelog from D03.04.Jul to D03.04.Aug
 
## fix
- fix a11y errors
- don't show filter icon on forms
- (frontend) store latest form data in a ref for mutation handling
- reduce Cognitive Complexity in getDataResponse at DataLayerData.service
- fix map service unit test and exclude migrations from sonar
- remove unnecessary return statements
- fix cookies acceptance
- update error messages and status codes in auth controller and routes tests
- (frontend) refactor mapStyle variable to use constant URL_API_STYLES
- update error handling for cookie and data layer operations
- fix plot api responses
- fix municipality api responses
- dataSource api responses
- (backend) fix warning sequelize
- fix loop when user doesn-�t have enough permissions and fix unit tests
- (backend) fix use userId
- remove commented out code
- update token refresh interval
- update import to include .js extension
- improve error handling for data layer operations and enhance tests
- enhance error handling in createDataLayer service and update tests
- fix snyk issue
- change authServer, clientId and clientSecret to null on DataSources when type is not external oauth2
- change 500 and 404 responses to 400 on DataSources
- fix POST /auth/logout error response
- GET /getUser API error response
- fix synk issue
- sanitize response in getTools controller
- fix manual navigation to any page
- update imports in DataLayersMutations
- correct heading levels in ErrorBoundaryFallback component
- update DataLayers
- update icon src handling in ToolsMenu component
- add version to api_documentation.yml
- use dynamic mock access token in ToolsService tests
- fix snyk errors
- change 'Remove' to 'Delete'
- try to fix snyk false positive
- update qualityChecks pipeline
- correct import path for DataSource model in tests
- remove grpc-client package and update related imports
- add husky to dev dependencies
- add dummy lint script to grpc-client package
- try fix pipeline lint error
- set NODE_OPTIONS for increased memory during linting
- revert pipeline lint changes
- update ignore patterns
- clear npm cache and set memory limit before linting
- fix eslint-plugin-react-hooks to 4.3.0
- update Swagger UI route prefix to '/api/docs'

## refactor
- (backend) change type name to text in asset fields
- (frontend) add default map on kanban
- (frontend) change dato for map_image
- (frontend) change update kanban
- refactor cookies policy unit tests
- refactor APIs cookies Policy
- (backend) add configuration association between maps and datalayers, plots
- (backend) return id and name datasource and municipality in datalayer
- remove settings menu from AccountMenu
- (backend) change roles permissions for gets datasource and municipality
- update CrudView
- started kanban view
- (backend) Add authorize on datalayers and return name datasource
- (frontend) delete owner field
- (backend): add enum for roles

## feat
- update data layer controller tests
- merge main
- add keyboard pan behavior tests for MapView component
- add zoom level indicator to maps
- (frontend) change input-style
- (frontend) change input-style
- (frontend) add multiline for description
- add unit tests
- update map tests
- enhance updateMapService to manage DataLayer and Plot relationships
- modify style to style_url
- add map_image attribute to map model and update related schemas, services, and controllers
- add captureMapImage to MapView component
- (frontend) update component map and create map
- update Map components
- add getDataLayerData LAY04
- (frontend) add map style selection and update visualization components
- update maps components
- (frontend) add forms list layers and plots
- add kanban view to maps
- start MapController component
- started maps components
- (frontend) maps components
- update size fields on DataSources
- update SecurityType and make authServer, clientId, and clientSecret optional
- add headers to DataSources.securityConfiguration
- implement delete plot API and unit tests
- unit tests for update API
- configure update assets/plot
- add headers to DataSources.sourceConfiguration
- implement update plot API
- find Plot by name unit test implementation
- implement find plot by name API
- implement List Plot and Get Plot API with unit tests
- remove JWT_SECRET, COOKIE_SECRET and  SESSION_SECRET
- (backend) add map tests
- implement list plots endpoint
- (backend) fix test datalayerscope model
- Update API documentation for getTools endpoint
- implement create plot endpoint
-  Tool0 integration
- (backend) add crud map
- increase timeout for Municipalities component tests
- add package-lock.json
- add KeyValueArrayField component
- add ErrorBoundary
- add unit tests to src/utils
- minor changes
- add unit tests for Mapsbar component
- update docker image
- fix issues
- fix Snyk issues
- update qualityChecks pipeline
- try fto fix pipeline lint errors
- update DataLayers labels
- update Sidebar tests
- remove pipeline lint errors
- add model tests
- clean up unit tests comments
- add unit tests for auth, cookies, and health check routes
- add cookie checks in updateLayerService
- update pipeline steps with grpc-client install and build
- add grpc-client package and update related imports
- update NODE_OPTIONS memory limit to 8192 for linting
- started grpcAuthInterceptor
- start UpdateLayer grpc service
- update unit tests
- remove unused dependencies from package.json
- add unit tests for DataLayers components
- removed Apps and Layout Sidebar options
- Started DataLayers in frontend

## PR Merge
- Add Maps- Add tests for DAT04- Fx cookies acceptance- ErrorPage 403- Fix APIs security & error responses- Add tests for Data Layers- [P&V-DAT04] Configure source configuration & security configuration- Plot backend- Add tests P&V-MUN04 Add a data source to a municipality- Integration with EU LDT Integrated Environment- Add DataLayers- Update testing pipeline to run 1 machine for 1 browser- Update pipeline to fail after test fail- Add pipeline with Acceptance tests- Assets Configuration- Update tests for P&V-MUN03- Update framework and makefile- Change swagger URL


# Changelog from D03.04.Jun to D03.04.Jul
 
## fix
- update mountPath for fe-config-volume to correct location
- add task to apply Frontend ConfigMap for Tool1 deployment
- add OAUTH2_BASE_URL, OAUTH2_CALLBACK_URL, and FRONTEND_URL for configuration consistency
- move volumes definition for tool1pgstorage to the correct position
- update apiBaseUrl to use TOOL1_API_BASE_URL for consistency
- remove quotes from JWT_SECRET and SESSION_SECRET for consistency
- comment out token replacement tasks and update configMap and secretsMap with authentication variables
- ensure replace-tokens is called after generating .env file
- update DB_HOST to use postgres-container and correct DB_PORT to 5432
- remove TOOL1_API_BASE_URL and redundant token replacement commands
- update apiBaseUrl to use local development URL
- remove sanitizeResponse from assets to prevent maximum call stack size exceeded error
- stop backend if DB connection fails
- update default task to include generate-env and correct database name casing
- update JWT_SECRET and SESSION_SECRET to use placeholders for consistency
- remove secret discovery command from pre-commit hook
- update OAUTH2_BASE_URL and TOOL1_API_BASE_URL for correct API endpoints
- update import paths to include file js extensions for consistency
- add types in devDependencies
- update migrations path to use dynamic environment configuration
- update pre-commit hook to include secret discovery and improve Docker command for secrets scanning
- snyk code errors in PR
- remove quotes from JWT_SECRET, TOOL1-JWT-SECRET, and SESSION-SECRET for consistency
- correct formatting of OAUTH2 environment variables
- correct SESSION_SECRET key format and ensure consistency
- remove json file type from frontend linting configuration
- update DataLayer model and services to use correct types for configuration and scope
- fix duplicated code asset
- fix duplicated code
- remove json files types from lint-staged configuration
- add tsconfig-tests.json and update .eslintignore
- lint and tests errors
- fix lint
- sanitize response to avoid XSS vulnerability
- fix backend XSS vulnerability
- update lint-staged configuration to run related tests for frontend and backend
- correct data-test-id attribute to data-testid at PVSnackbar
- remove commented out code
- restrict required roles at Sidebar
- standardize Dockerfile syntax for builder stage
- update parserOptions project paths in .eslintrc.yml
- fix linter errors
- fix errors in cookies policy controller
- update filter visibility logic in getShowUI
- PVAutocomplete checkbox implementation
- fix Makefile to run project with Docker
- fix imports to build backend application adding file extension
- add delete success message to locale files
- fix security hotspots migrations
- fix duplicated code in providers
- return roles into user when getUser
- This assertion is unnecessary... #15752
- update volume path in docker-compose and add to .gitignore #13146

## refactor
- refactor updateDatalayerService to reduce cognitive complexity
- streamline tokens replacement process and remove unused parameters
- split migration
- move non-root user addition to production stage
- refactor PVDataSelect and PVAutocomplete
- add CRUD_ACTION_TYPE in crudReducer

## feat
- update installation instructions to use make for generating .env file
- update updateMunicipality to clear dataSources when an empty array is provided
- update MunicipalitiesForm with confirmation dialog for data source changes
- separate pg user for the tool
- refactor route registration into separate registerRoutes function
- refactor error handling in index.ts to reduce cognitive complexity
- implement asset response mapping and restore sanitizeResponse usage
- add unit tests for sanitizeResponse function
- base64
- add volume mounts for frontend config
- add roles to MOCK_USER and test user in ActiveSession tests
- add build steps in quality checks
- implement delete data layer functionality with API documentation and tests
- rename API route
- improve error handling in useValidateUnique hook and tests
- REST API implementation: find municipality by name
- add controller and route test
- add replace-tokens target for automated token replacement in local environment
- use global variables in config files for automated or production-time substitution
- modify dataLayer unit tests to add transaction
- better coverage
- add fields and deleted
- implement REST API - update DataLayer
- add asset test and fix datasource and municipality test
- update AccountMenu component
- add .js extension to all DataLayer imports
- Add Municipalities on frontend
- int: api url parametrization
- crud asset
- add CrudView component and update DataSources page
- update PVDataSelect to use ApiService from context
- implement dataLayer backend unit test
- add lint-staged configuration for pre-commit checks
- implement REST API - list dataLayers
- implement REST API - get dataLayer by id
- implement role-based rendering for sidebar items
- change docker image to nginxinc/nginx-unprivileged
- update postgres volume to use named volume
- add models and create BBDD assets
- fix datasourceroute test
- Create DataLayer rest api implementation
- clean up IDE configuration files
- Clean replace-tokens script on make file. Delete unused replace-tokens files and change the Readme to use Makefile
- clean dist/index.js file exists check in Backend/Dockerfile
- change API_URL const by config.apiBaseUrl
- add env_file to backend docker to use .env variables
- change test scripts on makefile to run tests instead of coverage. Create clean scripts to delete node_modules
- add --watch on backend tests to avoid user control on cmd
- add configuration using setup.json
- remove unused DataService component
- modify PVAutocomplete to show chips outside
- clean up unused eslint rules
- change backend local url to production url
- add datasource name unique validation
- implement PVAutocomplete and PVDataSelect with react hook form
- int environment - update ingress annotations
- int environment - update frontend service port
- int environment - replace values on backend dockerfile
- int environment - fix replace tokens pattern
- int environment - replace values on backend dockerfile
- clear unused db_database on .env.example
- Add test folders on gitignore
- change default make task
- int environment - fix create storage secret
- int environment - add env DB_DIALECT to backend
- update dev in package json
- update api documentation
- fix DataSources lint error
- fix lint errors
- simplify getListAct logic and update tests
- int environment - add env DB_DIALECT to backend
- int environment - fix statefulSet yaml
- int environment - add envFrom to backend
- int environment - fix configMap
- int environment - fix dockerfile .env copy
- int environment - deploy parametrization
- add env configuration on .env.example file
- clear unused script on package.json
- add  ApiServiceContext
- add i18n sync check and pre-commit hook
- update package.json and remove duplicate docker-compose file
- Add token replacement script and configuration values
- add disableColumnMenu to table columns
- add update call and fix associations errors
- update list rendering
- implement PVDataSelect and PVAutocomplete
- add data-testid to Sidebar
- update PVSnackbar component
- copy .env.example to .env before run test on pipeline
- add search with filters
- :memo: update contributors, package.json and README.md
- add unit tests for updateDataSource controller and route
- rest api implementation - update dataSource
- add specific exclusions for code duplication in migrations
- delete commented out code
- implement new datasources endpoint getDataSource by name
- remove duplicated lines at schemas #15752
- merge P&V-DAT-01
- streamline foreign key constraint definitions #15752
- add jwt secret
- Change routes test
- Permissions control api calls
- :memo: add changelog
- deploy for INT environment - fix services name
- deploy for INT environment - add config and ingress tasks
- deploy for INT environment - fix tag names
- deploy for INT environment - reorder tasks
- deploy for INT environment
- add Makefile with front/back tests and API doc generation
- deploy for INT environment - add toolbox tf parameters
- deploy for INT environment - add acr-secret creation
- deploy for INT environment - remove apply pvc file task
- deploy for INT environment - move deploy files
- deploy for INT environment
- build and push for INT environment
- add Docker support with Dockerfiles and docker-compose #13148

## PR Merge
- feat(docs): update installation instructions to use make for generating .env...- Datalayer backend- P&V Deploy- Add Municipalities- fix: update import paths to include file js extensions for consistency- fix: add types in devdependencies- merge SEC03 into main- Add Municipalities tests and update documentation in Readme- fix: remove json files types from lint-staged configuration- Merge main into MUN02- Add Municipalities in frontend- Fix linter/eslint erros & tsconfig files- Add and update tests for Data Source- P&V Add DataSources- Dockerized Build & Azure Infra Updates- PVDataSelect (generic component with data access)- merge MUN02 to main- fix(locales): add delete success message to locale files- Fix the readme.md file- merger Filter-data into main- Add Data Source Automated tests- fix (CI): fix sonarqube issues- docs(global): :memo: add changelog


# Changelog from D03.04.May to D03.04.Jun
 
## fix
- fix backend build
- enhance error handling for response body in FetchApiService
- :bug: fix sbom generation from all the project
- PVDataGrid component
- correct import path for SecurityConfiguration model
- delete migration file
- fix test municipality routes
- fix test
- fix lint
- fix Hardcoded Secret in baseAuthProvider test
- update log message for uuid-ossp extension creation to English

## refactor
- remove unused authentication service functions
- change timestamps table municipality_datasource
- change timestamps table municipality_datasource
- remove debug logging and unused role extraction in callback function
- update migration files to remove and recreate security and source types
- use generic dialog PVDialog
- initialize models and refactor insert and get municipalities
- remove obsolete migration files for cookies and dummy tables
- separate migrations into individuals files
- enhance error handling and UI with improved messaging and redirect functionality
- update CookiePolicy model to support multiple cookie IDs and adjust related functions
- update cookie policy handling to support multiple policies and adjust schema accordingly
- replace getLoginUrl with redirectToLogin for improved login handling and avoid open redirect vulnerability
- remove test for UnauthorizedError handling
- remove unused UnauthorizedError import and related error handling
- remove commented-out code and unused attributes  from CookiePolicy
- refactor auth service test to pass coverage
- refactor auth service test to pass coverage
- modifying auth service test to pass sonar specifications
- remove commented-out code
- remove OAuth2 plugin and related references from the project
- improve error handling in useAuth hook for token refresh and navigation
- implement refresh token logic in auth provider and update related hooks
- support multiple identity providers and streamline OAuth2 configuration

## feat
- update Formbutton save style
- add  breadcrumb for create/edit DataSources
- update page title
- generic Snackbar alert
- :bug: correct coverage report generation for backend and frontend in SonarQube
- add delete functionality to DataSources and PVActionsMenu
- implement generic Accordion
- modifying DataSourceForm test
- enhance DataSourceForm with placeholders and accordion layout for better user experience
- add update to Datasources
- update useList hook
- add SecurityConfiguration model and update imports
- update DataSources component
- implement useCreate hook and associated API service methods
- update DataSources component
- pull branch
- Datasource endpoints Get, GetAll, Create and Delete
- update datasources
- Delete municipality + test
- update datasources
- add form components
- test for municipalities
- add NoRecords component
- change postgres-container port to 5432
- generate cookies at the migration if they don-�t exist
- Started filters components
- update @fastify/jwt dependency
- Add new frontend dependencies
- List all municipalities and get by id
- update fastify version
- Started data access components
- municipality insertion
- Add the failOnQualityGate to the Qualitycheck pipeline
- merge branch main
- add datasource management routes and controller with schema validation
- manage keyboard navigation
- implementing LogoutDialog test
- fix SBOM artifact publishing by correcting output path
- add a11y and data-testid to Toolbar component
- add unit tests for authentication service
- update useAuth tests to match updated hook logic
- implement auth backend tests
- start DataSources
- add PageHeader component
- add Breadcrumb component
- add Breadcrumb context
- update package versions and format workspace dependencies
- add uuid-ossp extension creation in database setup
- frontend test implementation
- lot5 repo sync pipeline
- api get and unit test implementation
- Integration and unit tests implementation
- Rest api implementation for cookie policy

## PR Merge
- Datasources: Create, List, ListAll and Delete- ci(backend): :bug: correct coverage report generation for backend and fronten...- Add contract test for Login- Create tests for Login and Logout- fix(global): :bug: fix sbom generation from all the project- Split migrations into individual files- Create, gets and delete municipalities- refactor(dialogs): use generic dialog PVDialog- Initialise Test Automation- Generate cookies automatically- Login- add pv front end dependencias- Add the failOnQualityGate to the Qualitycheck pipeline- Cookies Policy- feat: add uuid-ossp extension creation in database setup- CI(QA): lot5 repo sync pipeline- Fix snyk code report  errors- Modifying Frontend Structure- Add changelog


# Changelog from D03.04.Apr to D03.04.May
 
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








