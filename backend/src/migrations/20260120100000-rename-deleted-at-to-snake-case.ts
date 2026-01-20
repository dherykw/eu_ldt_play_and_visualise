// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.renameColumn('cookies', 'deletedAt', 'deleted_at');
}

export async function down({ context }: { context: QueryInterface }) {
  await context.renameColumn('cookies', 'deleted_at', 'deletedAt');
}
