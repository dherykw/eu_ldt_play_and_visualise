// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.addColumn('map', 'map_image', {
    type: DataTypes.TEXT,
    allowNull: false,
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.removeColumn('map', 'map_image');
}
