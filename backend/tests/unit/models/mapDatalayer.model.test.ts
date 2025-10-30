// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { DataTypes } from 'sequelize';
import { MapDatalayer } from '../../../src/models/mapDatalayer.model';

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

describe('MapDatalayer Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(MapDatalayer, 'init');
  const belongsToSpy = vi.spyOn(MapDatalayer, 'belongsTo');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should call init with the correct attributes and options', () => {
      MapDatalayer.initialize(mockSequelize);

      expect(initSpy).toHaveBeenCalledOnce();

      const expectedAttributes = {
        map_id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
        },
        datalayer_id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
        },
        key: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
        },
        configuration: {
          type: DataTypes.JSONB,
          allowNull: false,
        },
      };

      const expectedOptions = {
        sequelize: mockSequelize,
        tableName: 'map_datalayer',
        timestamps: false,
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });

  describe('associate', () => {
    it('should configure associations correctly', () => {
      const mockModels = {
        Map: 'MockMapModel',
        DataLayer: 'MockDataLayerModel',
      };

      MapDatalayer.associate(mockModels);

      expect(belongsToSpy).toHaveBeenCalledTimes(2);
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.Map, {
        foreignKey: 'map_id',
        targetKey: 'id',
      });
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.DataLayer, {
        foreignKey: 'datalayer_id',
        targetKey: 'id',
      });
    });
  });
});
