import { QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.renameColumn('map', 'data', 'style_url');
}

export async function down({ context }: { context: QueryInterface }) {
  await context.renameColumn('map', 'style_url', 'data');
}
