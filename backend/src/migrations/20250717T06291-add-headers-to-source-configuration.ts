// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { QueryInterface, DataTypes } from 'sequelize';

export const up = async ({ context }: { context: QueryInterface }) => {
  await context.addColumn('source_configuration', 'headers', {
    type: DataTypes.JSONB,
    allowNull: true,
  });
};

export const down = async ({ context }: { context: QueryInterface }) => {
  await context.removeColumn('source_configuration', 'headers');
};
