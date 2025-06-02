import { QueryInterface } from 'sequelize';

const foreignKeyDefinitions = [
  {
    table: 'cookie_policy',
    fields: ['cookie_id'],
    constraintName: 'cookie_policy_cookie_fk',
    referencedTable: 'cookies',
  },
  {
    table: 'user_municipality',
    fields: ['municipality_id'],
    constraintName: 'user_municipality_municipality_fk',
    referencedTable: 'municipality',
  },
  {
    table: 'municipality_datasource',
    fields: ['municipality_id'],
    constraintName: 'municipality_datasource_municipality_fk',
    referencedTable: 'municipality',
  },
  {
    table: 'municipality_datasource',
    fields: ['datasource_id'],
    constraintName: 'municipality_datasource_datasource_fk',
    referencedTable: 'datasource',
  },
  {
    table: 'datalayer',
    fields: ['datasource_id'],
    constraintName: 'datalayer_datasource_fk',
    referencedTable: 'datasource',
  },
  {
    table: 'datalayer',
    fields: ['scope_id'],
    constraintName: 'datalayer_datalayer_scope_fk',
    referencedTable: 'datalayer_scope',
  },
  {
    table: 'datalayer_scope',
    fields: ['municipality_id'],
    constraintName: 'datalayer_scope_municipality_fk',
    referencedTable: 'municipality',
  },
  {
    table: 'map_datalayer',
    fields: ['map_id'],
    constraintName: 'map_datalayer_map_fk',
    referencedTable: 'map',
  },
  {
    table: 'map_datalayer',
    fields: ['datalayer_id'],
    constraintName: 'map_datalayer_datalayer_fk',
    referencedTable: 'datalayer',
  },
  {
    table: 'plot',
    fields: ['data_layer_id'],
    constraintName: 'plot_datalayer_fk',
    referencedTable: 'datalayer',
  },
  {
    table: 'map_plot',
    fields: ['map_id'],
    constraintName: 'map_plot_map_fk',
    referencedTable: 'map',
  },
  {
    table: 'map_plot',
    fields: ['plot_id'],
    constraintName: 'map_plot_plot_fk',
    referencedTable: 'plot',
  },
  {
    table: 'report',
    fields: ['map_id'],
    constraintName: 'report_map_fk',
    referencedTable: 'map',
  },
  {
    table: 'security_configuration',
    fields: ['datasource_id'],
    constraintName: 'security_configuration_datasource_fk',
    referencedTable: 'datasource',
  },
  {
    table: 'security_configuration',
    fields: ['security_type_id'],
    constraintName: 'security_configuration_security_type_fk',
    referencedTable: 'security_type',
  },
  {
    table: 'source_configuration',
    fields: ['datasource_id'],
    constraintName: 'source_configuration_datasource_fk',
    referencedTable: 'datasource',
  },
  {
    table: 'source_configuration',
    fields: ['source_type_id'],
    constraintName: 'source_configuration_source_type_fk',
    referencedTable: 'source_type',
  },
];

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

  const promises = foreignKeyDefinitions.map((fk) =>
    addForeignKeyConstraint(
      fk.table,
      fk.fields,
      fk.constraintName,
      fk.referencedTable
    )
  );

  await Promise.all(promises);
}

export async function down({ context }: { context: QueryInterface }) {
  const reversedDefinitions = [...foreignKeyDefinitions].reverse();

  const promises = reversedDefinitions.map((fk) =>
    context.removeConstraint(fk.table, fk.constraintName)
  );

  await Promise.all(promises);
}
