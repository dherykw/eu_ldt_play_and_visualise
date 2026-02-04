// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { Client, Notification } from 'pg';
import {
  createPostgresLockProvider,
  createPostgresNotificationListener,
  NotificationCallback,
  PostgresLock,
  secureChannelIdentifier,
} from '../../../../src/utils/tasks-manager/pgLockAndListen.js';
import { ILogger } from '../../../../src/utils/tasks-manager/createLogger.js';

vi.mock('pg', () => {
  const mockClient = {
    connect: vi.fn(),
    query: vi.fn(),
    end: vi.fn(),
    on: vi.fn(),
    removeAllListeners: vi.fn(),
  };
  function MockClient() {
    return mockClient;
  }
  return {
    Client: MockClient,
    Notification: vi.fn(),
  };
});

const mockLogger: ILogger = {
  info: vi.fn(),
  error: vi.fn(),
};

const mockDbConfig = {
  host: 'localhost',
  port: 5432,
  user: 'test',
  password: 'password',
  database: 'testdb',
};

describe('PostgresLock', () => {
  let mockClient: Client;
  beforeEach(() => {
    mockClient = new Client(mockDbConfig);
    vi.clearAllMocks();
  });

  it('should call client.end when release is called', async () => {
    const lock = new PostgresLock(mockClient, mockLogger);
    await lock.release();
    expect(mockClient.end).toHaveBeenCalledOnce();
    expect(mockClient.removeAllListeners).toBeDefined();
  });

  it('should call onConnectionLost callback when client error occurs', () => {
    const onConnectionLost = vi.fn();
    const lock = new PostgresLock(mockClient, mockLogger);
    lock.setConnectionLostCallback(onConnectionLost);

    const errorCall = (mockClient.on as Mock).mock.calls.find(
      (call) => call[0] === 'error'
    );
    const errorHandler = errorCall ? errorCall[1] : undefined;

    const error = new Error('Connection error');
    if (errorHandler) {
      errorHandler(error);
    }

    expect(mockLogger.info).toHaveBeenCalledWith(
      'Lock client connection lost: Connection error'
    );
    expect(onConnectionLost).toHaveBeenCalledOnce();
  });

  it('should call onConnectionLost callback when client end event occurs unexpectedly', () => {
    const onConnectionLost = vi.fn();
    const lock = new PostgresLock(mockClient, mockLogger);
    lock.setConnectionLostCallback(onConnectionLost);

    const endCall = (mockClient.on as Mock).mock.calls.find(
      (call) => call[0] === 'end'
    );
    const endHandler = endCall ? endCall[1] : undefined;

    // Simulate unexpected end
    if (endHandler) {
      endHandler();
    }

    expect(onConnectionLost).toHaveBeenCalledOnce();
  });

  it('should not call onConnectionLost if already released', async () => {
    const onConnectionLost = vi.fn();
    const lock = new PostgresLock(mockClient, mockLogger);
    lock.setConnectionLostCallback(onConnectionLost);

    await lock.release();

    const endCall = (mockClient.on as Mock).mock.calls.find(
      (call) => call[0] === 'end'
    );
    const endHandler = endCall ? endCall[1] : undefined;

    // Simulate end after release
    if (endHandler) {
      endHandler();
    }

    expect(onConnectionLost).not.toHaveBeenCalled();
  });

  it('should handle errors during release gracefully', async () => {
    (mockClient.end as Mock).mockRejectedValue(new Error('End error'));
    const lock = new PostgresLock(mockClient, mockLogger);

    await expect(lock.release()).resolves.toBeUndefined();
  });

  it('should not call onConnectionLost if callback was never set', () => {
    new PostgresLock(mockClient, mockLogger);

    const errorCall = (mockClient.on as Mock).mock.calls.find(
      (call) => call[0] === 'error'
    );
    const errorHandler = errorCall ? errorCall[1] : undefined;

    // Simulate error without setting callback
    const error = new Error('Connection error');
    if (errorHandler) {
      errorHandler(error);
    }

    expect(mockLogger.info).toHaveBeenCalledWith(
      'Lock client connection lost: Connection error'
    );
  });
});

describe('createPostgresLockProvider', () => {
  let mockClient: Client;
  beforeEach(() => {
    mockClient = new Client(mockDbConfig);
    vi.clearAllMocks();
  });

  it('should acquire a lock successfully', async () => {
    (mockClient.connect as Mock).mockResolvedValue(undefined);
    (mockClient.query as Mock).mockResolvedValue({
      rows: [{ pg_try_advisory_lock: true }],
    });

    const provider = createPostgresLockProvider(mockDbConfig, mockLogger);
    const lock = await provider.tryAcquire('123');

    expect(mockClient.connect).toHaveBeenCalledOnce();
    expect(mockClient.query).toHaveBeenCalledWith(
      'SELECT pg_try_advisory_lock($1)',
      [123]
    );
    expect(lock).toBeInstanceOf(PostgresLock);
    expect(mockClient.end).not.toHaveBeenCalled();
  });

  it('should return null if lock cannot be acquired', async () => {
    (mockClient.connect as Mock).mockResolvedValue(undefined);
    (mockClient.query as Mock).mockResolvedValue({
      rows: [{ pg_try_advisory_lock: false }],
    });

    const provider = createPostgresLockProvider(mockDbConfig, mockLogger);
    const lock = await provider.tryAcquire('123');

    expect(mockClient.connect).toHaveBeenCalledOnce();
    expect(mockClient.query).toHaveBeenCalledWith(
      'SELECT pg_try_advisory_lock($1)',
      [123]
    );
    expect(lock).toBeNull();
    expect(mockClient.end).toHaveBeenCalled();
  });

  it('should call client.end() when lock cannot be acquired', async () => {
    vi.clearAllMocks();
    (mockClient.connect as Mock).mockResolvedValue(undefined);
    (mockClient.query as Mock).mockResolvedValue({
      rows: [{ pg_try_advisory_lock: false }],
    });
    (mockClient.end as Mock).mockResolvedValue(undefined);

    const provider = createPostgresLockProvider(mockDbConfig, mockLogger);
    const lock = await provider.tryAcquire('456');

    expect(lock).toBeNull();
    expect(mockClient.end).toHaveBeenCalledTimes(1);
  });

  it('should return null if an error occurs during lock acquisition', async () => {
    const error = new Error('Connection failed');
    (mockClient.connect as Mock).mockRejectedValue(error);

    const provider = createPostgresLockProvider(mockDbConfig, mockLogger);
    const lock = await provider.tryAcquire('123');

    expect(mockClient.connect).toHaveBeenCalledOnce();
    expect(lock).toBeNull();
  });

  it('should return null if an error occurs during lock acquisition and client.end() also fails', async () => {
    const connectError = new Error('Connection failed');
    const endError = new Error('Client end failed');

    (mockClient.connect as Mock).mockRejectedValue(connectError);
    (mockClient.end as Mock).mockImplementationOnce(() =>
      Promise.reject(endError)
    );

    const provider = createPostgresLockProvider(mockDbConfig, mockLogger);
    const lock = await provider.tryAcquire('123');

    expect(mockClient.connect).toHaveBeenCalledOnce();
    expect(lock).toBeNull();
  });
});

describe('createPostgresNotificationListener', () => {
  let mockClient: Client;
  let onNotificationMock: NotificationCallback;

  beforeEach(() => {
    mockClient = new Client(mockDbConfig);
    onNotificationMock = vi.fn();
    vi.clearAllMocks();
  });

  it('should connect and listen to specified channels', async () => {
    (mockClient.connect as Mock).mockResolvedValue(undefined);
    (mockClient.query as Mock).mockResolvedValue(undefined);

    const listener = createPostgresNotificationListener(
      mockDbConfig,
      mockLogger
    );
    await listener.listen(['channel1', 'channel2'], onNotificationMock);

    expect(mockClient.connect).toHaveBeenCalledOnce();
    expect(mockClient.on).toHaveBeenCalledWith(
      'notification',
      expect.any(Function)
    );
    expect(mockClient.on).toHaveBeenCalledWith('error', expect.any(Function));
    expect(mockClient.query).toHaveBeenCalledWith('LISTEN "channel1"');
    expect(mockClient.query).toHaveBeenCalledWith('LISTEN "channel2"');
  });

  it('should call onNotification with parsed payload on notification event', async () => {
    (mockClient.connect as Mock).mockResolvedValue(undefined);
    (mockClient.query as Mock).mockResolvedValue(undefined);

    const listener = createPostgresNotificationListener(
      mockDbConfig,
      mockLogger
    );
    await listener.listen(['channel1'], onNotificationMock);

    const notificationCall = (
      mockClient.on as Mock<(...args: any[]) => any>
    ).mock.calls.find((call) => call[0] === 'notification');
    const notificationHandler = notificationCall
      ? notificationCall[1]
      : undefined;

    const payload = { message: 'test' };
    const mockNotification: Notification = {
      processId: 123,
      channel: 'channel1',
      payload: JSON.stringify(payload),
    } as Notification;

    if (notificationHandler) {
      notificationHandler(mockNotification);
    }

    expect(onNotificationMock).toHaveBeenCalledWith(payload);
  });

  it('should log an error if notification payload is invalid JSON', async () => {
    (mockClient.connect as Mock).mockResolvedValue(undefined);
    (mockClient.query as Mock).mockResolvedValue(undefined);

    const listener = createPostgresNotificationListener(
      mockDbConfig,
      mockLogger
    );
    await listener.listen(['channel1'], onNotificationMock);

    const notificationCall = (
      mockClient.on as Mock<(...args: any[]) => any>
    ).mock.calls.find((call) => call[0] === 'notification');
    const notificationHandler = notificationCall
      ? notificationCall[1]
      : undefined;

    const mockNotification: Notification = {
      processId: 123,
      channel: 'channel1',
      payload: 'invalid json',
    } as Notification;

    if (notificationHandler) {
      notificationHandler(mockNotification);
    }

    expect(mockLogger.error).toHaveBeenCalledWith(
      'Failed to parse notification payload',
      expect.any(Error)
    );
    expect(onNotificationMock).not.toHaveBeenCalled();
  });

  it('should handle null or undefined payload by using empty object', async () => {
    (mockClient.connect as Mock).mockResolvedValue(undefined);
    (mockClient.query as Mock).mockResolvedValue(undefined);

    const listener = createPostgresNotificationListener(
      mockDbConfig,
      mockLogger
    );
    await listener.listen(['channel1'], onNotificationMock);

    const notificationCall = (
      mockClient.on as Mock<(...args: any[]) => any>
    ).mock.calls.find((call) => call[0] === 'notification');
    const notificationHandler = notificationCall
      ? notificationCall[1]
      : undefined;

    const mockNotification: Notification = {
      processId: 123,
      channel: 'channel1',
      payload: null as any,
    } as Notification;

    if (notificationHandler) {
      notificationHandler(mockNotification);
    }

    expect(onNotificationMock).toHaveBeenCalledWith({});
  });

  it('should log an error on client error event', async () => {
    (mockClient.connect as Mock).mockResolvedValue(undefined);
    (mockClient.query as Mock).mockResolvedValue(undefined);

    const listener = createPostgresNotificationListener(
      mockDbConfig,
      mockLogger
    );
    await listener.listen(['channel1'], onNotificationMock);

    const errorCall = (
      mockClient.on as Mock<(...args: any[]) => any>
    ).mock.calls.find((call) => call[0] === 'error');
    const errorHandler = errorCall ? errorCall[1] : undefined;

    const error = new Error('Client connection error');
    if (errorHandler) {
      errorHandler(error);
    }

    expect(mockLogger.info).toHaveBeenCalledWith(
      'Notification listener connection lost: Client connection error'
    );
  });

  it('should call client.end when stop is called and client is active', async () => {
    (mockClient.connect as Mock).mockResolvedValue(undefined);
    (mockClient.query as Mock).mockResolvedValue(undefined);

    const listener = createPostgresNotificationListener(
      mockDbConfig,
      mockLogger
    );
    await listener.listen(['channel1'], onNotificationMock);
    await listener.stop();

    expect(mockClient.end).toHaveBeenCalledOnce();
    expect(mockClient.removeAllListeners).toBeDefined();
  });

  it('should do nothing when stop is called and client is null', async () => {
    const listener = createPostgresNotificationListener(
      mockDbConfig,
      mockLogger
    );
    await listener.stop();

    expect(mockClient.end).not.toHaveBeenCalled();
  });

  it('should handle end event when connection ends unexpectedly', async () => {
    (mockClient.connect as Mock).mockResolvedValue(undefined);
    (mockClient.query as Mock).mockResolvedValue(undefined);

    const listener = createPostgresNotificationListener(
      mockDbConfig,
      mockLogger
    );
    await listener.listen(['channel1'], onNotificationMock);

    const endCall = (mockClient.on as Mock).mock.calls.find(
      (call) => call[0] === 'end'
    );
    const endHandler = endCall ? endCall[1] : undefined;

    if (endHandler) {
      endHandler();
    }

    expect(mockLogger.info).toHaveBeenCalledWith(
      'Notification listener connection ended.'
    );
  });

  it('should not log info on error/end events when manually closing', async () => {
    (mockClient.connect as Mock).mockResolvedValue(undefined);
    (mockClient.query as Mock).mockResolvedValue(undefined);
    (mockClient.removeAllListeners as Mock).mockImplementation(() => {});
    (mockClient.end as Mock).mockResolvedValue(undefined);

    const listener = createPostgresNotificationListener(
      mockDbConfig,
      mockLogger
    );
    await listener.listen(['channel1'], onNotificationMock);

    vi.clearAllMocks();

    await listener.stop();

    expect(mockLogger.info).not.toHaveBeenCalled();
  });

  it('should handle error during listen and cleanup client', async () => {
    const connectError = new Error('Connection failed');
    (mockClient.connect as Mock).mockRejectedValue(connectError);

    const listener = createPostgresNotificationListener(
      mockDbConfig,
      mockLogger
    );

    await expect(
      listener.listen(['channel1'], onNotificationMock)
    ).rejects.toThrow('Connection failed');

    expect(mockLogger.error).toHaveBeenCalledWith(
      'Failed to start notification listener',
      'Connection failed'
    );
  });

  it('should handle non-Error objects during listen failure', async () => {
    (mockClient.connect as Mock).mockRejectedValue('string error');

    const listener = createPostgresNotificationListener(
      mockDbConfig,
      mockLogger
    );

    await expect(
      listener.listen(['channel1'], onNotificationMock)
    ).rejects.toBe('string error');

    expect(mockLogger.error).toHaveBeenCalledWith(
      'Failed to start notification listener',
      'string error'
    );
  });

  it('should handle errors during cleanupClient gracefully', async () => {
    (mockClient.connect as Mock).mockResolvedValue(undefined);
    (mockClient.query as Mock).mockResolvedValue(undefined);
    (mockClient.end as Mock).mockRejectedValue(new Error('End error'));

    const listener = createPostgresNotificationListener(
      mockDbConfig,
      mockLogger
    );
    await listener.listen(['channel1'], onNotificationMock);

    await expect(listener.stop()).resolves.toBeUndefined();
  });
});

describe('secureChannelIdentifier', () => {
  it('should return a double-quoted string for a valid channel name', () => {
    const channelName = 'my_channel';
    expect(secureChannelIdentifier(channelName)).toBe('"my_channel"');
  });

  it('should escape double quotes in the channel name', () => {
    const channelName = 'my"channel';
    expect(secureChannelIdentifier(channelName)).toBe('"my""channel"');
  });

  it('should throw an error for an invalid channel name', () => {
    const invalidChannelName = 'my channel with spaces';
    expect(() => secureChannelIdentifier(invalidChannelName)).toThrow(
      'Invalid channel name format: my channel with spaces'
    );
    const invalidChannelName2 = 'my-channel!';
    expect(() => secureChannelIdentifier(invalidChannelName2)).toThrow(
      'Invalid channel name format: my-channel!'
    );
  });
});
