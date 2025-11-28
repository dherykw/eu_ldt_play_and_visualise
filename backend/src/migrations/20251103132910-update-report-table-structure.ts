// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { DataTypes, QueryInterface } from 'sequelize';

export async function up({
  context,
}: {
  context: QueryInterface;
}): Promise<void> {
  await context.addColumn('report', 'scope', {
    type: DataTypes.ENUM('PRIVATE', 'RESTRICTED', 'PUBLIC'),
    allowNull: true,
  });

  await context.addColumn('report', 'layers', {
    type: DataTypes.JSONB,
    allowNull: true,
    defaultValue: [],
  });

  await context.addColumn('report', 'plots', {
    type: DataTypes.JSONB,
    allowNull: true,
    defaultValue: [],
  });

  await context.renameColumn('report', 'recurrence', 'frecuency');

  await context.removeColumn('report', 'template');
  await context.removeColumn('report', 'content');
  await context.removeColumn('report', 'configuration');

  await context.changeColumn('report', 'scope', {
    type: DataTypes.ENUM('PRIVATE', 'RESTRICTED', 'PUBLIC'),
    allowNull: false,
  });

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

export async function down({
  context,
}: {
  context: QueryInterface;
}): Promise<void> {
  await context.addColumn('report', 'template', {
    type: DataTypes.TEXT,
    allowNull: false,
    defaultValue: '',
  });

  await context.addColumn('report', 'content', {
    type: DataTypes.JSONB,
    allowNull: false,
    defaultValue: {},
  });

  await context.addColumn('report', 'configuration', {
    type: DataTypes.JSONB,
    allowNull: false,
    defaultValue: {},
  });

  await context.renameColumn('report', 'frecuency', 'recurrence');

  await context.removeColumn('report', 'scope');
  await context.removeColumn('report', 'layers');
  await context.removeColumn('report', 'plots');
}
