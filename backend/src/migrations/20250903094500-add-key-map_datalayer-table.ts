// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.sequelize.transaction(async (t) => {
    await context.addColumn(
      'map_datalayer',
      'key',
      { type: DataTypes.TEXT, allowNull: true },
      { transaction: t }
    );

    await context.sequelize.query(
      `
      UPDATE "map_datalayer"
      SET "key" = COALESCE(
        (configuration->>'key'),
        (datalayer_id::text || ':' || COALESCE(configuration->>'type',''))
      )
      WHERE "key" IS NULL;
      `,
      { transaction: t }
    );

    await context.sequelize.query(
      `ALTER TABLE "map_datalayer" ALTER COLUMN "key" SET NOT NULL;`,
      { transaction: t }
    );

    await context.sequelize.query(
      `ALTER TABLE "map_datalayer" DROP CONSTRAINT "map_datalayer_pkey";`,
      { transaction: t }
    );
    await context.sequelize.query(
      `ALTER TABLE "map_datalayer" ADD PRIMARY KEY ("map_id","datalayer_id","key");`,
      { transaction: t }
    );
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.sequelize.transaction(async (t) => {
    await context.sequelize.query(
      `ALTER TABLE "map_datalayer" DROP CONSTRAINT "map_datalayer_pkey";`,
      { transaction: t }
    );
    await context.sequelize.query(
      `ALTER TABLE "map_datalayer" ADD PRIMARY KEY ("map_id","datalayer_id");`,
      { transaction: t }
    );

    await context.removeColumn('map_datalayer', 'key', { transaction: t });
  });
}
