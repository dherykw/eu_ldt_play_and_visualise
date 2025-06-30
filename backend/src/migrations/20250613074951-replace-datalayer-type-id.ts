import { DataTypes, QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  await context.removeColumn('datalayer', 'type_id');

  await context.addColumn('datalayer', 'type', {
    type: DataTypes.STRING,
    allowNull: false,
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.removeColumn('datalayer', 'type');

  await context.addColumn('datalayer', 'type_id', {
    type: DataTypes.UUID,
    allowNull: false,
  });
}
