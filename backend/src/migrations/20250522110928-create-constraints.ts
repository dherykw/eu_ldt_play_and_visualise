import { QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  async function addForeignKeyConstraint(
    tableName: string,
    fields: string[],
    constraintName: string,
    referencedTable: string
  ) {
    await context.addConstraint(tableName, {
      fields,
      type: 'foreign key',
      name: constraintName,
      references: {
        table: referencedTable,
        field: 'id',
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    });
  }

  // Cookie_policy constraints
  await addForeignKeyConstraint(
    'cookie_policy',
    ['cookie_id'],
    'cookie_policy_cookie_fk',
    'cookies'
  );

  // User-Municipality constraints
  await addForeignKeyConstraint(
    'user_municipality',
    ['municipality_id'],
    'user_municipality_municipality_fk',
    'municipality'
  );

  // Municipality-DataSource constraints
  await addForeignKeyConstraint(
    'municipality_datasource',
    ['municipality_id'],
    'municipality_datasource_municipality_fk',
    'municipality'
  );

  await addForeignKeyConstraint(
    'municipality_datasource',
    ['datasource_id'],
    'municipality_datasource_datasource_fk',
    'datasource'
  );

  // DataLayer constraints
  await addForeignKeyConstraint(
    'datalayer',
    ['datasource_id'],
    'datalayer_datasource_fk',
    'datasource'
  );

  await addForeignKeyConstraint(
    'datalayer',
    ['scope_id'],
    'datalayer_datalayer_scope_fk',
    'datalayer_scope'
  );

  // DatalayerScope constraints
  await addForeignKeyConstraint(
    'datalayer_scope',
    ['municipality_id'],
    'datalayer_scope_municipality_fk',
    'municipality'
  );

  // Map-Datalayer constraints
  await addForeignKeyConstraint(
    'map_datalayer',
    ['map_id'],
    'map_datalayer_map_fk',
    'map'
  );

  await addForeignKeyConstraint(
    'map_datalayer',
    ['datalayer_id'],
    'map_datalayer_datalayer_fk',
    'datalayer'
  );

  // Plot constraints
  await addForeignKeyConstraint(
    'plot',
    ['data_layer_id'],
    'plot_datalayer_fk',
    'datalayer'
  );

  // Map-Plot constraints
  await addForeignKeyConstraint(
    'map_plot',
    ['map_id'],
    'map_plot_map_fk',
    'map'
  );

  await addForeignKeyConstraint(
    'map_plot',
    ['plot_id'],
    'map_plot_plot_fk',
    'plot'
  );

  // Report constraints
  await addForeignKeyConstraint('report', ['map_id'], 'report_map_fk', 'map');

  // SecurityConfiguration constraints
  await addForeignKeyConstraint(
    'security_configuration',
    ['datasource_id'],
    'security_configuration_datasource_fk',
    'datasource'
  );

  await addForeignKeyConstraint(
    'security_configuration',
    ['security_type_id'],
    'security_configuration_security_type_fk',
    'security_type'
  );

  // SourceConfiguration constraints
  await addForeignKeyConstraint(
    'source_configuration',
    ['datasource_id'],
    'source_configuration_datasource_fk',
    'datasource'
  );

  await addForeignKeyConstraint(
    'source_configuration',
    ['source_type_id'],
    'source_configuration_source_type_fk',
    'source_type'
  );
}

export async function down({ context }: { context: QueryInterface }) {
  // Remove constraints in reverse order
  await context.removeConstraint(
    'source_configuration',
    'source_configuration_source_type_fk'
  );
  await context.removeConstraint(
    'source_configuration',
    'source_configuration_datasource_fk'
  );
  await context.removeConstraint(
    'security_configuration',
    'security_configuration_security_type_fk'
  );
  await context.removeConstraint(
    'security_configuration',
    'security_configuration_datasource_fk'
  );
  await context.removeConstraint('report', 'report_user_fk');
  await context.removeConstraint('report', 'report_map_fk');
  await context.removeConstraint('map_plot', 'map_plot_plot_fk');
  await context.removeConstraint('map_plot', 'map_plot_map_fk');
  await context.removeConstraint('plot', 'plot_user_fk');
  await context.removeConstraint('plot', 'plot_datalayer_fk');
  await context.removeConstraint('map_datalayer', 'map_datalayer_datalayer_fk');
  await context.removeConstraint('map_datalayer', 'map_datalayer_map_fk');
  await context.removeConstraint('map', 'map_user_fk');
  await context.removeConstraint(
    'datalayer_scope',
    'datalayer_scope_municipality_fk'
  );
  await context.removeConstraint('datalayer', 'datalayer_source_type_fk');
  await context.removeConstraint('datalayer', 'datalayer_user_fk');
  await context.removeConstraint('datalayer', 'datalayer_datalayer_scope_fk');
  await context.removeConstraint('datalayer', 'datalayer_datasource_fk');
  await context.removeConstraint(
    'municipality_datasource',
    'municipality_datasource_datasource_fk'
  );
  await context.removeConstraint(
    'municipality_datasource',
    'municipality_datasource_municipality_fk'
  );
  await context.removeConstraint(
    'user_municipality',
    'user_municipality_user_fk'
  );
  await context.removeConstraint(
    'user_municipality',
    'user_municipality_municipality_fk'
  );
  await context.removeConstraint('cookie_policy', 'cookie_policy_user_fk');
  await context.removeConstraint('cookie_policy', 'cookie_policy_cookie_fk');
}
