// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { DataTypes } from 'sequelize';
import { Notification } from '../../../src/models/notification.model.js';
import { sequelize } from '../../../src/config/db.js';

describe('Notification Model', () => {
  const initSpy = vi.spyOn(Notification, 'init');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Initialization', () => {
    it('should call init ', () => {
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

      expect(initSpy).toHaveBeenCalledOnce();
    });
  });
});
