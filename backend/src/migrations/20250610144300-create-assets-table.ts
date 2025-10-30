// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 */
import { DataTypes, QueryInterface, Sequelize } from 'sequelize';
import { commonAsset } from '../types/models.type.js';

export async function up({ context }: { context: QueryInterface }) {
  await context.createTable('assets', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: Sequelize.literal('uuid_generate_v4()'),
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    type: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    ...commonAsset,
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.dropTable('assets');
}
