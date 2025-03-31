import dotenv from 'dotenv';
import { FastifyInstance } from 'fastify';
import fs from 'fs';
import morgan from 'morgan';
import path from 'path';
import * as rfs from 'rotating-file-stream';
import { fileURLToPath } from 'url';
import { generateLogEntry } from './customFormatter';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir);

const infoLogStream = rfs.createStream('access.log', {
  interval: '1d',
  path: logsDir,
  maxFiles: 7,
  teeToStdout: false,
});

const setupMorganLogger = (app: FastifyInstance) => {
  app.addHook('onRequest', (request, reply, done) => {
    morgan(generateLogEntry, { stream: infoLogStream })(
      request.raw,
      reply.raw,
      done
    );
  });
};

export { setupMorganLogger };
