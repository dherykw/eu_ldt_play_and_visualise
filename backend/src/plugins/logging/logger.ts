// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Victor J. Ruiperez
 *   Luis Aviles
 */
import dotenv from 'dotenv';
import { FastifyInstance } from 'fastify';
import morgan from 'morgan';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as rfs from 'rotating-file-stream';
import { generateLogEntry } from './customFormatter.js';

dotenv.config();

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

const logsDir = path.join(dirname, 'logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir);

const infoLogStream = rfs.createStream('access.log', {
  interval: '1d',
  path: logsDir,
  maxFiles: 7,
  teeToStdout: false,
});

const setupMorganLogger = (app: FastifyInstance) => {
  app.addHook('preHandler', (request, reply, done) => {
    request.raw.context = {};
    done();
  });

  app.addHook('onRequest', (request, reply, done) => {
    morgan(generateLogEntry, { stream: infoLogStream })(
      request.raw,
      reply.raw,
      done
    );
  });
};

export { setupMorganLogger };
