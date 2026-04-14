// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { FastifyReply, FastifyRequest } from 'fastify';

export const serializeErrorForLogging = (
  req: FastifyRequest,
  error: unknown
): void => {
  if (error instanceof Error) {
    req.raw.context!.errorMessage = JSON.stringify({
      name: error.name,
      message: error.message,
      stack: error.stack,
    });
  }
};

export function handleControllerError(
  req: FastifyRequest,
  res: FastifyReply,
  error: unknown,
  operation: string,
  resource?: string,
): void {
  const errorMessage = String(error);
  const r = resource ?? 'resource';

  const MAPPINGS = [
    { match: 'already exists', status: 409, details: `A ${r} with this name already exists` },
    { match: 'Forbidden access', status: 403, details: `You do not have permission to access this ${r}` },
    { match: 'not found', status: 400, details: 'The requested resource was not found' },
  ];

  for (const { match, status, details } of MAPPINGS) {
    if (errorMessage.includes(match)) {
      req.raw.context!.errorMessage = errorMessage;
      res.status(status).send({ error: `Error ${operation}`, details });
      return;
    }
  }

  serializeErrorForLogging(req, error);
  res.status(500).send({ error: `Error ${operation}` });
}
