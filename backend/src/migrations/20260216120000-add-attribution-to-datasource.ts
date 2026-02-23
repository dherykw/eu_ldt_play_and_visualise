// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { DataTypes, QueryInterface } from 'sequelize';

export const up = async ({ context }: { context: QueryInterface }) => {
  await context.addColumn('datasource', 'attribution', {
    type: DataTypes.STRING,
    allowNull: true,
  });
};

export const down = async ({ context }: { context: QueryInterface }) => {
  await context.removeColumn('datasource', 'attribution');
};
