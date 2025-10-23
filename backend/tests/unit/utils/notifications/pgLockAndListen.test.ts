import { describe, it, expect, vi, beforeEach, Mock } from 'vitest';
import { Client, Notification } from 'pg';
import {
  createPostgresLockProvider,
  createPostgresNotificationListener,
  NotificationCallback,
  PostgresLock,
} from '../../../../src/utils/notifications/pgLockAndListen.js';
import { ILogger } from '../../../../src/utils/notifications/createLogger.js';

// Mock the pg Client
vi.mock('pg', () => {
  const mockClient = {
    connect: vi.fn(),
    query: vi.fn(),
    end: vi.fn(),
    on: vi.fn(),
  };
  return {
    Client: vi.fn(() => mockClient),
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
    const lock = new PostgresLock(mockClient);
    await lock.release();
    expect(mockClient.end).toHaveBeenCalledOnce();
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
      'SELECT pg_try_advisory_lock(123)'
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
      'SELECT pg_try_advisory_lock(123)'
    );
    expect(lock).toBeNull();
    expect(mockClient.end).toHaveBeenCalledOnce();
  });

  it('should log an error and return null if an error occurs during lock acquisition', async () => {
    const error = new Error('Connection failed');
    (mockClient.connect as Mock).mockRejectedValue(error);

    const provider = createPostgresLockProvider(mockDbConfig, mockLogger);
    const lock = await provider.tryAcquire('123');

    expect(mockClient.connect).toHaveBeenCalledOnce();
    expect(mockLogger.error).toHaveBeenCalledWith(
      'Failed to acquire lock 123',
      error
    );
    expect(lock).toBeNull();
    expect(mockClient.end).toHaveBeenCalledOnce();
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
    expect(mockClient.query).toHaveBeenCalledWith('LISTEN channel1');
    expect(mockClient.query).toHaveBeenCalledWith('LISTEN channel2');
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

    expect(onNotificationMock).toHaveBeenCalledWith(payload, mockLogger);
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

    expect(mockLogger.error).toHaveBeenCalledWith(
      'Notification listener connection error.',
      error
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
  });

  it('should do nothing when stop is called and client is null', async () => {
    const listener = createPostgresNotificationListener(
      mockDbConfig,
      mockLogger
    );
    await listener.stop(); // Call stop before listen

    expect(mockClient.end).not.toHaveBeenCalled();
  });
});
