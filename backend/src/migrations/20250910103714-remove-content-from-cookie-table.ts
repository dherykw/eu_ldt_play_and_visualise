import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.removeColumn('cookies', 'content');
}

export async function down({ context }: { context: QueryInterface }) {
  await context.addColumn('cookies', 'content', {
    type: DataTypes.STRING,
    allowNull: false,
  });
}
