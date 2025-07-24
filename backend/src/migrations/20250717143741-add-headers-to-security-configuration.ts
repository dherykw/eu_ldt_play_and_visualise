import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.addColumn('security_configuration', 'headers', {
    type: DataTypes.JSONB,
    allowNull: true,
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.removeColumn('security_configuration', 'headers');
}
