// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi } from 'vitest';
import { handleNewNotificationEvent } from '../../../../src/utils/notifications/eventsHandlers.js';
import { sharedEventEmitter } from '../../../../src/utils/notifications/sharedEventEmitter.js';
import { NotificationsService } from '../../../../src/services/notifications.service.js';

describe('handleNewNotificationEvent', () => {
  it('should log the business logic processing with the given payload and emit a newNotification event', async () => {
    const payload = { id: 1, name: 'test' };

    vi.spyOn(sharedEventEmitter, 'emit');
    vi.spyOn(NotificationsService, 'cleanOldNotifications').mockResolvedValue(
      1
    );

    await handleNewNotificationEvent(payload);

    expect(sharedEventEmitter.emit).toHaveBeenCalledWith(
      'newNotification',
      payload
    );
    expect(NotificationsService.cleanOldNotifications).toHaveBeenCalled();
  });

  it('should call cleanOldNotifications with a date one hour ago', async () => {
    vi.spyOn(NotificationsService, 'cleanOldNotifications').mockResolvedValue(
      1
    );
    const mockDate = new Date();
    vi.setSystemTime(mockDate);

    await handleNewNotificationEvent({});

    const expectedDate = new Date(mockDate.getTime() - 60 * 60 * 1000);
    expect(NotificationsService.cleanOldNotifications).toHaveBeenCalledWith(
      expectedDate
    );
  });
});
