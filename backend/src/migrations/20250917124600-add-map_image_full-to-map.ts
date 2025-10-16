import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.addColumn('map', 'map_image_full', {
    type: DataTypes.TEXT,
    allowNull: false,
    defaultValue: '',
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.removeColumn('map', 'map_image_full');
}
