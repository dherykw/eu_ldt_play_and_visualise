// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.removeColumn('map_plot', 'display_order');

  await context.addColumn('map_plot', 'configuration', {
    type: DataTypes.JSONB,
    allowNull: false,
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.removeColumn('map_plot', 'configuration');

  await context.addColumn('map_plot', 'display_order', {
    type: DataTypes.INTEGER,
    allowNull: false,
  });
}
