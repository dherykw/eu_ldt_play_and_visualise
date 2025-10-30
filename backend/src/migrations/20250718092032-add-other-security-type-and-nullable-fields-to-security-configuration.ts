// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.changeColumn('security_configuration', 'auth_server', {
    type: DataTypes.STRING,
    allowNull: true,
  });
  await context.changeColumn('security_configuration', 'client_id', {
    type: DataTypes.STRING,
    allowNull: true,
  });
  await context.changeColumn('security_configuration', 'client_secret', {
    type: DataTypes.STRING,
    allowNull: true,
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.changeColumn('security_configuration', 'auth_server', {
    type: DataTypes.STRING,
    allowNull: false,
  });
  await context.changeColumn('security_configuration', 'client_id', {
    type: DataTypes.STRING,
    allowNull: false,
  });
  await context.changeColumn('security_configuration', 'client_secret', {
    type: DataTypes.STRING,
    allowNull: false,
  });
}
