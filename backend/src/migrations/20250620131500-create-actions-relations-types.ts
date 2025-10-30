// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 */
import { QueryInterface } from 'sequelize';
import { ActionType, RelationType } from '../types/asset.type.js';
import {
  addAssetsChangesActionConstraint,
  addAssetsLineagesRelationConstraint,
  createActionsTypeTable,
  createRelationsTypeTable,
} from '../utils/assetMigrationsUtils.js';

export const up = async ({ context }: { context: QueryInterface }) => {
  await context.removeConstraint('assets_changes', 'fk_assets_changes_action');
  await context.removeConstraint(
    'assets_lineages',
    'fk_assets_lineages_relation'
  );

  await context.dropTable('actions_type');
  await context.dropTable('relations_type');

  const actionValues = Object.values(ActionType)
    .map((v) => `'${v}'`)
    .join(', ');
  const relationValues = Object.values(RelationType)
    .map((v) => `'${v}'`)
    .join(', ');

  const createEnumActionSql = `
    CREATE TYPE "enum_action_type" AS ENUM(
      ${actionValues}
    );
  `.trim();

  const createEnumRelationSql = `
    CREATE TYPE "enum_relation_type" AS ENUM(
      ${relationValues}
    );
  `.trim();

  await context.sequelize.query(createEnumActionSql);
  await context.sequelize.query(createEnumRelationSql);
};

export const down = async ({ context }: { context: QueryInterface }) => {
  await context.sequelize.query(`DROP TYPE IF EXISTS "enum_action_type";`);
  await context.sequelize.query(`DROP TYPE IF EXISTS "enum_relation_type";`);

  await createActionsTypeTable(context);
  await createRelationsTypeTable(context);

  await addAssetsChangesActionConstraint(context);
  await addAssetsLineagesRelationConstraint(context);
};
