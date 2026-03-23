// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Op } from 'sequelize';
import { Notification } from '../models/notification.model.js';
import { DataLayer } from '../models/dataLayer.model.js';

const ERROR_MESSAGE = 'Invalid request for DataLayer';
const DUPLICATE_CHECK_MS = 30000;

export class NotificationsService {
  private static async findRecentDuplicate(
    dataLayerId: string,
    apiKey: string,
    receivedAt: Date
  ): Promise<Notification | null> {
    const cutoffTime = new Date(receivedAt.getTime() - DUPLICATE_CHECK_MS).toISOString();

    return Notification.findOne({
      where: {
        datalayer_id: dataLayerId,
        api_key: apiKey,
        received_at: {
          [Op.gte]: cutoffTime,
        },
      },
    });
  }

  public static async createNotification(
    dataLayerId: string,
    apiKey: string,
    payload: object | undefined,
    receivedAt: Date
  ): Promise<Notification> {
    const datalayer = await DataLayer.findByPk(dataLayerId);

    if (
      !datalayer ||
      datalayer?.dataValues?.configuration?.api_key !== apiKey
    ) {
      throw new Error(ERROR_MESSAGE);
    }

    const existing = await NotificationsService.findRecentDuplicate(
      dataLayerId,
      apiKey,
      receivedAt
    );
    if (existing) {
      return existing;
    }

    return Notification.create({
      datalayer_id: dataLayerId,
      api_key: apiKey,
      payload: payload ?? {},
      received_at: new Date(receivedAt.toISOString()),
    });
  }

  public static async cleanOldNotifications(olderThan: Date): Promise<number> {
    const deletedCount = await Notification.destroy({
      where: {
        received_at: {
          [Op.lt]: new Date(olderThan.toISOString()),
        },
      },
    });
    return deletedCount;
  }
}

export const notificationsService = new NotificationsService();
