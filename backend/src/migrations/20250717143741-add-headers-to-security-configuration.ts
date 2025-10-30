// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.addColumn('security_configuration', 'headers', {
    type: DataTypes.JSONB,
    allowNull: true,
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.removeColumn('security_configuration', 'headers');
}
