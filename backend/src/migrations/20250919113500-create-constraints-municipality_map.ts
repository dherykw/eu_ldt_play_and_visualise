// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { QueryInterface } from 'sequelize';

interface ForeignKeyDefinition {
  table: string;
  fields: string[];
  constraintName: string;
  referencedTable: string;
}

function createForeignKeyConfig(
  table: string,
  fields: string[],
  constraintName: string,
  referencedTable: string
): ForeignKeyDefinition {
  return {
    table,
    fields,
    constraintName,
    referencedTable,
  };
}

const foreignKeyDefinitions: ForeignKeyDefinition[] = [
  createForeignKeyConfig(
    'municipality_map',
    ['municipality_id'],
    'municipality_map_municipality_fk',
    'municipality'
  ),
  createForeignKeyConfig(
    'municipality_map',
    ['map_id'],
    'municipality_map_map_fk',
    'map'
  ),
];

export async function up({ context }: { context: QueryInterface }) {
  async function addForeignKeyConstraint(
    tableName: string,
    fields: string[],
    constraintName: string,
    referencedTable: string
  ) {
    await context.addConstraint(tableName, {
      fields,
      type: 'foreign key',
      name: constraintName,
      references: {
        table: referencedTable,
        field: 'id',
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });
  }

  const promises = foreignKeyDefinitions.map((fk) =>
    addForeignKeyConstraint(
      fk.table,
      fk.fields,
      fk.constraintName,
      fk.referencedTable
    )
  );

  await Promise.all(promises);
}

export async function down({ context }: { context: QueryInterface }) {
  const reversedDefinitions = [...foreignKeyDefinitions].reverse();

  const promises = reversedDefinitions.map((fk) =>
    context.removeConstraint(fk.table, fk.constraintName)
  );

  await Promise.all(promises);
}
