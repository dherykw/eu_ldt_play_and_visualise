// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 */
import { DataTypes, QueryInterface, Sequelize } from 'sequelize';

export function createActionsTypeTable(context: QueryInterface) {
  return context.createTable('actions_type', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: Sequelize.literal('uuid_generate_v4()'),
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  });
}

export function createRelationsTypeTable(context: QueryInterface) {
  return context.createTable('relations_type', {
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: Sequelize.literal('uuid_generate_v4()'),
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  });
}

export function addAssetsChangesActionConstraint(context: QueryInterface) {
  return context.addConstraint('assets_changes', {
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
}

export function addAssetsLineagesRelationConstraint(context: QueryInterface) {
  return context.addConstraint('assets_lineages', {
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
}
