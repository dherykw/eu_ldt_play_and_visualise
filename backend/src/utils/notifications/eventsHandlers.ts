import { ILogger } from './createLogger';
import { NotificationCallback } from './pgLockAndListen';

export const handleNewNotificationEvent: NotificationCallback = (
  payload: object,
  logger: ILogger
): void => {
  logger.info(`Business logic processing record: ${JSON.stringify(payload)}`);
};
