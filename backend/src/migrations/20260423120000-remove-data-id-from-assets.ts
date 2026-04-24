// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2026, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  const tableDescription = await context.describeTable('assets');
  if (tableDescription.data_id) {
    await context.removeColumn('assets', 'data_id');
  }
}

export async function down({ context }: { context: QueryInterface }) {
  const tableDescription = await context.describeTable('assets');
  if (!tableDescription.data_id) {
    await context.addColumn('assets', 'data_id', {
      type: DataTypes.UUID,
      allowNull: true,
    });
    
    await context.sequelize.query(
      'UPDATE assets SET data_id = id'
    );  
  }
}
