// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DataTypes, QueryInterface, Sequelize } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.createTable('instance', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: Sequelize.literal('uuid_generate_v4()'),
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: Sequelize.literal('NOW()'),
    },
    report_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'report',
        key: 'id',
      },
      onDelete: 'CASCADE',
    },
  });

  await context.addIndex('instance', ['report_id']);
  await context.addIndex('instance', ['created_at']);
}

export async function down({ context }: { context: QueryInterface }) {
  await context.dropTable('instance');
}
