import { Client, ClientConfig, Notification } from 'pg';
import { ILogger } from './createLogger.js';

export type NotificationCallback = (payload: object, logger: ILogger) => void;

export interface ILock {
  release(): Promise<void>;
}

export interface ILockProvider {
  tryAcquire(lockKey: string): Promise<ILock | null>;
}

export interface INotificationListener {
  listen(
    channels: string[],
    onNotification: NotificationCallback
  ): Promise<void>;
  stop(): Promise<void>;
}

export class PostgresLock implements ILock {
  private readonly client: Client;

  public constructor(client: Client) {
    this.client = client;
  }

  public async release(): Promise<void> {
    await this.client.end();
  }
}

export const createPostgresLockProvider = (
  dbConfig: ClientConfig,
  logger: ILogger
): ILockProvider => ({
  tryAcquire: async (lockKey: string): Promise<ILock | null> => {
    const client = new Client(dbConfig);
    try {
      await client.connect();
      const numericLockKey = parseInt(lockKey, 10);
      const { rows } = await client.query<{ pg_try_advisory_lock: boolean }>(
        `SELECT pg_try_advisory_lock(${numericLockKey})`
      );
      if (rows[0]?.pg_try_advisory_lock === true) {
        return new PostgresLock(client);
      }
      await client.end();
      return null;
    } catch (error) {
      logger.error(`Failed to acquire lock ${lockKey}`, error);
      await client?.end()?.catch(() => {});
      return null;
    }
  },
});

export const createPostgresNotificationListener = (
  dbConfig: ClientConfig,
  logger: ILogger
): INotificationListener => {
  let client: Client | null = null;

  const parsePayload = (message: Notification): object | null => {
    try {
      return JSON.parse(message.payload ?? '{}');
    } catch (error) {
      logger.error('Failed to parse notification payload', error);
      return null;
    }
  };

  return {
    listen: async (
      channels: string[],
      onNotification: NotificationCallback
    ): Promise<void> => {
      client = new Client(dbConfig);
      await client.connect();

      client.on('notification', (msg: Notification) => {
        const payload = parsePayload(msg);
        if (payload) {
          onNotification(payload, logger);
        }
      });

      client.on('error', (err: Error) => {
        logger.error('Notification listener connection error.', err);
      });

      await Promise.all(
        channels.map((channel) => client!.query(`LISTEN ${channel}`))
      );
    },
    stop: async (): Promise<void> => {
      if (client) {
        await client.end();
        client = null;
      }
    },
  };
};
