// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.changeColumn('assets_fields', 'name', {
    type: DataTypes.TEXT,
    allowNull: false,
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.changeColumn('assets_fields', 'name', {
    type: DataTypes.STRING,
    allowNull: false,
  });
}
