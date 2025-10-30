// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.removeColumn('map', 'style_url');

  await context.addColumn('map', 'style_url', {
    type: DataTypes.UUID,
    allowNull: true,
  });

  await context.addConstraint('map', {
    fields: ['style_url'],
    type: 'foreign key',
    name: 'map_style_url_datalayer_fk',
    references: {
      table: 'datalayer',
      field: 'id',
    },
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.removeConstraint('map', 'map_style_url_datalayer_fk');

  await context.removeColumn('map', 'style_url');

  await context.addColumn('map', 'style_url', {
    type: DataTypes.TEXT,
    allowNull: false,
  });
}
