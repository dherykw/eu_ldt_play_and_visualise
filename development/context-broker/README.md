# NGSI-LD Context Broker Example

This directory contains an example setup for an NGSI-LD Context Broker using FIWARE Scorpio, along with scripts to interact with it. The setup includes a Scorpio Context Broker, PostgreSQL (with PostGIS), Kafka, and Zookeeper, all orchestrated via Docker Compose.

## Prerequisites

Before you begin, ensure you have the following installed:

*   Docker

## Setup

To start the Context Broker and its dependencies, navigate to this directory and run the following command:

```bash
docker compose up -d
```

This will start the following services:
*   `scorpio`: The FIWARE Scorpio NGSI-LD Context Broker, accessible on port `9090`.
*   `postgres`: A PostgreSQL database with PostGIS extension, used by Scorpio, accessible on port `5434`.
*   `kafka`: Apache Kafka, used for internal messaging by Scorpio, accessible on port `9092`.
*   `zookeeper`: Apache Zookeeper, a dependency for Kafka, accessible on port `2181`.

## Usage

Once the services are running, you can interact with the Context Broker using the provided Node.js scripts.

### 1. Create a Store Entity

The `create_store.cjs` script creates an NGSI-LD entity of type `Store` with a specific ID, name, and location.

To create the store entity:

```bash
node create_store.cjs
```

You can verify the creation by sending a GET request:

```bash
curl -X GET 'http://localhost:9090/ngsi-ld/v1/entities/urn:ngsi-ld:Store:001'
```

### 2. Create a Subscription

The `create_subscription.cjs` script creates a subscription to monitor changes in the `peopleCount` attribute of any `Store` entity. Notifications will be sent to `http://localhost:3000/subscription-endpoint`. You would need a separate service running at this endpoint to receive notifications.

To create the subscription:

```bash
node create_subscription.cjs
```

### 3. Simulate Sensor Data

The `store_sensor.cjs` script simulates a sensor updating the `peopleCount` attribute of the `urn:ngsi-ld:Store:001` entity every 3 seconds. The `peopleCount` value will randomly fluctuate.

To start the sensor simulation:

```bash
node store_sensor.cjs
```

## Endpoints

*   **Scorpio Context Broker**: `http://localhost:9090`
    *   NGSI-LD Entities: `http://localhost:9090/ngsi-ld/v1/entities`
    *   NGSI-LD Subscriptions: `http://localhost:9090/ngsi-ld/v1/subscriptions`
*   **PostgreSQL**: `localhost:5434`
*   **Kafka**: `localhost:9092`
*   **Zookeeper**: `localhost:2181`
