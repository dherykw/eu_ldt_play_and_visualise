// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { QueryInterface, DataTypes } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.removeConstraint(
    'municipality_datasource',
    'municipality_datasource_municipality_fk'
  );

  await context.removeConstraint(
    'municipality_datasource',
    'municipality_datasource_datasource_fk'
  );

  await context.dropTable('municipality_datasource');
}

export async function down({ context }: { context: QueryInterface }) {
  await context.createTable('municipality_datasource', {
    municipality_id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false,
    },
    datasource_id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false,
    },
  });

  await context.addConstraint('municipality_datasource', {
    fields: ['municipality_id'],
    type: 'foreign key',
    name: 'municipality_datasource_municipality_fk',
    references: {
      table: 'municipality',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  await context.addConstraint('municipality_datasource', {
    fields: ['datasource_id'],
    type: 'foreign key',
    name: 'municipality_datasource_datasource_fk',
    references: {
      table: 'datasource',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
}
