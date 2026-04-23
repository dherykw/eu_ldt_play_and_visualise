// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { QueryInterface } from 'sequelize';

export const up = async ({ context }: { context: QueryInterface }) => {
  await context.sequelize.query('DELETE FROM assets');
  await context.sequelize.query('DELETE FROM map');
  await context.sequelize.query('DELETE FROM datasource');
  await context.sequelize.query('DELETE FROM municipality');
  await context.sequelize.query('DELETE FROM notifications');

  await context.sequelize.query(`
    ALTER TYPE "enum_relation_type" ADD VALUE IF NOT EXISTS 'USES';
  `);
};

export const down = async ({ context }: { context: QueryInterface }) => {
  // This changes cannot be reverted
};
