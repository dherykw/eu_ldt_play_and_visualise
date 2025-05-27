import { DataTypes, QueryInterface, Sequelize } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.createTable('source_configuration', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: Sequelize.literal('uuid_generate_v4()'),
    },
    datasource_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    source_type_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    url: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.dropTable('source_configuration');
}
