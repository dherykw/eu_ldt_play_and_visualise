// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 *   Victor J. Ruiperez
 *   Anthony Leon
 *   Víctor Joaquín Ruipérez Oya
 *   Anthony Leon |NUNSYS
 *   Elena Mengual Mesa
 *   Pablo Bruixola
 */
import ajvErrors from 'ajv-errors';
import fastify from 'fastify';
import fs from 'node:fs';
import yaml from 'js-yaml';
import { ClientConfig } from 'pg';
import { setupDB } from '@config/db.js';
import { registerPlugins } from './plugins/index.js';
import { registerRoutes } from './routes/index.js';
import {
  createErrorDetails,
  fastifyConsoleLogFormat,
} from './utils/error-handler.js';
import { createLogger } from './utils/tasks-manager/createLogger.js';
import { LeaderElector } from './utils/tasks-manager/LeaderElector.js';
import {
  startLeaderElection,
  stopLeaderElection,
} from './utils/tasks-manager/startLeaderElection.js';
import {
  startScheduledTasks,
  stopScheduledTasks,
} from './utils/tasks-manager/startScheduledTasks.js';
import {
  createPostgresLockProvider,
  createPostgresNotificationListener,
} from './utils/tasks-manager/pgLockAndListen.js';
import { handleNewNotificationEvent } from './utils/notifications/eventsHandlers.js';
import {
  startNotificationService,
  stopNotificationService,
} from './utils/notifications/startNotificationService.js';

const server = fastify({
  requestTimeout: 30_000,
  connectionTimeout: 60_000,
  keepAliveTimeout: 5_000,
  http: {
    headersTimeout: 10_000,
    connectionsCheckingInterval: 1_000,
  },
  logger: {
    formatters: {
      log: fastifyConsoleLogFormat,
    },
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'HH:MM:ss',
        ignore: 'pid,hostname',
      },
    },
  },
  ajv: {
    customOptions: {
      allErrors: true,
      strict: false,
      removeAdditional: false,
    },
    plugins: [ajvErrors as any],
  },
});

try {
  await registerPlugins(server);
  await registerRoutes(server);

  await setupDB();

  const dbConfig: ClientConfig = {
    user: process.env.DB_USERNAME,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: Number.parseInt(process.env.DB_PORT as string, 10),
  };

  const logger = createLogger(console);

  startLeaderElection(
    {
      logger,
      lockProvider: createPostgresLockProvider,
      LeaderElectorImpl: LeaderElector,
    },
    dbConfig
  );

  await startNotificationService(
    {
      logger,
      postgresNotificationListener: createPostgresNotificationListener,
      handleNewNotification: handleNewNotificationEvent,
    },
    dbConfig
  );

  startScheduledTasks(logger);

  const gracefulShutdown = async (): Promise<void> => {
    logger.info('Shutdown signal received.');

    await stopScheduledTasks();
    await stopLeaderElection();
    await stopNotificationService();
    await server.close();

    process.exit(0);
  };

  process.on('SIGTERM', gracefulShutdown);
  process.on('SIGINT', gracefulShutdown);

  server.ready((err) => {
    if (err) throw err;
    const swaggerData = server.swagger();

    fs.writeFileSync('./api_documentation.yml', yaml.dump(swaggerData));
  });

  await server.listen({
    port: Number.parseInt(process.env.PORT as string, 10),
    host: '0.0.0.0',
  });
} catch (err: unknown) {
  const errorDetails = createErrorDetails(err);
  server.log.error(errorDetails);
  process.exit(1);
}

export default server;
