// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.changeColumn('report', 'layers', {
    type: DataTypes.JSONB,
    allowNull: true,
    defaultValue: [],
  });

  await context.changeColumn('report', 'plots', {
    type: DataTypes.JSONB,
    allowNull: true,
    defaultValue: [],
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.changeColumn('report', 'layers', {
    type: DataTypes.JSONB,
    allowNull: false,
    defaultValue: [],
  });

  await context.changeColumn('report', 'plots', {
    type: DataTypes.JSONB,
    allowNull: false,
    defaultValue: [],
  });
}
