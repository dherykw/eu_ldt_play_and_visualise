// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { FastifyRequest } from 'fastify';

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
