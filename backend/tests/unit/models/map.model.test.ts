// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import { DataTypes } from 'sequelize';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Map } from '../../../src/models/map.model';

vi.mock('../../../src/models/base.model.js', () => {
  class MockBaseModel {
    static init() {
      return this;
    }

    static associate() {
      return this;
    }

    static belongsToMany() {
      return this;
    }

    static hasMany() {
      return this;
    }

    static belongsTo() {
      return this;
    }
  }
  return {
    BaseModel: MockBaseModel,
  };
});

describe('Map Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(Map, 'init');
  const belongsToSpy = vi.spyOn(Map, 'belongsTo');
  const belongsToManySpy = vi.spyOn(Map, 'belongsToMany');
  const hasManySpy = vi.spyOn(Map, 'hasMany');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should call init with the correct attributes and options', () => {
      Map.initialize(mockSequelize);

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
        description: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        owner_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        restricted_read: {
          type: DataTypes.ARRAY(DataTypes.STRING),
          allowNull: true,
        },
        restricted_write: {
          type: DataTypes.ARRAY(DataTypes.STRING),
          allowNull: true,
        },
        scope_type: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        style_url: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        map_image: {
          type: DataTypes.TEXT,
          allowNull: false,
        },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        updated_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
      };

      const expectedOptions = {
        sequelize: mockSequelize,
        tableName: 'map',
        timestamps: false,
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });

  describe('associate', () => {
    it('should configure associations correctly', () => {
      const mockModels = {
        UserMunicipality: 'MockUserMunicipalityModel',
        DataLayer: 'MockDataLayerModel',
        MapDatalayer: 'MockMapDatalayerModel',
        Report: 'MockReportModel',
        Plot: 'MockPlotModel',
        Municipality: 'MockMunicipalityModel',
      };

      Map.associate(mockModels);

      expect(belongsToSpy).toHaveBeenCalledTimes(2);
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.UserMunicipality, {
        foreignKey: 'owner_id',
        targetKey: 'user_id',
      });
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.DataLayer, {
        foreignKey: 'style_url',
        as: 'styleDataLayer',
      });

      expect(belongsToManySpy).toHaveBeenCalledTimes(3);
      expect(belongsToManySpy).toHaveBeenCalledWith(mockModels.DataLayer, {
        through: 'map_datalayer',
        foreignKey: 'map_id',
        otherKey: 'datalayer_id',
        timestamps: false,
      });
      expect(belongsToManySpy).toHaveBeenCalledWith(mockModels.Plot, {
        through: 'map_plot',
        foreignKey: 'map_id',
        otherKey: 'plot_id',
        timestamps: false,
      });
      expect(belongsToManySpy).toHaveBeenCalledWith(mockModels.Municipality, {
        through: 'municipality_map',
        foreignKey: 'map_id',
        otherKey: 'municipality_id',
        timestamps: false,
      });

      expect(hasManySpy).toHaveBeenCalledTimes(2);
      expect(hasManySpy).toHaveBeenCalledWith(mockModels.MapDatalayer, {
        foreignKey: 'map_id',
        sourceKey: 'id',
        as: 'MapDatalayers',
      });
      expect(hasManySpy).toHaveBeenCalledWith(mockModels.Report, {
        foreignKey: 'map_id',
        sourceKey: 'id',
        as: 'Reports',
      });
    });
  });
});
