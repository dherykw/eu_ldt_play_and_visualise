import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.createTable('map_plot', {
    map_id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false,
    },
    plot_id: {
      type: DataTypes.UUID,
      primaryKey: true,
      allowNull: false,
    },
    display_order: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.dropTable('map_plot');
}
