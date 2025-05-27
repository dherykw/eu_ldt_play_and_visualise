import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.createTable('municipality_datasource', {
    municipality_id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false,
    },
    datasource_id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false,
    },
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.dropTable('municipality_datasource');
}
