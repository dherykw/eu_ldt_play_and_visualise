// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DataTypes, QueryInterface, Sequelize } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.removeConstraint('datalayer', 'datalayer_datalayer_scope_fk');
  await context.removeColumn('datalayer', 'scope_id');
  await context.dropTable('datalayer_scope');
}

export async function down({ context }: { context: QueryInterface }) {
  // Recreate datalayer_scope table
  await context.createTable('datalayer_scope', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: Sequelize.literal('uuid_generate_v4()'),
    },
    scope_type: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    municipality_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
  });

  // Add scope_id column back to datalayer table
  await context.addColumn('datalayer', 'scope_id', {
    type: DataTypes.UUID,
    allowNull: false,
  });

  // Recreate foreign key constraint on datalayer table
  await context.addConstraint('datalayer', {
    fields: ['scope_id'],
    type: 'foreign key',
    name: 'datalayer_datalayer_scope_fk',
    references: {
      table: 'datalayer_scope',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
}
