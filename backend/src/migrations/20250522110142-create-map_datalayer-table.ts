// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.createTable('map_datalayer', {
    map_id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false,
    },
    datalayer_id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false,
    },
    display_order: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.dropTable('map_datalayer');
}
