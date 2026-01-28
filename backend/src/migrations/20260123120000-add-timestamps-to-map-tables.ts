// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataTypes, QueryInterface, Sequelize } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  const tablesToAddTimestamps = ['map_plot', 'map_datalayer'];

  for (const table of tablesToAddTimestamps) {
    await context.addColumn(table, 'created_at', {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    });

    await context.addColumn(table, 'updated_at', {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
    });
  }
}

export async function down({ context }: { context: QueryInterface }) {
  const tablesToRemoveTimestamps = ['map_plot', 'map_datalayer'];

  for (const table of tablesToRemoveTimestamps) {
    await context.removeColumn(table, 'created_at');
    await context.removeColumn(table, 'updated_at');
  }
}
