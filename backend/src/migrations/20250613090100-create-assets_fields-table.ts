import { DataTypes, QueryInterface, Sequelize } from 'sequelize';
import { commonsFields } from '../types/models.type.js';

export async function up({ context }: { context: QueryInterface }) {
  await context.createTable('assets_fields', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: Sequelize.literal('uuid_generate_v4()'),
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    asset_change_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    ...commonsFields,
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.dropTable('assets_fields');
}
