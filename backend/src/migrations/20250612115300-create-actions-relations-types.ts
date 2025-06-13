import { DataTypes, QueryInterface } from 'sequelize';
import { ActionType, RelationType } from '../types/asset.type';

export const up = async ({ context }: { context: QueryInterface }) => {
  await context.removeConstraint('assets_changes', 'fk_assets_changes_action');
  await context.removeConstraint(
    'assets_lineages',
    'fk_assets_lineages_relation'
  );

  await context.dropTable('actions_type');
  await context.dropTable('relations_type');

  const actionValues = Object.values(ActionType)
    .map((v) => `'${v}'`)
    .join(', ');
  const relationValues = Object.values(RelationType)
    .map((v) => `'${v}'`)
    .join(', ');

  const createEnumActionSql = `
    CREATE TYPE "enum_action_type" AS ENUM(
      ${actionValues}
    );
  `.trim();

  const createEnumRelationSql = `
    CREATE TYPE "enum_relation_type" AS ENUM(
      ${relationValues}
    );
  `.trim();

  // Create PostgreSQL enum types
  await context.sequelize.query(createEnumActionSql);
  await context.sequelize.query(createEnumRelationSql);
};

export const down = async ({ context }: { context: QueryInterface }) => {
  // Revert: drop enum types y recrear tablas
  await context.sequelize.query(`DROP TYPE IF EXISTS "enum_action_type";`);
  await context.sequelize.query(`DROP TYPE IF EXISTS "enum_relation_type";`);

  await context.createTable('actions_type', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    name: { type: DataTypes.STRING, allowNull: false },
  });

  await context.createTable('relations_type', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    name: { type: DataTypes.STRING, allowNull: false },
  });

  await context.addConstraint('assets_changes', {
    fields: ['action'],
    type: 'foreign key',
    name: 'fk_assets_changes_action',
    references: {
      table: 'actions_type',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
  await context.addConstraint('assets_lineages', {
    fields: ['relation'],
    type: 'foreign key',
    name: 'fk_assets_lineages_relation',
    references: {
      table: 'relations_type',
      field: 'id',
    },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  });
};
