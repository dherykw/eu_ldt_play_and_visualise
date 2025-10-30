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
    'assets_changes',
    ['action'],
    'fk_assets_changes_action',
    'actions_type'
  ),
  createForeignKeyConfig(
    'assets_changes',
    ['main_asset_id'],
    'fk_assets_changes_main_asset_id',
    'assets'
  ),
  createForeignKeyConfig(
    'assets_lineages',
    ['relation'],
    'fk_assets_lineages_relation',
    'relations_type'
  ),
  createForeignKeyConfig(
    'assets_lineages',
    ['main_asset_id'],
    'fk_assets_lineages_main_asset_id',
    'assets'
  ),
  createForeignKeyConfig(
    'assets_fields',
    ['asset_change_id'],
    'fk_assets_fields_asset_change_id',
    'assets_changes'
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
