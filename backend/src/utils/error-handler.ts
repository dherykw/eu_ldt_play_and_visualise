// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { AggregateError } from '../types/log-err.types.js';

export function isDbConnectionError(err: unknown): boolean {
  const errorMsg = err instanceof Error ? err.message : String(err);
  return (
    (err instanceof Error && (err as AggregateError).code === 'ECONNREFUSED') ||
    errorMsg.includes('connect ECONNREFUSED')
  );
}

export function createErrorDetails(err: unknown) {
  const errorMsg = err instanceof Error ? err.message : String(err);
  const isDbError = isDbConnectionError(err);

  return {
    message: isDbError
      ? 'Unable to connect to the database'
      : 'Failed to start the application',
    error: {
      message: errorMsg,
      stack: err instanceof Error ? err.stack : undefined,
      code: err instanceof Error ? (err as AggregateError).code : undefined,
      aggregateErrors:
        err instanceof Error && (err as AggregateError).errors
          ? (err as AggregateError).errors?.map((e) => ({
              message: e.message,
              code: e.code,
              address: e.address,
              port: e.port,
            }))
          : undefined,
    },
  };
}

export function fastifyConsoleLogFormat(obj: any) {
  if (obj.err) {
    const { stack, ...errWithoutStack } = obj.err;

    if (
      errWithoutStack.validation &&
      Array.isArray(errWithoutStack.validation)
    ) {
      errWithoutStack.validation = errWithoutStack.validation.map((v: any) => {
        const path = v.instancePath === '' ? undefined : v.instancePath;
        return path ? `${path}: ${v.message}` : v.message;
      });
    }

    return { ...obj, err: errWithoutStack };
  }
  return obj;
}
