// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.removeColumn('map', 'configuration');

  await context.removeColumn('map', 'createdAt');

  await context.removeColumn('map', 'updatedAt');

  await context.addColumn('map', 'description', {
    type: DataTypes.STRING,
    allowNull: false,
  });

  await context.addColumn('map', 'data', {
    type: DataTypes.STRING,
    allowNull: false,
  });

  await context.addColumn('map', 'created_at', {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  });

  await context.addColumn('map', 'updated_at', {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.removeColumn('map', 'description');

  await context.removeColumn('map', 'data');

  await context.removeColumn('map', 'created_at');

  await context.removeColumn('map', 'updated_at');

  await context.addColumn('map', 'configuration', {
    type: DataTypes.JSONB,
    allowNull: false,
  });

  await context.addColumn('map', 'createdAt', {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  });

  await context.addColumn('map', 'updatedAt', {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  });
}
