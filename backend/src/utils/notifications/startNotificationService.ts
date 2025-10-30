// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { ClientConfig } from 'pg';
import { LeaderElector } from './LeaderElector.js';
import { createLogger, ILogger } from './createLogger.js';
import { handleNewNotificationEvent } from './eventsHandlers.js';
import {
  createPostgresLockProvider,
  createPostgresNotificationListener,
} from './pgLockAndListen.js';

export const EVENTS = {
  NEW_NOTIFICATION: 'new_notification',
};

const ADVISORY_LOCK_KEY = '1234567890';
const FOLLOWER_RETRY_INTERVAL_MS = 5000;

export interface NotificationServiceDependencies {
  logger: ILogger;
  postgresNotificationListener: typeof createPostgresNotificationListener;
  postgresLockProvider: typeof createPostgresLockProvider;
  handleNewNotification: (record: object) => void;
  LeaderElectorImpl: typeof LeaderElector;
}

let electorInstance: LeaderElector | null = null;

export const getLeaderElector = (): LeaderElector => {
  if (!electorInstance) {
    throw new Error('LeaderElector has not been initialized.');
  }
  return electorInstance;
};

export const notificationsDeps: NotificationServiceDependencies = {
  logger: createLogger(console),
  postgresNotificationListener: createPostgresNotificationListener,
  postgresLockProvider: createPostgresLockProvider,
  handleNewNotification: handleNewNotificationEvent,
  LeaderElectorImpl: LeaderElector,
};

export const startNotificationService = (
  deps: NotificationServiceDependencies
): void => {
  const dbConfig: ClientConfig = {
    user: process.env.DB_USERNAME,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: Number.parseInt(process.env.DB_PORT as string, 10),
  };

  const {
    logger,
    postgresNotificationListener,
    postgresLockProvider,
    handleNewNotification,
    LeaderElectorImpl,
  } = deps;

  const allInstancesNotificationListener = postgresNotificationListener(
    dbConfig,
    logger
  );

  allInstancesNotificationListener.listen(
    [EVENTS.NEW_NOTIFICATION],
    (record: object) => handleNewNotification(record)
  );

  electorInstance = new LeaderElectorImpl(
    {
      logger,
      lockProvider: postgresLockProvider(dbConfig, logger),
    },
    {
      lockKey: ADVISORY_LOCK_KEY,
      followerIntervalMs: FOLLOWER_RETRY_INTERVAL_MS,
    }
  );

  electorInstance.start();

  const gracefulShutdown = async (): Promise<void> => {
    logger.info('Shutdown signal received.');
    if (electorInstance) {
      await electorInstance.stop();
    }
    await allInstancesNotificationListener.stop();
    process.exit(0);
  };

  process.on('SIGTERM', gracefulShutdown);
  process.on('SIGINT', gracefulShutdown);
};
