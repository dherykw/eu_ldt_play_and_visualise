<p align="center">
  <a href="" rel="noopener">
 <img width=200px height=200px src="https://i.imgur.com/6wj0hh6.jpg" alt="Project logo"></a>
</p>

<h3 align="center">EU LDT Play & Visualise</h3>

<div align="center">

  [![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-2.1-4baaaa.svg)](.\CODE_OF_CONDUCT.md)
  [![License](https://img.shields.io/badge/license-EUPL_1.2-blue.svg)](.\LICENSE)

</div>

---

<p align="center"> <i>The EU LDT Play & Visualise is designed to visualise urban digital twins of European cities and communities.</i>
    <br>
</p>

## 📝 Table of Contents
- 📝 [Table of Contents](#table-of-contents)
- 🧐 [About](#about)
  - [Concepts](#concepts)
- 🏁 [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installing](#installing)
- 🔧 [Running the tests](#running-the-tests)
  - [Coding style check](#coding-style-check)
  - [L0 and L1 tests](#l0-and-l1-tests)
  - [Sensitive information check](#sensitive-information-check)
  - [L2 and L3 tests](#l2-and-l3-tests)
  - [Accessibility tests](#accessibility-tests)
- 🎈 [Usage](#usage)
- 🚀 [Deployment](#deployment)
- 🧩 [Integration](#integration)
- ⛏️ [Built Using](#️built-using)
- ✍️ [Authors](#️authors)
- 🎉 [Acknowledgements](#acknowledgements)

## 🧐 About <a name = "about"></a>
The **EU LDT Play & Visualise** integrates information from the different tools of the **EU LDT Toolbox** into layers that can be represented on a map, allowing the city technicians to visualise combinations different data sources, compare and contrast different scenarios for a use case, drill-down on the results of a given simulation, or monitor the data provided by sensors in near-real time.

### Concepts
#### **Municipalities**
Municipalities are tenant-like shared entities with the EU LDT Identity Management that can group and compartmentalise the access of users to different data sources, data layers, plots, and maps. It also defines the geospatial boundaries of the map visualizations.

#### **Users**
Users are an external resource managed by the EU LDT Identity Management that are used for:
- **Authorization**: Knowing the municipalities and roles associated with a user, allow the tool to restrict the actions that a user can perform on the resources.
- **Lineage**: Knowing the user that is the owner of each resource, and the users involved in each of their changes for auditing purposes.
- **UI customization**: Knowing the locale and the preferences the users to customize the tool interface to their preferences.

#### **Data sources**
Data sources represent different types of connections from where the tool can obtain geospatial data that the user can use to create data layers. The different types of data sources are:
- **EU LDT Data Platform**: Allows the tool to obtain data from sensors, databases, data spaces configured with the EU LDT Toolbox.
- **EU LDT Use Cases & Scenarios**: Allows the tool to discover and receive data form the different scenarios and experiments created with the EU LDT Toolbox.
- **External**: Allows the tool to connect with other data sources using their APIs.

#### **Data layers**
Data layers represent different types of geospatial data that the tool has access to, and the user can configure to be displayed as part of a map visualization. The different types of layers are:
- **Base data layers**: This layer is used to represent cartographic data that will be used as the background of a map visualization.
- **Static data layers**: This layer is used to represent an immutable set of data to be added to a map visualization, requiring manual updates.
- **Scheduled data layers**: This layer is used to represent a mutable set of data to be added to a map visualization, requiring the tool to check for periodical updates.
- **Scenario data layers**: This layer is used to represent a set of data that represents a use case’s scenario and its simulation results.
- **Real-time data layers**: This layer is used to represent a set of data that is requires to be updated in near real-time.

Each layer must have one of the following scopes:
- **Private**: This layer can only be seen and used by the user that has created it and his maps.
- **Municipality**: This layer can only be seen and used by the users the municipality and their maps.
- **Universal**: This layer can be seen and used by all the users of the tool.

#### **Plots**
Plots are visual representations of analytical data associated to the data layers that user can configure to be displayed as part of a dashboard on a map visualization or a map report. The different types of plots are:
- **Element-type plot**: This plot can be associated to geospatial element type with unique instance identifiers in any data layer; so that information is filtered by the element’s instance unique identifier and presented when the user interacts with such instance. 
- **Layer-type plot**: This plot can be associated to a data layer and presented as part of the map dashboard or the map reports.
- **Scenario-type plot**: This plot can only be associated to a scenario data layer; so that information about that scenario simulations can be grouped in a single plot and presented as part of the map dashboard or the map reports.

The scope of each plot is the same as the scope of the data layer that they are associated with.

#### **Maps**
Maps are a set of data layers, and their associated plots configured to look like a consistent whole, which can be rendered to be exported or visualised in 2D or 3D.

Each map must have one of the following scopes:
- **Private**: This map and its associated plots can only be seen by the user that has created it.
- **Restricted**: This map and its associated plots can only be seen users of the municipality, but images of it cannot be exported.
- **Public**: This map and its associated plots can only be seen users of the municipality, but images of it can be exported.

#### **Reports**
Reports are a configurable written text version of the key information available in a map.

The scope of each report is the same as the scope of the map that they are associated with.


## 🏁 Getting Started <a name = "getting_started"></a>
These instructions will get you a copy of the project up and running on your local machine for development and testing purposes. See [deployment](#deployment) for notes on how to deploy the project on a live system.

### Prerequisites

You will need to have installed:
- Node.js >= v22.14.0 (LTS)
- Git
- Docker

### Installing

1. Download the source code by cloning the repository.
2. Create a `.env` file in the root directory of the backend project and configure the environment variables:

```sh
# Environment configuration
PORT = 3000
JWT_SECRET = 'secret'

# Database configuration
DB_DIALECT='database_dialect'
DB_HOST='database_host'
DB_USERNAME='database_user'
DB_PASSWORD='database_password'
DB_DATABASE='database_name'
DB_PORT='database_port'
```

3. Create a `.env` file in the root directory of the frontend project and configure the environment variables:

```sh
# Environment configuration
VITE_APP_NAME = 'APP Name'
VITE_APP_API_URL = 'http://api_url:port'
VITE_APP_DEFAULT_LANGUAGE = 'lang_code' # en-GB, es-ES, fr-FR, de-DE
```

4. Install the dependences of all components.

```sh
npm install --legacy-peer-deps
```

5. Build all components.

```sh
npm run build
```

6. Run all components in development mode.

```sh
npm run dev
```

7. Open a browser and go to [https://localhost:3000](https://localhost:3000).

## 🔧 Running the tests <a name = "tests"></a>

### Coding style check

Run deployable-wise linter checks:

```sh
npm run lint
```

### L0 and L1 tests

Run deployable-wise unit and integration tests:

```sh
npm run tests
```

Or individually:
```sh
npm run unit
npm run integration
```

### Sensitive information check

Run tool-wise sensitive information checks:

```sh
npm run sensitive
```

### L2 and L3 tests
Run tool-wise acceptance, contract, and performance specifications:

```sh
npm run spec
```

Or individually:
```sh
npm run acceptance
npm run contract
npm run performance
```

### Accessibility tests
Run deployable-wise accesibility tests:

```sh
npm run accesibility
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

- [Alonso Gragera Aguaza \<alonso.gragera@nunsys.com\>](https://www.linkedin.com/in/ellyster/)
- [Elena Mengual Mesa  \<elena.menugal@nunsys.com\>](https://www.linkedin.com/in/elena-mengual-mesa-845836ba/)
- [Sara Granados Rojas \<sara.granados@nunsys.com\>](https://www.linkedin.com/in/saragranados/)
- [Jennifer Denise Cherini \<jennifer.denise@nunsys.com\>](https://www.linkedin.com/in/jennifercherini/)
- [Ruben Ascaso Laliena\<ruben.ascaso@inycom.es\>](https://www.linkedin.com/in/rub%C3%A9n-ascaso-laliena-4212186a/)
- [Victor Ruiperez Oya \<victor.ruiperez@nunsys.com\>](https://www.linkedin.com/in/victor-joaquin-ruiperez-oya-6b234252/)

See also the full list of [contributors](.\CONTRIBUTORS.md) who participated in this project.

## 🎉 Acknowledgements <a name = "acknowledgement"></a>
We want to recognize the work of the open source technologies, libraries, tools, and frameworks that we depend on, as declared on our [Software Bill of Materials](.\CREDITS.pdf).

This proyect has been financed as part of the [“Development of the Local Digital Twins (LDT) toolbox for Advancing the transformation of Smart Communities”](https://ted.europa.eu/en/notice/-/detail/438605-2023) tender by the European Union.