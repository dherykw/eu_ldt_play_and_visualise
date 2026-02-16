// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import morgan from 'morgan';
import { createStream } from 'rotating-file-stream';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { generateLogEntry } from '../../../../src/plugins/logging/customFormatter';
import { setupMorganLogger } from '../../../../src/plugins/logging/logger';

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

    mockMorganMiddleware = vi.fn((req: any, res: any, next: any) =>
      next()
    ) as any;

    vi.mocked(createStream).mockReturnValue(mockInfoLogStream as any);
    vi.mocked(morgan).mockReturnValue(mockMorganMiddleware as any);
    vi.mocked(generateLogEntry).mockReturnValue('mock-log-entry');

    mockApp = {
      addHook: vi.fn(),
    } as unknown as FastifyInstance;
  });

  test('should register an onRequest hook with the Fastify instance', () => {
    setupMorganLogger(mockApp);

    expect(mockApp.addHook).toHaveBeenCalledTimes(2);
    const calls = vi.mocked(mockApp.addHook).mock.calls;
    expect(calls[0][0]).toBe('preHandler');
    expect(calls[1][0]).toBe('onRequest');
    expect(calls[1][1]).toEqual(expect.any(Function));
  });

  test('should call morgan with generateLogEntry and infoLogStream when a request is received', async () => {
    setupMorganLogger(mockApp);

    const onRequestHook = vi.mocked(mockApp.addHook).mock.calls[1][1] as any;

    const mockRequest = { raw: {} } as FastifyRequest;
    const mockReply = { raw: {} } as FastifyReply;
    const mockDone = vi.fn();

    await onRequestHook(mockRequest, mockReply, mockDone);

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

    const onRequestHook = vi.mocked(mockApp.addHook).mock.calls[1][1] as any;

    const mockRequest = { raw: {} } as FastifyRequest;
    const mockReply = { raw: {} } as FastifyReply;
    const mockDone = vi.fn();

    await onRequestHook(mockRequest, mockReply, mockDone);

    expect(morgan).toHaveBeenCalledWith(generateLogEntry, expect.any(Object));
  });
});
