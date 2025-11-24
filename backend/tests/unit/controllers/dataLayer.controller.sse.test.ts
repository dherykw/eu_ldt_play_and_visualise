// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest';
import { getDataLayerDataSSE } from '../../../src/controllers/dataLayer.controller';

describe('getDataLayerDataSSE', () => {
  let mockReq: any;
  let mockRes: any;
  beforeEach(() => {
    vi.useFakeTimers();
    mockReq = {
      socket: {
        on: vi.fn(),
      },
    };
    mockRes = {
      sse: vi.fn(),
      sseContext: { source: { end: vi.fn() } },
    };
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('emits 15 events and clears the interval', () => {
    getDataLayerDataSSE(mockReq, mockRes);
    for (let i = 1; i <= 15; i += 1) {
      vi.advanceTimersByTime(1000);
    }
    expect(mockRes.sse).toHaveBeenCalledTimes(15);
    expect(mockRes.sseContext.source.end).toHaveBeenCalled();
  });

  test('clears the interval on connection close', () => {
    let closeHandler: (() => void) | undefined;
    mockReq.socket.on = vi.fn((event, cb) => {
      if (event === 'close') closeHandler = cb;
    });
    getDataLayerDataSSE(mockReq, mockRes);
    if (closeHandler) closeHandler();
    expect(mockRes.sseContext.source.end).not.toHaveBeenCalled();
  });

  test('handles thrown Error objects gracefully', () => {
    const originalSse = mockRes.sse;
    mockRes.sse = () => {
      throw new Error('some string error');
    };
    let caughtMessage = '';
    try {
      getDataLayerDataSSE(mockReq, mockRes);
      vi.advanceTimersByTime(1000);
    } catch (err) {
      caughtMessage = err instanceof Error ? err.message : 'Unknown error';
    }
    expect(caughtMessage).toBe('some string error');
    mockRes.sse = originalSse;
  });
});
