// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { DataTypes } from 'sequelize';
import { AssetLineage } from '../../../src/models/assetLineage.model';

import {
  commonLineageChange,
  commonsFields,
} from '../../../src/types/models.type';
import { RelationType } from '../../../src/types/asset.type';

vi.mock('../../../src/models/base.model.js', () => {
  class MockBaseModel {
    static init() {}

    static associate() {}

    static belongsToMany() {}

    static hasMany() {}

    static belongsTo() {}
  }
  return {
    BaseModel: MockBaseModel,
  };
});

describe('AssetLineage Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(AssetLineage, 'init');
  const belongsToSpy = vi.spyOn(AssetLineage, 'belongsTo');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should call init with the correct attributes and options', () => {
      AssetLineage.initialize(mockSequelize);

      expect(initSpy).toHaveBeenCalledOnce();

      const expectedAttributes = {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        asset_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        relation: {
          type: DataTypes.ENUM(...Object.values(RelationType)),
          allowNull: false,
        },
        ...commonLineageChange,
        ...commonsFields,
      };

      const expectedOptions = {
        sequelize: mockSequelize,
        tableName: 'assets_lineages',
        timestamps: false,
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });

  describe('associate', () => {
    it('should configure associations correctly', () => {
      const mockModels = {
        Asset: 'MockAssetModel',
      };

      AssetLineage.associate(mockModels);

      expect(belongsToSpy).toHaveBeenCalledOnce();
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.Asset, {
        foreignKey: 'main_asset_id',
        targetKey: 'id',
      });
    });
  });
});
