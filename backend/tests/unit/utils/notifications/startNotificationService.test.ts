// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  startNotificationService,
  getLeaderElector,
  NotificationServiceDependencies,
  EVENTS,
} from '../../../../src/utils/notifications/startNotificationService.js';
import { LeaderElector } from '../../../../src/utils/notifications/LeaderElector.js';
import { ILogger } from '../../../../src/utils/notifications/createLogger.js';
import {
  ILockProvider,
  INotificationListener,
  NotificationCallback,
} from '../../../../src/utils/notifications/pgLockAndListen.js';

describe('startNotificationService', () => {
  let mockLogger: ILogger;
  let mockLeaderElectorInstance: LeaderElector;
  let mockPostgresNotificationListener: INotificationListener;
  let mockPostgresLockProvider: (
    dbConfig: any,
    logger: ILogger
  ) => ILockProvider;
  let mockHandleNewNotificationEvent: NotificationCallback;
  let mockLeaderElectorImpl: typeof LeaderElector;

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

    mockLeaderElectorInstance = {
      start: vi.fn(),
      stop: vi.fn(),
      getRole: vi.fn(),
    } as unknown as LeaderElector;

    mockPostgresNotificationListener = {
      listen: vi.fn(),
      stop: vi.fn(),
    } as unknown as INotificationListener;

    mockPostgresLockProvider = vi.fn(() => ({
      tryAcquire: vi.fn(),
    })) as any;

    mockHandleNewNotificationEvent = vi.fn();

    function MockLeaderElectorImpl() {
      return mockLeaderElectorInstance;
    }
    mockLeaderElectorImpl = vi.fn(MockLeaderElectorImpl) as any;

    // Set environment variables for dbConfig
    process.env.DB_USERNAME = mockDbConfig.user;
    process.env.DB_HOST = mockDbConfig.host;
    process.env.DB_NAME = mockDbConfig.database;
    process.env.DB_PASSWORD = mockDbConfig.password;
    process.env.DB_PORT = mockDbConfig.port.toString();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.DB_USERNAME;
    delete process.env.DB_HOST;
    delete process.env.DB_NAME;
    delete process.env.DB_PASSWORD;
    delete process.env.DB_PORT;
  });

  it('getLeaderElector should throw error if not initialized', () => {
    expect(() => getLeaderElector()).toThrow(
      'LeaderElector has not been initialized.'
    );
  });

  it('startNotificationService should initialize LeaderElector and notification listener', () => {
    const deps: NotificationServiceDependencies = {
      logger: mockLogger,
      postgresNotificationListener: vi
        .fn()
        .mockReturnValue(mockPostgresNotificationListener) as any,
      postgresLockProvider: mockPostgresLockProvider,
      handleNewNotification: mockHandleNewNotificationEvent,
      LeaderElectorImpl: mockLeaderElectorImpl,
    };

    startNotificationService(deps);

    expect(deps.postgresNotificationListener).toHaveBeenCalledWith(
      mockDbConfig,
      mockLogger
    );
    expect(mockPostgresNotificationListener.listen).toHaveBeenCalledWith(
      [EVENTS.NEW_NOTIFICATION],
      expect.any(Function)
    );
    expect(mockPostgresLockProvider).toHaveBeenCalledWith(
      mockDbConfig,
      mockLogger
    );
    expect(mockLeaderElectorImpl).toHaveBeenCalledWith(
      {
        logger: mockLogger,
        lockProvider: expect.any(Object),
      },
      {
        lockKey: '1234567890',
        followerIntervalMs: 5000,
      }
    );
    expect(mockLeaderElectorInstance.start).toHaveBeenCalled();
    expect(getLeaderElector()).toBe(mockLeaderElectorInstance);
  });
});
