import { QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  // Eliminar las constraints existentes con CASCADE
  await context.removeConstraint('map_datalayer', 'map_datalayer_map_fk');
  await context.removeConstraint('map_datalayer', 'map_datalayer_datalayer_fk');

  // Recrear las constraints con RESTRICT
  await context.addConstraint('map_datalayer', {
    fields: ['map_id'],
    type: 'foreign key',
    name: 'map_datalayer_map_fk',
    references: {
      table: 'map',
      field: 'id',
    },
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  });

  await context.addConstraint('map_datalayer', {
    fields: ['datalayer_id'],
    type: 'foreign key',
    name: 'map_datalayer_datalayer_fk',
    references: {
      table: 'datalayer',
      field: 'id',
    },
    onDelete: 'RESTRICT',
    onUpdate: 'CASCADE',
  });
}

export async function down({ context }: { context: QueryInterface }) {
  // Eliminar las constraints con RESTRICT
  await context.removeConstraint('map_datalayer', 'map_datalayer_map_fk');
  await context.removeConstraint('map_datalayer', 'map_datalayer_datalayer_fk');

  // Restaurar las constraints originales con CASCADE
  await context.addConstraint('map_datalayer', {
    fields: ['map_id'],
    type: 'foreign key',
    name: 'map_datalayer_map_fk',
    references: {
      table: 'map',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  await context.addConstraint('map_datalayer', {
    fields: ['datalayer_id'],
    type: 'foreign key',
    name: 'map_datalayer_datalayer_fk',
    references: {
      table: 'datalayer',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
}
