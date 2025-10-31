// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { QueryInterface } from 'sequelize';

export const up = async ({ context }: { context: QueryInterface }) => {
  await context.sequelize.query(`
      ALTER TABLE "source_configuration" 
        ALTER COLUMN "source_type_id" TYPE "public"."enum_source_type"
         USING "source_type_id"::"text"::"public"."enum_source_type"
    `);
  await context.sequelize.query(`
      ALTER TABLE "security_configuration" 
        ALTER COLUMN "security_type_id" TYPE "public"."enum_security_type"
         USING "security_type_id"::"text"::"public"."enum_security_type"
    `);
};

export const down = async ({ context }: { context: QueryInterface }) => {
  await context.sequelize.query(`
      ALTER TABLE "source_configuration" 
        ALTER COLUMN "source_type_id" TYPE VARCHAR(255)
         USING "security_type_id"::"text"
    `);
  await context.sequelize.query(`
      ALTER TABLE "security_configuration" 
        ALTER COLUMN "security_type_id" TYPE VARCHAR(255)
         USING "security_type_id"::"text"
    `);
};
