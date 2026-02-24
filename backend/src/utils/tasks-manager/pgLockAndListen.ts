// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Client, ClientConfig, Notification } from 'pg';
import { ILogger } from './createLogger.js';

export type NotificationCallback = (record: object) => void;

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

  private readonly logger: ILogger;

  private isReleased = false;

  private onConnectionLost?: () => void;

  public constructor(client: Client, logger: ILogger) {
    this.client = client;
    this.logger = logger;

    this.client.on('error', (err: Error) => {
      this.logger.info(`Lock client connection lost: ${err.message}`);
      this.handleConnectionLost();
    });

    this.client.on('end', () => {
      if (!this.isReleased) {
        this.handleConnectionLost();
      }
    });
  }

  private handleConnectionLost(): void {
    if (!this.isReleased && this.onConnectionLost) {
      this.isReleased = true;
      this.onConnectionLost();
    }
  }

  public setConnectionLostCallback(callback: () => void): void {
    this.onConnectionLost = callback;
  }

  public async release(): Promise<void> {
    this.isReleased = true;
    try {
      this.client.removeAllListeners();
      await this.client.end();
    } catch {
      // Ignore errors during release - connection may already be closed
    }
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
      const numericLockKey = Number.parseInt(lockKey, 10);
      const { rows } = await client.query<{ pg_try_advisory_lock: boolean }>(
        'SELECT pg_try_advisory_lock($1)',
        [numericLockKey]
      );
      if (rows[0]?.pg_try_advisory_lock === true) {
        return new PostgresLock(client, logger);
      }
      await client.end();
      return null;
    } catch {
      await client?.end()?.catch(() => {});
      return null;
    }
  },
});

export const secureChannelIdentifier = (channelName: string): string => {
  const REASONABLE_CHANNEL_REGEX = /^[a-zA-Z0-9_."-]+$/;

  if (!REASONABLE_CHANNEL_REGEX.test(channelName)) {
    throw new Error(`Invalid channel name format: ${channelName}`);
  }

  const escaped = channelName.replaceAll('"', '""');
  return `"${escaped}"`;
};

export const createPostgresNotificationListener = (
  dbConfig: ClientConfig,
  logger: ILogger
): INotificationListener => {
  let client: Client | null = null;
  let isManuallyClosing = false;

  const parsePayload = (message: Notification): object | null => {
    try {
      return JSON.parse(message.payload ?? '{}');
    } catch (error) {
      logger.error('Failed to parse notification payload', error);
      return null;
    }
  };

  const cleanupClient = async (): Promise<void> => {
    if (client) {
      try {
        client.removeAllListeners();
        await client.end();
      } catch {
        // Ignore errors during cleanup
      }
      client = null;
    }
  };

  return {
    listen: async (
      channels: string[],
      onNotification: NotificationCallback
    ): Promise<void> => {
      try {
        client = new Client(dbConfig);
        await client.connect();

        client.on('notification', (msg: Notification) => {
          const payload = parsePayload(msg);
          if (payload) {
            onNotification(payload);
          }
        });

        client.on('error', (err: Error) => {
          if (!isManuallyClosing) {
            logger.info(
              `Notification listener connection lost: ${err?.message}`
            );
            cleanupClient().catch(() => {});
          }
        });

        // Handle unexpected connection termination
        client.on('end', () => {
          if (!isManuallyClosing) {
            logger.info('Notification listener connection ended.');
            cleanupClient().catch(() => {});
          }
        });

        await Promise.all(
          channels.map((channel) => {
            const safeChannel = secureChannelIdentifier(channel);
            return client!.query(`LISTEN ${safeChannel}`);
          })
        );

        logger.info('Notification listener started successfully');
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        logger.error('Failed to start notification listener', message);
        await cleanupClient();
        throw error;
      }
    },
    stop: async (): Promise<void> => {
      isManuallyClosing = true;
      await cleanupClient();
      isManuallyClosing = false;
    },
  };
};
