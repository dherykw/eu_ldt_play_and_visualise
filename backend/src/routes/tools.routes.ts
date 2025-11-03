// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyInstance } from 'fastify';
import { GetToolsSchema } from '../schemas/tools/tools.schema.js';
import { getTools } from '../controllers/tools.controller.js';

export async function toolsRoutes(server: FastifyInstance) {
  server.get('/getTools', { schema: GetToolsSchema }, (request, reply) =>
    getTools(request, reply)
  );
}
