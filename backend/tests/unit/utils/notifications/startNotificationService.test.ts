// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  startNotificationService,
  stopNotificationService,
  NotificationServiceDependencies,
  EVENTS,
} from '../../../../src/utils/notifications/startNotificationService.js';
import { ILogger } from '../../../../src/utils/tasks-manager/createLogger.js';
import {
  INotificationListener,
  NotificationCallback,
} from '../../../../src/utils/tasks-manager/pgLockAndListen.js';

vi.mock('../../../../src/utils/tasks-manager/pgLockAndListen.js');

describe('startNotificationService', () => {
  let mockLogger: ILogger;
  let mockPostgresNotificationListener: INotificationListener;
  let mockHandleNewNotificationEvent: NotificationCallback;

  const mockDbConfig = {
    user: 'test_user',
    host: 'test_host',
    database: 'test_db',
    password: `test_password_${Date.now()}`,
    port: 5432,
  };

  beforeEach(() => {
    vi.clearAllMocks();

    mockLogger = {
      info: vi.fn(),
      error: vi.fn(),
    };

    mockPostgresNotificationListener = {
      listen: vi.fn(),
      stop: vi.fn(),
    } as unknown as INotificationListener;

    mockHandleNewNotificationEvent = vi.fn();
  });

  afterEach(async () => {
    await stopNotificationService();
  });

  it('should start notification listener', async () => {
    const mockPostgresNotificationListenerFactory = vi
      .fn()
      .mockReturnValue(mockPostgresNotificationListener);

    const deps: NotificationServiceDependencies = {
      logger: mockLogger,
      postgresNotificationListener:
        mockPostgresNotificationListenerFactory as any,
      handleNewNotification: mockHandleNewNotificationEvent,
    };

    await startNotificationService(deps, mockDbConfig);

    expect(mockPostgresNotificationListenerFactory).toHaveBeenCalledWith(
      mockDbConfig,
      mockLogger
    );
    expect(mockPostgresNotificationListener.listen).toHaveBeenCalledWith(
      [EVENTS.NEW_NOTIFICATION],
      expect.any(Function)
    );
    expect(mockLogger.info).toHaveBeenCalledWith(
      'Notification service started'
    );
  });

  it('should stop notification listener', async () => {
    const mockPostgresNotificationListenerFactory = vi
      .fn()
      .mockReturnValue(mockPostgresNotificationListener);

    const deps: NotificationServiceDependencies = {
      logger: mockLogger,
      postgresNotificationListener:
        mockPostgresNotificationListenerFactory as any,
      handleNewNotification: mockHandleNewNotificationEvent,
    };

    await startNotificationService(deps, mockDbConfig);

    await stopNotificationService();

    expect(mockPostgresNotificationListener.stop).toHaveBeenCalledTimes(1);
  });

  it('should call notification listener with new notification event', async () => {
    const mockPostgresNotificationListenerFactory = vi
      .fn()
      .mockReturnValue(mockPostgresNotificationListener);

    const deps: NotificationServiceDependencies = {
      logger: mockLogger,
      postgresNotificationListener:
        mockPostgresNotificationListenerFactory as any,
      handleNewNotification: mockHandleNewNotificationEvent,
    };

    await startNotificationService(deps, mockDbConfig);

    const listenCall = vi.mocked(mockPostgresNotificationListener.listen).mock
      .calls[0];
    expect(listenCall).toBeDefined();

    const listenCallback = listenCall?.[1] as
      | ((record: object) => void)
      | undefined;
    expect(listenCallback).toBeDefined();

    const testRecord = { id: 123, message: 'test' };
    listenCallback?.(testRecord);

    expect(mockHandleNewNotificationEvent).toHaveBeenCalledWith(testRecord);
  });

  it('should handle errors gracefully when notification listener fails to start', async () => {
    const errorMessage = 'Connection failed';
    const mockPostgresNotificationListenerFactory = vi.fn().mockReturnValue({
      listen: vi.fn().mockRejectedValue(new Error(errorMessage)),
      stop: vi.fn(),
    });

    const deps: NotificationServiceDependencies = {
      logger: mockLogger,
      postgresNotificationListener:
        mockPostgresNotificationListenerFactory as any,
      handleNewNotification: mockHandleNewNotificationEvent,
    };

    await startNotificationService(deps, mockDbConfig);

    expect(mockLogger.info).toHaveBeenCalledWith(
      `Failed to start notification service: ${errorMessage}. The service will not be available.`
    );
    expect(mockLogger.info).not.toHaveBeenCalledWith(
      'Notification service started'
    );
  });
});
