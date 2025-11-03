// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import morgan from 'morgan';
import { createStream } from 'rotating-file-stream';
import { setupMorganLogger } from '../../../../src/plugins/logging/logger';
import { generateLogEntry } from '../../../../src/plugins/logging/customFormatter';

vi.mock('morgan');
vi.mock('rotating-file-stream');
vi.mock('../../../../src/plugins/logging/customFormatter');

describe('setupMorganLogger', () => {
  let mockApp: FastifyInstance;
  let mockInfoLogStream: {
    write: ReturnType<typeof vi.fn>;
    end: ReturnType<typeof vi.fn>;
  };
  let mockMorganMiddleware: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();

    mockInfoLogStream = {
      write: vi.fn(),
      end: vi.fn(),
    };

    mockMorganMiddleware = vi.fn((req, res, next) => next());

    vi.mocked(createStream).mockReturnValue(mockInfoLogStream as any);
    vi.mocked(morgan).mockReturnValue(mockMorganMiddleware);
    vi.mocked(generateLogEntry).mockReturnValue('mock-log-entry');

    mockApp = {
      addHook: vi.fn(),
    } as unknown as FastifyInstance;
  });

  test('should register an onRequest hook with the Fastify instance', () => {
    setupMorganLogger(mockApp);

    expect(mockApp.addHook).toHaveBeenCalledTimes(1);
    expect(mockApp.addHook).toHaveBeenCalledWith(
      'onRequest',
      expect.any(Function)
    );
  });

  test('should call morgan with generateLogEntry and infoLogStream when a request is received', async () => {
    setupMorganLogger(mockApp);

    const onRequestHook = vi.mocked(mockApp.addHook).mock.calls[0][1];

    const mockRequest = { raw: {} } as FastifyRequest;
    const mockReply = { raw: {} } as FastifyReply;
    const mockDone = vi.fn();

    await onRequestHook.call(mockApp, mockRequest, mockReply, mockDone);

    expect(morgan).toHaveBeenCalledTimes(1);
    expect(mockMorganMiddleware).toHaveBeenCalledTimes(1);
    expect(mockMorganMiddleware).toHaveBeenCalledWith(
      mockRequest.raw,
      mockReply.raw,
      mockDone
    );
  });

  test('should ensure generateLogEntry is used by morgan', async () => {
    setupMorganLogger(mockApp);

    const onRequestHook = vi.mocked(mockApp.addHook).mock.calls[0][1];

    const mockRequest = { raw: {} } as FastifyRequest;
    const mockReply = { raw: {} } as FastifyReply;
    const mockDone = vi.fn();

    await onRequestHook.call(mockApp, mockRequest, mockReply, mockDone);

    expect(morgan).toHaveBeenCalledWith(generateLogEntry, expect.any(Object));
  });
});
