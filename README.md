<p align="center">
  <a href="" rel="noopener">
 <img width="200px" height="200px" src="https://i.imgur.com/6wj0hh6.jpg" alt="Project logo"></a>
</p>

<h3 align="center">EU LDT Play & Visualise</h3>

<div align="center">

  [![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-2.1-4baaaa.svg)](./CODE_OF_CONDUCT.md)
  [![License](https://img.shields.io/badge/license-EUPL_1.2-blue.svg)](./LICENSE)

</div>

---

<p align="center"> <i>EU LDT Play & Visualise is designed to visualise urban digital twins of European cities and communities.</i>
    <br>
</p>

## 📝 Table of Contents
- [About](#about)
  - [Concepts](#concepts)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installing](#installing)
- [Running the Tests](#running-the-tests)
  - [Coding Style Check](#coding-style-check)
  - [L0 and L1 Tests](#l0-and-l1-tests)
  - [Sensitive Information Check](#sensitive-information-check)
  - [Setup playwright](#setup-playwright)
  - [L2 and L3 Tests](#l2-and-l3-tests)
  - [Accessibility Tests](#accessibility-tests)
- [Usage](#usage)
- [Deployment](#deployment)
- [Integration](#integration)
- [Built Using](#built-using)
- [Authors](#authors)
- [Acknowledgements](#acknowledgements)

## 🧐 About <a name = "about"></a>
The **EU LDT Play & Visualise** integrates information from various tools within the **EU LDT Toolbox** into layers that can be displayed on a map. This enables city technicians to visualise combinations of different data sources, compare and contrast various scenarios for a use case, delve into the results of a specific simulation, or monitor data from sensors in near real-time.

### Concepts
#### **Municipalities**
Municipalities are tenant-like entities managed by the EU LDT Identity Management system. They group and compartmentalise user access to different data sources, data layers, plots, and maps. They also define the geospatial boundaries for map visualisations.

#### **Users**
Users are external entities managed by the EU LDT Identity Management system and are used for:
- **Authorisation**: Determining the municipalities and roles associated with a user to restrict actions on resources.
- **Lineage**: Tracking the owner of each resource and the users involved in changes for auditing purposes.
- **UI Customisation**: Adapting the tool's interface to the user's locale and preferences.

#### **Data Sources**
Data sources represent connections from which the tool can obtain geospatial data for creating data layers. The types of data sources are:
- **EU LDT Data Platform**: Enables the tool to retrieve data from sensors, databases, and data spaces configured with the EU LDT Toolbox.
- **EU LDT Use Cases & Scenarios**: Allows the tool to discover and receive data from scenarios and experiments created with the EU LDT Toolbox.
- **External**: Enables connections to other data sources via their APIs.

#### **Data Layers**
Data layers represent types of geospatial data accessible to the tool, which users can configure for map visualisations. The types of layers are:
- **Base Data Layers**: Used to display cartographic data as the background of a map visualisation.
- **Static Data Layers**: Represent immutable data sets added to a map visualisation, requiring manual updates.
- **Scheduled Data Layers**: Represent mutable data sets added to a map visualisation, with the tool checking for periodic updates.
- **Scenario Data Layers**: Represent data sets for a use case’s scenario and its simulation results.
- **Real-Time Data Layers**: Represent data sets that require near real-time updates.

Each layer must have one of the following scopes:
- **Private**: Visible and usable only by the user who created it and their maps.
- **Municipality**: Visible and usable only by users within the municipality and their maps.
- **Universal**: Visible and usable by all users of the tool.

#### **Plots**
Plots are visual representations of analytical data associated with data layers, configurable for display on a dashboard within a map visualisation or report. The types of plots are:
- **Element-Type Plot**: Associated with a geospatial element type with unique instance identifiers in any data layer, filtering information by the element’s unique identifier and displayed upon user interaction.
- **Layer-Type Plot**: Associated with a data layer and displayed as part of the map dashboard or reports.
- **Scenario-Type Plot**: Associated with a scenario data layer, grouping simulation data for display in the map dashboard or reports.

The scope of each plot matches the scope of its associated data layer.

#### **Maps**
Maps are sets of data layers and their associated plots, configured to appear as a cohesive whole, which can be rendered for export or visualised in 2D or 3D.

Each map must have one of the following scopes:
- **Private**: Visible only to the user who created it and their associated plots.
- **Restricted**: Visible to users within the municipality, but images cannot be exported.
- **Public**: Visible to users within the municipality, with images exportable.

#### **Reports**
Reports are configurable written summaries of key information from a map.

The scope of each report matches the scope of its associated map.

## 🏁 Getting Started <a name = "getting-started"></a>
These instructions will help you set up the project on your local machine for development and testing. See [Deployment](#deployment) for notes on deploying the project in a production environment.

### Prerequisites

You will need the following installed:
- Node.js >= v22.14.0 (LTS)
- Git
- Docker

### Installing

1. Clone the repository to download the source code.

2. Generate `.env` file in the root directory of the backend project and configure the environment variables:

```sh
make generate-env
```

3. Install the dependences of all components.

```sh
make init
```

4. Run application.

```sh
make build-all
```

7. Open a browser and go to [http://localhost:8080](http://localhost:8080).

## 🚀 Developer mode <a name = "devmode"></a>

To work in developer mode, follow these steps:

1. Change the environment variables in `backend/.env`:
  ```env
  FRONTEND_URL=http://localhost:5173
  DB_HOST=localhost
  DB_PORT=5433
  ```

2. Stop any running Docker deployment:
  ```sh
  docker compose down
  ```

3. Start only the PostgreSQL database:
  ```sh
  docker compose up -d postgres
  ```

4. In different terminals, run:
  - In the `backend` folder:
    ```sh
    npm run dev
    ```
  - In the `frontend` folder:
    ```sh
    npm run dev
    ```

5. Open your browser and go to: [http://localhost:5173](http://localhost:5173)

## 🌐 Setup for accessing from another device on Local Network <a name="network-access"></a>

To access the application from another device on the same local network, follow these steps. All actions described below must be performed **on the host machine where the project is installed**.

1.  **Obtain your local IP address**
    This is the address all devices will use to connect.

    -   **Windows:**
        -   Open a terminal and run: `ipconfig`
        -   Look for the `IPv4 Address` (e.g., `192.168.1.11`).
    -   **Linux/macOS:**
        -   Open a terminal and run: `hostname -I` or `ifconfig`.
        -   Identify your local IP address (e.g., `192.168.1.11`).

    > For the following steps, replace `192.168.1.11` with the actual IP address of your host machine.

2.  **Configure the frontend for network communication**
    This step tells the frontend where to find the API on the local network.

    -   Create a file at `frontend/public/setup.local.json` with the following content:
      ```json
      {
        "apiBaseUrl": "http://192.168.1.11:3000/api"
      }
      ```

3.  **Adjust the backend environment variables**
    This ensures the backend listens for requests from the correct network URLs.

    -   Edit the `backend/.env` file and set the following variables:
      ```env
      OAUTH2_CALLBACK_URL=http://192.168.1.11:3000/api/auth/callback
      FRONTEND_URL=http://192.168.1.11:5173
      DB_HOST=192.168.1.11
      ENABLE_INSECURE_COOKIE=true
      # COOKIE_DOMAIN=COMMENTED OUT OR REMOVED
      ```

      **Important**: Make sure the COOKIE_DOMAIN variable is commented out or removed

4.  **Run the application in developer mode**
    With all configurations in place on your host machine, start the application.

    -   Stop any previous Docker deployment: `docker compose down`.
    -   Start only the database: `docker compose up -d postgres`.
    -   In separate terminals, run the backend (`npm run dev` in the `backend` folder) and the frontend (`npm run dev` in the `frontend` folder) as described in the [Developer mode](#devmode) section.

5.  **Verify the setup on the host machine**
    Before trying another device, confirm the configuration works locally using the IP address.

    -   On the **host machine**, open a browser and navigate to `http://192.168.1.11:5173` (using your actual IP address, not `localhost`).
    - The application should load and be fully functional.
    -   **Troubleshooting:**
        - If the login fails with something like an "Invalid redirect URI" error, an admin must configure the 'Valid redirect URIs' in your Identity Manager client adding an entry matching the host IP, such as http://192.168.1.11* or a wildcard pattern like http://192.168.*. Without this setting, the authentication process will fail.
        - If you experience other login issues, first try using your browser's incognito/private mode.
        - If doesn't work, review the previous configuration steps.

6.  **Access from other devices**
    -   On any device connected to the same local network, open a browser and navigate to `http://192.168.1.11:5173`.
    -   **Troubleshooting:**
        -   If you experience login issues, try using your browser's incognito/private mode.
        -   If you cannot connect, ensure the firewall on the host machine allows incoming connections to ports `5173` and `3000`.
        -   Confirm that both the host machine and the client device are on the same network segment.

## 🔧 Running the tests <a name = "tests"></a>

### Coding style check

Run deployable-wise linter checks:

```sh
make lint
```

### L0 and L1 tests

Run deployable-wise unit and integration tests:

```sh
make tests
```

### Sensitive information check

Run tool-wise sensitive information checks:

```sh
make secret-discovery
```

### Setup playwright
Install Playwright for L2 L3 tests:

```sh
npx playwright install
```

### Environment Variables for Testing
Before running the acceptance tests, you need to set up the following environment variables in a `.env` file in the `tests/acceptance` directory:

#### Authentication Credentials
These variables are used for authentication in the tests:

```sh
# User credentials for different roles
TOOL1_USER=your_user_password
TOOL1_ADMIN=your_admin_password
TOOL1_TECHNICIAN=your_technician_password
TOOL6_USER=your_tool6_user_password
```

#### Application URLs
These variables are used to specify the URLs for the application:

```sh
# API and frontend URLs
API_URL=http://localhost:3000/
HOME_URL=http://localhost:8080/
```

Example `.env` file:
```sh
TOOL1_USER=11111111
TOOL1_ADMIN=2222222*_
TOOL1_TECHNICIAN=3333333
TOOL6_USER=4444444

API_URL=http://localhost:3000/
HOME_URL=http://localhost:8080/
```

### L2 and L3 tests
Run tool-wise acceptance, contract, and accessibility specifications

```sh
make acceptance-tests
make contract-tests
make accessibility-tests
```

#### Using Makefile for Acceptance Tests

You can run acceptance tests using the Makefile with the following command:

```sh
make acceptance-tests
```

This will run the acceptance tests in all configured browsers (chromium, firefox, msedge, webkit). The tests will be executed sequentially for each browser.

If you want to run a specific feature file, you can use:

```sh
ACCEPTANCE_FEATURE=features/your-feature-file.feature make one-feature-acceptance-tests
```

#### Using Makefile for Contract Tests

Contract tests are acceptance tests tagged with `@contract`. You can run them using the Makefile with:

```sh
make contract-tests
```

This will run only the tests tagged with `@contract` using the chromium browser configuration.

### Accessibility tests
Accessibility tests are integrated into the acceptance tests and are automatically run for test scenarios tagged with `@axe`. These tests use the AxeBuilder from "@axe-core/playwright" to check for WCAG 2.0, 2.1, and 2.2 compliance at levels A, AA.

You can run accessibility tests as part of the acceptance tests using:

```sh
make acceptance-tests
```

Or you can run specific accessibility tests by running acceptance tests for features that include scenarios tagged with `@axe`.

You can also run deployable-wise accessibility tests directly:

```sh
make accessibility-tests
```

## 🎈 Usage <a name="usage"></a>
See the [user's manual]() for the detailed documentation on how to use this tool either as an adminstrator or as a user.

## 🚀 Deployment <a name = "deployment"></a>
See the [installation manual]() for the detailed documentation on how to securely deploy this tool on production environment to provide service to one or more municipalities.

## 🧩 Integration <a name = "integration"></a>
See the [developer's manual]() for the detailed documentation on how to develop integrations between this tool and other systems.

## ⛏️ Built Using <a name = "built_using"></a>
- [Node.js](https://nodejs.org/) - Server Environment
- [Fastify](https://fastify.dev/) - Server Framework
- [PostgreSQL](https://www.postgresql.org/) - Database
- [React](https://react.dev/) - Web Framework
- [MapLibreGL.js](https://maplibre.org/) - Mapping library
- [Babylon.js](https://www.babylonjs.com/) - Web 3D rendering engine
- [Vite](https://vite.dev/) - Build tool

## ✍️ Authors <a name = "authors"></a>
Thanks to the [NUNSYS](https://en.nunsys.com/) employees that did the initial contributions to this proyect:

- [Adriel García Díaz \<adriel.garcia@nunsys.com\>](https://www.linkedin.com/in/adriel-garcía-díaz-65747318b/)
- [Alonso Gragera Aguaza \<alonso.gragera@nunsys.com\>](https://www.linkedin.com/in/ellyster/)
- [Diego Urseira Alvarez \<a2508@inycom.es\>](https://www.linkedin.com/in/diego-urseira-alvarez-b5bba91b6/)
- [Elena Mengual Mesa  \<elena.menugal@nunsys.com\>](https://www.linkedin.com/in/elena-mengual-mesa-845836ba/)
- [Fernando Navarro Paez \<fernando.navarro@nunsys.com\>](https://www.linkedin.com/in/fernandonavarropaez/)
- [Jennifer Denise Cherini \<jennifer.denise@nunsys.com\>](https://www.linkedin.com/in/jennifercherini/)
- [Laura Podkoritnik \<laura.podkoritnik@nunsys.com\>](https://www.linkedin.com/in/laura-podkoritnik//)
- [Luís Avilés Carrión \<luis.aviles@nunsys.com\>](https://www.linkedin.com/in/luis-aviles-288557292/)
- [Ruben Ascaso Laliena\<ruben.ascaso@inycom.es\>](https://www.linkedin.com/in/rub%C3%A9n-ascaso-laliena-4212186a/)
- [Sara Granados Rojas \<sara.granados@nunsys.com\>](https://www.linkedin.com/in/saragranados/)
- [Victor Ruiperez Oya \<victor.ruiperez@nunsys.com\>](https://www.linkedin.com/in/victor-joaquin-ruiperez-oya-6b234252/)

See also the full list of [contributors](.\CONTRIBUTORS.md) who participated in this project.

## 🎉 Acknowledgements <a name = "acknowledgement"></a>
We want to recognize the work of the open source technologies, libraries, tools, and frameworks that we depend on, as declared on our [Software Bill of Materials](.\CREDITS.pdf).

This proyect has been financed as part of the [“Development of the Local Digital Twins (LDT) toolbox for Advancing the transformation of Smart Communities”](https://ted.europa.eu/en/notice/-/detail/438605-2023) tender by the European Union.
