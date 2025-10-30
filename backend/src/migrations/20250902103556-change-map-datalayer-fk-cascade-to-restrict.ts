// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.removeConstraint('map_datalayer', 'map_datalayer_map_fk');
  await context.removeConstraint('map_datalayer', 'map_datalayer_datalayer_fk');

  await context.addConstraint('map_datalayer', {
    fields: ['map_id'],
    type: 'foreign key',
    name: 'map_datalayer_map_fk',
    references: {
      table: 'map',
      field: 'id',
    },
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  });

  await context.addConstraint('map_datalayer', {
    fields: ['datalayer_id'],
    type: 'foreign key',
    name: 'map_datalayer_datalayer_fk',
    references: {
      table: 'datalayer',
      field: 'id',
    },
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.removeConstraint('map_datalayer', 'map_datalayer_map_fk');
  await context.removeConstraint('map_datalayer', 'map_datalayer_datalayer_fk');

  await context.addConstraint('map_datalayer', {
    fields: ['map_id'],
    type: 'foreign key',
    name: 'map_datalayer_map_fk',
    references: {
      table: 'map',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  await context.addConstraint('map_datalayer', {
    fields: ['datalayer_id'],
    type: 'foreign key',
    name: 'map_datalayer_datalayer_fk',
    references: {
      table: 'datalayer',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
}
