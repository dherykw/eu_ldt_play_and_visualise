// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { NotificationCallback } from '../tasks-manager/pgLockAndListen.js';
import { sharedEventEmitter } from './sharedEventEmitter.js';
import { NotificationsService } from '../../services/notifications.service.js';

export const handleNewNotificationEvent: NotificationCallback = (
  record: object
): void => {
  sharedEventEmitter.emit('newNotification', record);
  const olderThan = new Date(Date.now() - 60 * 60 * 1000); // 1 hour ago
  NotificationsService.cleanOldNotifications(olderThan);
};
