// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Op } from 'sequelize';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { Notification } from '../models/notification.model.js';
import { DataLayer } from '../models/dataLayer.model.js';

const ERROR_MESSAGE = 'Invalid request for DataLayer';

export class NotificationsService {
  public static async createNotification(
    dataLayerId: string,
    apiKey: string,
    payload: object | null,
    receivedAt: Date
  ): Promise<Notification> {
    const datalayer = await DataLayer.findByPk(dataLayerId);

    if (
      !datalayer ||
      datalayer?.dataValues?.configuration?.api_key !== apiKey
    ) {
      const error = new Error(ERROR_MESSAGE);
      (error as any).statusCode = HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST;
      throw error;
    }

    const notification = await Notification.create({
      datalayer_id: dataLayerId,
      api_key: apiKey,
      payload: payload ?? {},
      received_at: receivedAt,
    });
    return notification;
  }

  public static async cleanOldNotifications(olderThan: Date): Promise<number> {
    const deletedCount = await Notification.destroy({
      where: {
        received_at: {
          [Op.lt]: olderThan,
        },
      },
    });
    return deletedCount;
  }
}

export const notificationsService = new NotificationsService();
