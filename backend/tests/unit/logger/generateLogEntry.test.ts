// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import type { TokenIndexer } from 'morgan';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { generateLogEntry } from '../../../src/plugins/logging/customFormatter';

vi.mock('uuid', () => ({ v4: () => 'test-request-id' }));

const mockTokens = {
  method: () => 'GET',
  url: () => '/api/test',
  'user-agent': () => 'TestAgent/1.0',
} as unknown as TokenIndexer;

describe('generateLogEntry', () => {
  let req: Partial<IncomingMessage & { context?: Record<string, string> }>;
  let res: Partial<ServerResponse>;
  const OLD_ENV = process.env;

  beforeEach(() => {
    process.env = {
      ...OLD_ENV,
      TOOL_NAME: 'logger-test',
      SERVICE_NAME: 'logger-service',
      TOOL_VERSION: '1.0.0',
    };
    req = {};
  });

  it('should generate INFO log for status 200', () => {
    res = { statusCode: 200 };

    const result = generateLogEntry(
      mockTokens,
      req as IncomingMessage,
      res as ServerResponse
    );
    const json = JSON.parse(result);

    expect(json.level).toBe('INFO');
    expect(json.response_status).toBe(200);
    expect(json.event.path).toBe('/api/test');
    expect(json.event.details.user_agent).toBe('TestAgent/1.0');
    expect(json.request_id).toBe('test-request-id');
  });

  it('should generate ERROR log for status 404', () => {
    res = { statusCode: 404, statusMessage: 'Not Found' };
    req = { context: { errorMessage: 'Not Found' } };

    const result = generateLogEntry(
      mockTokens,
      req as IncomingMessage & { context?: Record<string, string> },
      res as ServerResponse
    );
    const json = JSON.parse(result);

    expect(json.level).toBe('ERROR');
    expect(json.response_status).toBe(404);
    expect(json.error_message).toBe('Not Found');
  });
});
