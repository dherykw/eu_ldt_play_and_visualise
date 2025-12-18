// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  const tablesToRename = [
    'plot',
    'report',
    'municipality',
    'security_configuration',
    'cookie_policy',
  ];

  for (const table of tablesToRename) {
    await context.renameColumn(table, 'createdAt', 'created_at');
    await context.renameColumn(table, 'updatedAt', 'updated_at');
  }

  await context.renameColumn('cookies', 'createdAt', 'created_at');
  await context.addColumn('cookies', 'updated_at', {
    type: DataTypes.DATE,
    allowNull: true,
  });
  await context.sequelize.query(
    `UPDATE cookies SET updated_at = created_at WHERE updated_at IS NULL`
  );
  await context.changeColumn('cookies', 'updated_at', {
    type: DataTypes.DATE,
    allowNull: false,
  });
}

export async function down({ context }: { context: QueryInterface }) {
  const tablesToRename = [
    'plot',
    'report',
    'municipality',
    'security_configuration',
    'cookie_policy',
  ];

  for (const table of tablesToRename) {
    await context.renameColumn(table, 'created_at', 'createdAt');
    await context.renameColumn(table, 'updated_at', 'updatedAt');
  }

  await context.renameColumn('cookies', 'created_at', 'createdAt');
  await context.removeColumn('cookies', 'updated_at');
}
