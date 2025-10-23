import { ILogger } from './createLogger.js';
import { NotificationCallback } from './pgLockAndListen.js';
import { sharedEventEmitter } from './sharedEventEmitter.js';

export const handleNewNotificationEvent: NotificationCallback = (
  payload: object,
  logger: ILogger
): void => {
  logger.info(`Business logic processing record: ${JSON.stringify(payload)}`);
  sharedEventEmitter.emit('newNotification', payload);
};
