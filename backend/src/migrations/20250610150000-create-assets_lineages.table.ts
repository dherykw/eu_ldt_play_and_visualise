// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 */
import { DataTypes, QueryInterface, Sequelize } from 'sequelize';
import { commonLineageChange, commonsFields } from '../types/models.type.js';

export async function up({ context }: { context: QueryInterface }) {
  await context.createTable('assets_lineages', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: Sequelize.literal('uuid_generate_v4()'),
    },
    asset_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    relation: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    ...commonLineageChange,
    ...commonsFields,
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.dropTable('assets_lineages');
}
