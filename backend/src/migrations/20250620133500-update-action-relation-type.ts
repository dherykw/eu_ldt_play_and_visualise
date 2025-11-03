// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { QueryInterface } from 'sequelize';

export const up = async ({ context }: { context: QueryInterface }) => {
  await context.sequelize.query(`
      ALTER TABLE "assets_changes" 
        ALTER COLUMN "action" TYPE "public"."enum_action_type"
         USING "action"::"text"::"public"."enum_action_type"
    `);
  await context.sequelize.query(`
      ALTER TABLE "assets_lineages" 
        ALTER COLUMN "relation" TYPE "public"."enum_relation_type"
         USING "relation"::"text"::"public"."enum_relation_type"
    `);
};

export const down = async ({ context }: { context: QueryInterface }) => {
  await context.sequelize.query(`
      ALTER TABLE "assets_changes" 
        ALTER COLUMN "action" TYPE VARCHAR(255)
         USING "action"::"text"
    `);
  await context.sequelize.query(`
      ALTER TABLE "assets_lineages" 
        ALTER COLUMN "relation" TYPE VARCHAR(255)
         USING "relation"::"text"
    `);
};
