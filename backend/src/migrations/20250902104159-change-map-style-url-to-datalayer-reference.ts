import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.removeColumn('map', 'style_url');

  await context.addColumn('map', 'style_url', {
    type: DataTypes.UUID,
    allowNull: false,
  });

  await context.addConstraint('map', {
    fields: ['style_url'],
    type: 'foreign key',
    name: 'map_style_url_datalayer_fk',
    references: {
      table: 'datalayer',
      field: 'id',
    },
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.removeConstraint('map', 'map_style_url_datalayer_fk');

  await context.removeColumn('map', 'style_url');

  await context.addColumn('map', 'style_url', {
    type: DataTypes.TEXT,
    allowNull: false,
  });
}
