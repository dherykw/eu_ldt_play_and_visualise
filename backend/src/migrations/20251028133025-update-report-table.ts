// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.addColumn('report', 'recurrence', {
    type: DataTypes.STRING,
    allowNull: false,
  });

  await context.addColumn('report', 'template', {
    type: DataTypes.TEXT,
    allowNull: false,
  });

  await context.addColumn('report', 'description', {
    type: DataTypes.STRING,
    allowNull: false,
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.removeColumn('report', 'recurrence');
  await context.removeColumn('report', 'template');
  await context.removeColumn('report', 'description');
}
