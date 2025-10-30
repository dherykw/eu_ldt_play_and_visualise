// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { DataTypes } from 'sequelize';
import { Asset } from '../../../src/models/asset.model.js';
import { commonAsset } from '../../../src/types/models.type.js';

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

describe('Asset Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(Asset, 'init');
  const hasManySpy = vi.spyOn(Asset, 'hasMany');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should call init with the correct attributes and options', () => {
      Asset.initialize(mockSequelize);

      expect(initSpy).toHaveBeenCalledOnce();

      const expectedAttributes = {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        name: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        type: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        ...commonAsset,
      };

      const expectedOptions = {
        sequelize: mockSequelize,
        tableName: 'assets',
        timestamps: false,
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });

  describe('associate', () => {
    it('should configure associations correctly', () => {
      const mockModels = {
        AssetChange: 'MockAssetChangeModel',
        AssetLineage: 'MockAssetLineageModel',
      };

      Asset.associate(mockModels);

      expect(hasManySpy).toHaveBeenCalledTimes(2);
      expect(hasManySpy).toHaveBeenCalledWith(mockModels.AssetChange, {
        foreignKey: 'main_asset_id',
        sourceKey: 'id',
      });
      expect(hasManySpy).toHaveBeenCalledWith(mockModels.AssetLineage, {
        foreignKey: 'main_asset_id',
        sourceKey: 'id',
      });
    });
  });
});
