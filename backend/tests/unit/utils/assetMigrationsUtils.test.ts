// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DataTypes, QueryInterface, Sequelize } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createActionsTypeTable,
  createRelationsTypeTable,
  addAssetsChangesActionConstraint,
  addAssetsLineagesRelationConstraint,
} from '../../../src/utils/assetMigrationsUtils';

describe('assetMigrationsUtils', () => {
  let mockQueryInterface: QueryInterface;

  beforeEach(() => {
    mockQueryInterface = {
      createTable: vi.fn(),
      addConstraint: vi.fn(),
      // Add other QueryInterface methods if they are used in the utility functions
    } as unknown as QueryInterface;
  });

  describe('createActionsTypeTable', () => {
    it('should call createTable with correct arguments for actions_type', async () => {
      await createActionsTypeTable(mockQueryInterface);

      expect(mockQueryInterface.createTable).toHaveBeenCalledTimes(1);
      expect(mockQueryInterface.createTable).toHaveBeenCalledWith(
        'actions_type',
        {
          id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: Sequelize.literal('uuid_generate_v4()'),
          },
          name: {
            type: DataTypes.STRING,
            allowNull: false,
          },
        }
      );
    });
  });

  describe('createRelationsTypeTable', () => {
    it('should call createTable with correct arguments for relations_type', async () => {
      await createRelationsTypeTable(mockQueryInterface);

      expect(mockQueryInterface.createTable).toHaveBeenCalledTimes(1);
      expect(mockQueryInterface.createTable).toHaveBeenCalledWith(
        'relations_type',
        {
          id: {
            type: DataTypes.UUID,
            primaryKey: true,
            defaultValue: Sequelize.literal('uuid_generate_v4()'),
          },
          name: {
            type: DataTypes.STRING,
            allowNull: false,
          },
        }
      );
    });
  });

  describe('addAssetsChangesActionConstraint', () => {
    it('should call addConstraint with correct arguments for assets_changes action', async () => {
      await addAssetsChangesActionConstraint(mockQueryInterface);

      expect(mockQueryInterface.addConstraint).toHaveBeenCalledTimes(1);
      expect(mockQueryInterface.addConstraint).toHaveBeenCalledWith(
        'assets_changes',
        {
          fields: ['action'],
          type: 'foreign key',
          name: 'fk_assets_changes_action',
          references: {
            table: 'actions_type',
            field: 'id',
          },
          onDelete: 'CASCADE',
          onUpdate: 'CASCADE',
        }
      );
    });
  });

  describe('addAssetsLineagesRelationConstraint', () => {
    it('should call addConstraint with correct arguments for assets_lineages relation', async () => {
      await addAssetsLineagesRelationConstraint(mockQueryInterface);

      expect(mockQueryInterface.addConstraint).toHaveBeenCalledTimes(1);
      expect(mockQueryInterface.addConstraint).toHaveBeenCalledWith(
        'assets_lineages',
        {
          fields: ['relation'],
          type: 'foreign key',
          name: 'fk_assets_lineages_relation',
          references: {
            table: 'relations_type',
            field: 'id',
          },
          onDelete: 'CASCADE',
          onUpdate: 'CASCADE',
        }
      );
    });
  });
});
