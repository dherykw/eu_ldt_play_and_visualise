import { QueryInterface } from 'sequelize';

interface ForeignKeyDefinition {
  table: string;
  fields: string[];
  constraintName: string;
  referencedTable: string;
}

function createForeignKeyConfig(
  table: string,
  fields: string[],
  constraintName: string,
  referencedTable: string
): ForeignKeyDefinition {
  return {
    table,
    fields,
    constraintName,
    referencedTable,
  };
}

const foreignKeyDefinitions: ForeignKeyDefinition[] = [
  createForeignKeyConfig(
    'cookie_policy',
    ['cookie_id'],
    'cookie_policy_cookie_fk',
    'cookies'
  ),
  createForeignKeyConfig(
    'user_municipality',
    ['municipality_id'],
    'user_municipality_municipality_fk',
    'municipality'
  ),
  createForeignKeyConfig(
    'municipality_datasource',
    ['municipality_id'],
    'municipality_datasource_municipality_fk',
    'municipality'
  ),
  createForeignKeyConfig(
    'municipality_datasource',
    ['datasource_id'],
    'municipality_datasource_datasource_fk',
    'datasource'
  ),
  createForeignKeyConfig(
    'datalayer',
    ['datasource_id'],
    'datalayer_datasource_fk',
    'datasource'
  ),
  createForeignKeyConfig(
    'datalayer',
    ['scope_id'],
    'datalayer_datalayer_scope_fk',
    'datalayer_scope'
  ),
  createForeignKeyConfig(
    'datalayer_scope',
    ['municipality_id'],
    'datalayer_scope_municipality_fk',
    'municipality'
  ),
  createForeignKeyConfig(
    'map_datalayer',
    ['map_id'],
    'map_datalayer_map_fk',
    'map'
  ),
  createForeignKeyConfig(
    'map_datalayer',
    ['datalayer_id'],
    'map_datalayer_datalayer_fk',
    'datalayer'
  ),
  createForeignKeyConfig(
    'plot',
    ['data_layer_id'],
    'plot_datalayer_fk',
    'datalayer'
  ),
  createForeignKeyConfig('map_plot', ['map_id'], 'map_plot_map_fk', 'map'),
  createForeignKeyConfig('map_plot', ['plot_id'], 'map_plot_plot_fk', 'plot'),
  createForeignKeyConfig('report', ['map_id'], 'report_map_fk', 'map'),
  createForeignKeyConfig(
    'security_configuration',
    ['datasource_id'],
    'security_configuration_datasource_fk',
    'datasource'
  ),
  createForeignKeyConfig(
    'security_configuration',
    ['security_type_id'],
    'security_configuration_security_type_fk',
    'security_type'
  ),
  createForeignKeyConfig(
    'source_configuration',
    ['datasource_id'],
    'source_configuration_datasource_fk',
    'datasource'
  ),
  createForeignKeyConfig(
    'source_configuration',
    ['source_type_id'],
    'source_configuration_source_type_fk',
    'source_type'
  ),
  createForeignKeyConfig(
    'assets_changes',
    ['action'],
    'fk_assets_changes_action',
    'actions_type'
  ),
  createForeignKeyConfig(
    'assets_changes',
    ['main_asset_id'],
    'fk_assets_changes_main_asset_id',
    'assets'
  ),
  createForeignKeyConfig(
    'assets_lineages',
    ['relation'],
    'fk_assets_lineages_relation',
    'relations_type'
  ),
  createForeignKeyConfig(
    'assets_lineages',
    ['main_asset_id'],
    'fk_assets_lineages_main_asset_id',
    'assets'
  ),
  createForeignKeyConfig(
    'assets_fields',
    ['asset_change_id'],
    'fk_assets_fields_asset_change_id',
    'assets_changes'
  ),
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
