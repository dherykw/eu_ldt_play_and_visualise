// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { DataTypes } from 'sequelize';
import { AssetChange } from '../../../src/models/assetChange.model';

import {
  commonLineageChange,
  commonsFields,
} from '../../../src/types/models.type.js';
import { ActionType } from '../../../src/types/asset.type.js';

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

describe('AssetChange Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(AssetChange, 'init');
  const belongsToSpy = vi.spyOn(AssetChange, 'belongsTo');
  const hasManySpy = vi.spyOn(AssetChange, 'hasMany');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should call init with the correct attributes and options', () => {
      AssetChange.initialize(mockSequelize);

      expect(initSpy).toHaveBeenCalledOnce();

      const expectedAttributes = {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        user_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        action: {
          type: DataTypes.ENUM(...Object.values(ActionType)),
          allowNull: false,
        },
        ...commonLineageChange,
        ...commonsFields,
      };

      const expectedOptions = {
        sequelize: mockSequelize,
        tableName: 'assets_changes',
        timestamps: false,
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });

  describe('associate', () => {
    it('should configure associations correctly', () => {
      const mockModels = {
        Asset: 'MockAssetModel',
        AssetField: 'MockAssetFieldModel',
      };

      AssetChange.associate(mockModels);

      expect(belongsToSpy).toHaveBeenCalledOnce();
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.Asset, {
        foreignKey: 'main_asset_id',
        targetKey: 'id',
      });

      expect(hasManySpy).toHaveBeenCalledOnce();
      expect(hasManySpy).toHaveBeenCalledWith(mockModels.AssetField, {
        foreignKey: 'asset_change_id',
        sourceKey: 'id',
      });
    });
  });
});
