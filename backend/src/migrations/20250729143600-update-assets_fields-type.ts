import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.changeColumn('assets_fields', 'name', {
    type: DataTypes.TEXT,
    allowNull: false,
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.changeColumn('assets_fields', 'name', {
    type: DataTypes.STRING,
    allowNull: false,
  });
}
