// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi } from 'vitest';
import { createLogger } from '../../../../src/utils/notifications/createLogger.js';

describe('createLogger', () => {
  it('should log info messages with UTC time in the correct format', () => {
    const consoleInstance = {
      log: vi.fn(),
      error: vi.fn(),
    } as unknown as Console;
    const logger = createLogger(consoleInstance);

    const date = new Date('2025-10-23T09:25:32.123Z');
    vi.setSystemTime(date);

    logger.info('Server listening at http://127.0.0.1:3000');

    const expectedTime = date.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'UTC',
    });

    expect(consoleInstance.log).toHaveBeenCalledWith(
      `[${expectedTime}] INFO: Server listening at http://127.0.0.1:3000`
    );
  });

  it('should log error messages with UTC time in the correct format', () => {
    const consoleInstance = {
      log: vi.fn(),
      error: vi.fn(),
    } as unknown as Console;
    const logger = createLogger(consoleInstance);

    const date = new Date('2025-10-23T09:25:32.123Z');
    vi.setSystemTime(date);

    const error = new Error('Something went wrong');
    logger.error('Failed to connect', error);

    const expectedTime = date.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'UTC',
    });

    expect(consoleInstance.error).toHaveBeenCalledWith(
      `[${expectedTime}] ERROR: Failed to connect`,
      error
    );
  });

  it('should log error messages without an error object', () => {
    const consoleInstance = {
      log: vi.fn(),
      error: vi.fn(),
    } as unknown as Console;
    const logger = createLogger(consoleInstance);

    const date = new Date('2025-10-23T09:25:32.123Z');
    vi.setSystemTime(date);

    logger.error('Failed to connect');

    const expectedTime = date.toLocaleTimeString(undefined, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'UTC',
    });

    expect(consoleInstance.error).toHaveBeenCalledWith(
      `[${expectedTime}] ERROR: Failed to connect`,
      ''
    );
  });
});
