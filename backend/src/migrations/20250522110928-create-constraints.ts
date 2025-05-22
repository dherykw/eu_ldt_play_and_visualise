import { QueryInterface } from 'sequelize';

export async function up({ context }: { context: QueryInterface }) {
  // Cookie_policy constraints
  await context.addConstraint('cookie_policy', {
    fields: ['cookie_id'],
    type: 'foreign key',
    name: 'cookie_policy_cookie_fk',
    references: {
      table: 'cookies',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  // User-Municipality constraints
  await context.addConstraint('user_municipality', {
    fields: ['municipality_id'],
    type: 'foreign key',
    name: 'user_municipality_municipality_fk',
    references: {
      table: 'municipality',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  // Municipality-DataSource constraints
  await context.addConstraint('municipality_datasource', {
    fields: ['municipality_id'],
    type: 'foreign key',
    name: 'municipality_datasource_municipality_fk',
    references: {
      table: 'municipality',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  await context.addConstraint('municipality_datasource', {
    fields: ['datasource_id'],
    type: 'foreign key',
    name: 'municipality_datasource_datasource_fk',
    references: {
      table: 'datasource',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  // DataLayer constraints
  await context.addConstraint('datalayer', {
    fields: ['datasource_id'],
    type: 'foreign key',
    name: 'datalayer_datasource_fk',
    references: {
      table: 'datasource',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  await context.addConstraint('datalayer', {
    fields: ['scope_id'],
    type: 'foreign key',
    name: 'datalayer_datalayer_scope_fk',
    references: {
      table: 'datalayer_scope',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  await context.addConstraint('datalayer', {
    fields: ['type_id'],
    type: 'foreign key',
    name: 'datalayer_source_type_fk',
    references: {
      table: 'source_type',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  // DatalayerScope constraints
  await context.addConstraint('datalayer_scope', {
    fields: ['municipality_id'],
    type: 'foreign key',
    name: 'datalayer_scope_municipality_fk',
    references: {
      table: 'municipality',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  // Map-Datalayer constraints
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

  // Plot constraints
  await context.addConstraint('plot', {
    fields: ['data_layer_id'],
    type: 'foreign key',
    name: 'plot_datalayer_fk',
    references: {
      table: 'datalayer',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  // Map-Plot constraints
  await context.addConstraint('map_plot', {
    fields: ['map_id'],
    type: 'foreign key',
    name: 'map_plot_map_fk',
    references: {
      table: 'map',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  await context.addConstraint('map_plot', {
    fields: ['plot_id'],
    type: 'foreign key',
    name: 'map_plot_plot_fk',
    references: {
      table: 'plot',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  // Report constraints
  await context.addConstraint('report', {
    fields: ['map_id'],
    type: 'foreign key',
    name: 'report_map_fk',
    references: {
      table: 'map',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  // SecurityConfiguration constraints
  await context.addConstraint('security_configuration', {
    fields: ['datasource_id'],
    type: 'foreign key',
    name: 'security_configuration_datasource_fk',
    references: {
      table: 'datasource',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  await context.addConstraint('security_configuration', {
    fields: ['security_type_id'],
    type: 'foreign key',
    name: 'security_configuration_security_type_fk',
    references: {
      table: 'security_type',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  // SourceConfiguration constraints
  await context.addConstraint('source_configuration', {
    fields: ['datasource_id'],
    type: 'foreign key',
    name: 'source_configuration_datasource_fk',
    references: {
      table: 'datasource',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });

  await context.addConstraint('source_configuration', {
    fields: ['source_type_id'],
    type: 'foreign key',
    name: 'source_configuration_source_type_fk',
    references: {
      table: 'source_type',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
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
