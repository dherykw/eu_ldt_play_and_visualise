// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Op } from 'sequelize';
import { NotificationsService } from '../../../src/services/notifications.service.js';
import { Notification } from '../../../src/models/notification.model.js';
import { DataLayer } from '../../../src/models/dataLayer.model.js';

vi.mock('../../../src/models/notification.model.js', () => ({
  Notification: {
    create: vi.fn(),
    destroy: vi.fn(),
    findOne: vi.fn(),
  },
}));

vi.mock('../../../src/models/dataLayer.model.js', () => ({
  DataLayer: {
    findByPk: vi.fn(),
  },
}));

const mockNotificationCreate = vi.mocked(Notification.create);
const mockNotificationDestroy = vi.mocked(Notification.destroy);
const mockNotificationFindOne = vi.mocked(Notification.findOne);
const mockDataLayerFindByPk = vi.mocked(DataLayer.findByPk);

describe('NotificationsService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createNotification', () => {
    const dataLayerId = 'testDatalayerId';
    const apiKey = `testApiKey-${Date.now()}`;
    const payload = { key: 'value' };
    const receivedAt = new Date();

    const mockDataLayer = {
      id: dataLayerId,
      name: 'Test DataLayer',
      datasource_id: 'someDataSourceId',
      owner_id: 'someOwnerId',
      scope_id: 'someScopeId',
      type: 'someType',
      dataValues: {
        configuration: { api_key: apiKey },
      },
    };

    it('should create a new notification and return it if datalayer and api key are valid', async () => {
      mockDataLayerFindByPk.mockResolvedValue(mockDataLayer as any);
      mockNotificationFindOne.mockResolvedValue(null);
      const mockNotification = {
        id: 1,
        datalayer_id: dataLayerId,
        api_key: apiKey,
        payload,
        received_at: receivedAt,
      };
      mockNotificationCreate.mockResolvedValue(mockNotification as any);

      const result = await NotificationsService.createNotification(
        dataLayerId,
        apiKey,
        payload,
        receivedAt
      );

      expect(mockDataLayerFindByPk).toHaveBeenCalledWith(dataLayerId);
      expect(mockNotificationCreate).toHaveBeenCalledWith({
        datalayer_id: dataLayerId,
        api_key: apiKey,
        payload,
        received_at: receivedAt,
      });
      expect(result).toEqual(mockNotification);
    });

    it('should return existing notification if duplicate found within 60 seconds', async () => {
      mockDataLayerFindByPk.mockResolvedValue(mockDataLayer as any);
      const existingNotification = {
        id: 999,
        datalayer_id: dataLayerId,
        api_key: apiKey,
        payload: { different: 'payload' },
        received_at: new Date(receivedAt.getTime() - 30000),
      };
      mockNotificationFindOne.mockResolvedValue(existingNotification as any);

      const result = await NotificationsService.createNotification(
        dataLayerId,
        apiKey,
        payload,
        receivedAt
      );

      expect(mockDataLayerFindByPk).toHaveBeenCalledWith(dataLayerId);
      expect(mockNotificationFindOne).toHaveBeenCalled();
      expect(mockNotificationCreate).not.toHaveBeenCalled();
      expect(result).toEqual(existingNotification);
    });

    it('should create a notification with empty object when payload is undefined', async () => {
      mockDataLayerFindByPk.mockResolvedValue(mockDataLayer as any);
      mockNotificationFindOne.mockResolvedValue(null);
      const mockNotification = {
        id: 1,
        datalayer_id: dataLayerId,
        api_key: apiKey,
        payload: {},
        received_at: receivedAt,
      };
      mockNotificationCreate.mockResolvedValue(mockNotification as any);

      const result = await NotificationsService.createNotification(
        dataLayerId,
        apiKey,
        undefined,
        receivedAt
      );

      expect(mockDataLayerFindByPk).toHaveBeenCalledWith(dataLayerId);
      expect(mockNotificationCreate).toHaveBeenCalledWith({
        datalayer_id: dataLayerId,
        api_key: apiKey,
        payload: {},
        received_at: receivedAt,
      });
      expect(result).toEqual(mockNotification);
    });

    it('should throw an error if datalayer is not found', async () => {
      mockDataLayerFindByPk.mockResolvedValue(null);

      await expect(
        NotificationsService.createNotification(
          dataLayerId,
          apiKey,
          payload,
          receivedAt
        )
      ).rejects.toThrow(`Invalid request for DataLayer`);
      expect(mockDataLayerFindByPk).toHaveBeenCalledWith(dataLayerId);
      expect(mockNotificationCreate).not.toHaveBeenCalled();
    });

    it('should throw an error if api key is invalid', async () => {
      mockDataLayerFindByPk.mockResolvedValue({
        ...mockDataLayer,
        dataValues: {
          ...mockDataLayer.dataValues,
          configuration: { api_key: `wrongApiKey-${Date.now()}` },
        },
      } as any);

      await expect(
        NotificationsService.createNotification(
          dataLayerId,
          apiKey,
          payload,
          receivedAt
        )
      ).rejects.toThrow('Invalid request for DataLayer');
      expect(mockDataLayerFindByPk).toHaveBeenCalledWith(dataLayerId);
      expect(mockNotificationCreate).not.toHaveBeenCalled();
    });
  });

  describe('cleanOldNotifications', () => {
    it('should delete notifications older than the specified date', async () => {
      const olderThanDate = new Date();
      const deletedCount = 5;
      mockNotificationDestroy.mockResolvedValue(deletedCount);

      const result =
        await NotificationsService.cleanOldNotifications(olderThanDate);

      expect(mockNotificationDestroy).toHaveBeenCalledWith({
        where: {
          received_at: {
            [Op.lt]: olderThanDate,
          },
        },
      });
      expect(result).toBe(deletedCount);
    });
  });
});
