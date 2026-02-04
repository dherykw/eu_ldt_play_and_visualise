// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { ClientConfig } from 'pg';
import { ILogger } from '../tasks-manager/createLogger.js';
import { createPostgresNotificationListener } from '../tasks-manager/pgLockAndListen.js';
export const EVENTS = {
  NEW_NOTIFICATION: 'new_notification',
};

export interface NotificationServiceDependencies {
  logger: ILogger;
  postgresNotificationListener: typeof createPostgresNotificationListener;
  handleNewNotification: (record: object) => void;
}

let notificationListener: any = null;

export const startNotificationService = async (
  deps: NotificationServiceDependencies,
  dbConfig: ClientConfig
): Promise<void> => {
  const { logger, postgresNotificationListener, handleNewNotification } = deps;

  try {
    notificationListener = postgresNotificationListener(dbConfig, logger);

    await notificationListener.listen(
      [EVENTS.NEW_NOTIFICATION],
      (record: object) => handleNewNotification(record)
    );

    logger.info('Notification service started');
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.info(
      `Failed to start notification service: ${message}. The service will not be available.`
    );
    notificationListener = null;
  }
};

export const stopNotificationService = async (): Promise<void> => {
  if (notificationListener) {
    await notificationListener.stop();
    notificationListener = null;
  }
};
