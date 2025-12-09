// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.addColumn('report', 'next_run', {
    type: DataTypes.DATE,
    allowNull: true,
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.removeColumn('report', 'next_run');
}
