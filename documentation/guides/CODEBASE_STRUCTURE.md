This proyect codebase follows a [monorepo](https://monorepo.tools/) apprach with the following folder and file structure:

```
🗄️ EU LDT Play & Visualise 
│── 📂 documentation/                               # Documentation as Code  
│   ├── 📂 architecture/                            # Architecture decision regords (ADR)  
│   │   ├── ☁️ 0001-record-achitecture-decisions.md # First architecture  
│   │   └── ...  
│   │  
│   └── 📂 guides/                                  # Guidelines  
│       │── ⬇️ CODEBASE_STRUCTURE.md                # Documentation regarding the structure of the project (YOU ARE HERE!)  
│       │── ⬇️ CODING_GUIDELINES.md                 # Documentation regarding the code conventions of the project  
│       └── ...  
│  
│── 📂 CICD/                                        # CI/CD pipelines  
│   ├── 🏗️ build.yml                                # CI pipeline (build steps)  
│   └── 🏗️ deploy.yml                               # CD pipeline (deploy steps)  
│  
│── 📂 infrastructure/                              # Infrastructure as Code  
│   ├── 📂 environments/                            # Environments to deploy  
│   │   ├── ☁️ development.tfvars                   # Development environment variables  
│   │   ├── ☁️ integration.tfvars                   # Automated testing environment variables  
│   │   └── ☁️ staging.tfvars                       # Manual testing environment variables  
│   │  
│   ├── ☁️ global.tf                                # Terraform backend, provider configuration, and global resources  
│   ├── ☁️ frontend.tf                              # Frontend-specific resources  
│   ├── ☁️ backend.tf                               # Backend-specific resources  
│   └── ☁️ variables.tf                             # Variable declarations (different values depending of the environment)  
│  
│── 📂 frontend/                                    # Frontend application  
│   ├── 📂 public/                                  # Static files of the application  
│   │   └── 📂 assets/                              # Asset files  
│   │       └── 📂 icons/                           # Icons  
│   │           └── 🖼️ favicon.ico                  # Web favicon  
│   │  
│   ├── 📂 src/                                     # Source code of the frontend application  
│   │   ├── 📂 assets/                              # Asset files  
│   │   │   ├── 📂 images/                          # Images  
│   │   │   │   ├── 🖼️ logo.png                     # Tool logo  
│   │   │   │   └── ...  
│   │   │   │  
│   │   │   ├── 📂 locales/                         # I18n localizations  
│   │   │   │   ├── 🌐 de-de.json                   # Localization file for German
│   │   │   │   ├── 🌐 en-uk.json                   # Localization file for English  
│   │   │   │   ├── 🌐 es-es.json                   # Localization file for Spanish  
│   │   │   │   └── 🌐 fr-fr.json                   # Localization file for French  
│   │   │   │  
│   │   │   └── 📂 styles/                          # Sass style sheets  
│   │   │       ├── 🎨 App.sass                     # Style sheet for the App component  
│   │   │       ├── 🎨 index.sass                   # Style sheet for the index  
│   │   │       └── ...  
│   │   │  
│   │   ├── 📂 components/                          # React components 
│   │   │   ├── 🎨 App.tsx                          # App component 
│   │   │   └── ...  
│   │   │  
│   │   └── index.tsx                               # Index configuration and start  
│   ├── index.html                                  # Base html frame (entry point of the frontend)  
│   │  
│   ├── 📂 tests/                                   # Tests that only require to build the frontend application to be runned (L0-L1)  
│   │   ├── 📂 unit/                                # Unit tests (both sociable and solitary) - Verify that each individual module works correctly  
│   │   │   ├── 📂 components/                      # Unit tests related to React components  
│   │   │   │   ├── 🧪 App.test.tsx                 # Unit tests for the App component  
│   │   │   │   └── ...  
│   │   │   └── ...  
│   │   │ 
│   │   └── 📂 integration/                         # Integration tests - Verify that each integration boundary works as expected  
│   │       ├── 🧪 identity.test.ts                 # Verify the integration between the backend and the EU LDT Identity Management (protocol level errors), using a stub  
│   │       └── 🧪 storage.test.ts                  # Verify the integration between our data mapper and the file storage (format errors), using the local disk; and (protocol level errors), using  a stub  
│   │   
│   ├── ⛔ .dockerignore                            # Files to ignore when creating the frontend docker image  
│   ├── ⚙️ .eslintrc.yml                            # Frontend ESLint configuration  
│   ├── ⚙️ .prettierrc                              # Frontend Prettier configuration  
│   ├── 🐳 dockerfile                               # Containerization of the frontend  
│   ├── 📦 package.json                             # Frontend information, dependencies, and scripts  
│   └── ⚙️ tsconfig.json                            # Frontend TypeScript configuration  
│  
│── 📂 backend/                                     # Backend service  
│   ├── 📂 src/                                     # Source code of the backend service  
│   │   ├── 📄 app.ts                               # Backend service configuration and intialization  
│   │   ├── 📂 config/                              # Source code for the different configurations  
│   │   │   ├── 📄 config.ts                        # General configuration  
│   │   │   ├── 📄 logger.ts                        # Logger-specific configuration  
│   │   │   └── ...  
│   │   │  
│   │   ├── 📂 controllers/                         # Source code for the different controllers  
│   │   │   ├── 📄 health.controller.ts             # Controller for the healthcheck's requests  
│   │   │   ├── 📄 map.controller.ts                # Controller for the map's requests  
│   │   │   └── ...  
│   │   │  
│   │   ├── 📂 middlewares/                         # Source code for the different middlewares  
│   │   │   ├── 📄 authentication.ts                # Middleware for authentication  
│   │   │   ├── 📄 error-handler.ts                 # Middleware for handling the errors  
│   │   │   └── ...  
│   │   │  
│   │   ├── 📂 migrations/                          # Source code for the different migrations  
│   │   │   ├── 📜 20250214125430-initial-setup.cjs # Initial migration (2025/02/14 12:54:30)  
│   │   │   └── ...  
│   │   │  
│   │   ├── 📂 models/                              # Source code for the different models  
│   │   │   ├── 📄 map.model.ts                     # Model for the map's entity  
│   │   │   └── ...  
│   │   │  
│   │   ├── 📂 routes/                              # Source code for the different routers  
│   │   │   ├── 📄 health.route.ts                  # Routes for the healthcheck's endpoints  
│   │   │   ├── 📄 map.route.ts                     # Routes for the map's endpoints  
│   │   │   └── ...  
│   │   │  
│   │   ├── 📄 server.ts                            # Server configuration and start (entry point of the backend)  
│   │   ├── 📂 services/                            # Source code for the different services  
│   │   │   ├── 📄 health.service.ts                # Service for the healthcheck's business logic 
│   │   │   ├── 📄 map.service.ts                   # Service for the map's business logic  
│   │   │   └── ...  
│   │   │  
│   │   └── 📂 validation/                          # Source code for the different validations  
│   │       ├── 📄 map-request.schema.ts            # Validations against the map's request schema  
│   │       └── ...  
│   │  
│   ├── 📂 tests/                                   # Tests that only require to build the backend service to be runned (L0-L1)  
│   │   ├── 📂 fixtures/                            # Fixures for shared data  
│   │   │   ├── 🗃️ tokens.json                      # Example data for JWT tokens  
│   │   │   ├── 🗃️ maps.json                        # Example data for maps  
│   │   │   └── ...  
│   │   │  
│   │   ├── 📂 unit/                                # Unit tests (both sociable and solitary) - Verify that each individual module works correctly  
│   │   │   ├── 📂 config/                          # Unit tests for the different configurations  
│   │   │   │   ├── 🧪 config.test.ts               # Unit tests for the configuration  
│   │   │   │   ├── 🧪 logger.test.ts               # Unit tests for the logger  
│   │   │   │   └── ...  
│   │   │   │  
│   │   │   ├── 📂 controllers/                     # Unit tests for the different controllers  
│   │   │   │   ├── 🧪 health.controller.test.ts    # Unit tests for the controller of healthcheck  
│   │   │   │   ├── 🧪 map.controller.test.ts       # Unit tests for the controller of maps  
│   │   │   │   └── ...  
│   │   │   │  
│   │   │   ├── 📂 middlewares/                     # Unit tests for the different middlewares  
│   │   │   │   ├── 🧪 authentication.test.ts       # Unit tests for the middleware of authentication  
│   │   │   │   ├── 🧪 error-handler.test.ts        # Unit tests for the middleware of error handling  
│   │   │   │   └── ...  
│   │   │   │  
│   │   │   ├── 📂 models/                          # Unit tests for the different models  
│   │   │   │   ├── 🧪 map.model.test.ts            # Unit tests for the model/repository of maps  
│   │   │   │   └── ...  
│   │   │   │  
│   │   │   ├── 📂 routes/                          # Unit tests for the different routers  
│   │   │   │   ├── 🧪 health.route.test.ts         # Unit tests for the router of healthcheck  
│   │   │   │   ├── 🧪 map.route.test.ts            # Unit tests for the router of maps  
│   │   │   │   └── ...  
│   │   │   │  
│   │   │   ├── 📂 services/                        # Unit tests for the different services  
│   │   │   │   ├── 🧪 health.service.test.ts       # Unit tests for the service of healthcheck  
│   │   │   │   ├── 🧪 map.route.test.ts            # Unit tests for the routes of maps  
│   │   │   │   └── ...  
│   │   │   └── ...  
│   │   │  
│   │   └── 📂 integration/                         # Integration tests - Verify that each integration boundary works as expected  
│   │       ├── 🧪 dataPlatform.test.ts             # Verify the integration between the backend and the EU LDT Data Platform (protocol level errors), using a stub  
│   │       ├── 🧪 useCases.test.ts                 # Verify the integration between the backend and the EU LDT Use Cases & Scenarios (protocol level errors), using  a stub  
│   │       ├── 🧪 postgresql.test.ts               # Verify the integration between our data mapper and the PostgreSQL database (schema errors), using an in-memory database; and (protocol level errors), using  a stub  
│   │       └── 🧪 storage.test.ts                  # Verify the integration between our data mapper and the file storage (format errors), using the local disk; and (protocol level errors), using  a stub  
│   │  
│   ├── ⛔ .dockerignore                            # Files to ignore when creating the backend docker image  
│   ├── ⚙️ .eslintrc.yml                            # Backend ESLint configuration  
│   ├── ⚙️ .prettierrc                              # Backend Prettier configuration  
│   ├── 🐳 dockerfile                               # Containerization of the backend  
│   ├── 📦 package.json                             # Backend information, dependencies, and scripts  
│   └── ⚙️ tsconfig.json                            # Backend TypeScript configuration  
│
│── 📂 tests/                                       # Tests that require the tool or the full toolbox to be deployed to be runned (L2-L3)  
│   ├── 📂 acceptance/                              # Automated acceptance tests  
│   │   ├── 🧪 P&V-USE01.spec.ts                    # Acceptance test for the user story \[P&V-USE01\] User login  
│   │   ├── 🧪 P&V-USE02.spec.ts                    # Acceptance test for the user story \[P&V-USE02\] User logout  
│   │   └── ...  
│   │  
│   ├── 📂 contract/                                # Automated contract tests  
│   │   ├── 🧪 integrated.spec.ts                   # Consumer-driven contract test from the EU LDT Integrated Environment integration  
│   │   └── 🧪 participate.spec.ts                  # Consumer-driven contract test from the EU LDT Participate integration  
│   │  
│   └── 📂 performance/                             # Automated performance tests  
│       ├── 🧪 load_tests.spec.py                   # Performance tests to evaluate the tool ability to handle the expected amount of traffic  
│       ├── 🧪 volume_tests.spec.py                 # Performance tests to evaluate the tool ability to handle larges amounts of data, including stored data  
│       ├── 🧪 spike_tests.spec.py                  # Performance tests to evaluate the tool ability to handle sudden spikes/peaks in traffic  
│       ├── 🧪 endurace_tests.spec.py               # Performance tests to detect possible gradual service degradation, such as memory leaks  
│       ├── 🧪 stress_tests.spec.py                 # Performance tests to evaluate the tool maximum serviceable load and detect the tool bottleneck  
│       └── 🧪 scalability_tests.spec.py            # Performance tests to evalutate how aditional resources translate into additional serviceable capacity  
│  
├── ⛔ .gitignore                                   # Files to ignore when commiting to the repository  
│── 🕓 CHANGELOG.md                                 # Documentation regarding the changes included in each realease  
│── ⬇️ CODE_OF_CONDUCT.md                           # Documentation regarding the rules of the open source community  
│── ⬇️ CONTRIBUTING.md                              # Documentation regarding the how to contribute to the project  
│── ⬇️ CONTRIBUTORS.md                              # Documentation regarding the people that have contributed to the project  
│── 🧱 CREDITS.pdf                                  # Software Bill of Materials (SBoM)  
│── 🔑 LICENSE                                      # License of the project  
│── 🐳 docker-compose.yml                           # Monorepo container orchestration  
├── 📦 package.json                                 # Monorepo information, dependencies, and scripts  
└── 🛈  README.md                                    # General introduction  
```