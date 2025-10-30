// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 *   Adriel García Díaz
 *   Victor J. Ruiperez
 *   Anthony Leon
 *   Víctor Joaquín Ruipérez Oya
 *   Anthony Leon |NUNSYS
 *   Elena Mengual Mesa
 */
import ajvErrors from 'ajv-errors';
import fastify from 'fastify';
import fs from 'node:fs';
import yaml from 'js-yaml';
import { setupDB } from '@config/db.js';
import { registerPlugins } from './plugins/index.js';
import { registerRoutes } from './routes/index.js';
import { createErrorDetails } from './utils/error-handler.js';
import {
  notificationsDeps,
  startNotificationService,
} from './utils/notifications/startNotificationService.js';

const server = fastify({
  logger: {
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
    },
    plugins: [ajvErrors],
  },
});

try {
  await registerPlugins(server);
  await registerRoutes(server);

  await setupDB();

  startNotificationService(notificationsDeps);

  // Fastify API Documentation File Generation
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
