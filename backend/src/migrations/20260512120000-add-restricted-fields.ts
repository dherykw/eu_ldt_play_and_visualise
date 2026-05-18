// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2026, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.addColumn('map', 'restricted_read', {
    type: DataTypes.ARRAY(DataTypes.STRING),
    allowNull: true,
  });

  await context.addColumn('map', 'restricted_write', {
    type: DataTypes.ARRAY(DataTypes.STRING),
    allowNull: true,
  });

  await context.addColumn('report', 'restricted_read', {
    type: DataTypes.ARRAY(DataTypes.STRING),
    allowNull: true,
  });

  await context.addColumn('report', 'restricted_write', {
    type: DataTypes.ARRAY(DataTypes.STRING),
    allowNull: true,
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.removeColumn('map', 'restricted_read');
  await context.removeColumn('map', 'restricted_write');
  await context.removeColumn('report', 'restricted_read');
  await context.removeColumn('report', 'restricted_write');
}
