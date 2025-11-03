// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/db.js';

interface NotificationAttributes {
  id: number;
  datalayer_id: string;
  api_key: string;
  payload: object;
  received_at: Date;
}

interface NotificationCreationAttributes
  extends Optional<NotificationAttributes, 'id'> {}

class Notification
  extends Model<NotificationAttributes, NotificationCreationAttributes>
  implements NotificationAttributes
{
  declare id: number;

  declare datalayer_id: string;

  declare api_key: string;

  declare payload: object;

  declare received_at: Date;
}

Notification.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    datalayer_id: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    api_key: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    payload: {
      type: DataTypes.JSONB,
      allowNull: false,
    },
    received_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'notifications',
    timestamps: false,
  }
);

export { Notification };
