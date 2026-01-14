// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { DataTypes } from 'sequelize';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Plot } from '../../../src/models/plot.model';
import { PlotType } from '../../../src/types/plots.type.js';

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

describe('Plot Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(Plot, 'init');
  const belongsToSpy = vi.spyOn(Plot, 'belongsTo');
  const belongsToManySpy = vi.spyOn(Plot, 'belongsToMany');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should call init with the correct attributes and options', () => {
      Plot.initialize(mockSequelize);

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
        data_layer_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        association_type: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        plot_type: {
          type: DataTypes.ENUM(...Object.values(PlotType)),
          allowNull: false,
        },
        owner_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        configuration: {
          type: DataTypes.JSONB,
          allowNull: false,
        },
        created_at: {
          type: DataTypes.DATE,
          field: 'created_at',
        },
        updated_at: {
          type: DataTypes.DATE,
          field: 'updated_at',
        },
      };

      const expectedOptions = {
        sequelize: mockSequelize,
        tableName: 'plot',
        timestamps: true,
        underscored: false,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });

  describe('associate', () => {
    it('should configure associations correctly', () => {
      const mockModels = {
        DataLayer: 'MockDataLayerModel',
        UserMunicipality: 'MockUserMunicipalityModel',
        Map: 'MockMapModel',
      };

      Plot.associate(mockModels);

      expect(belongsToSpy).toHaveBeenCalledTimes(2);
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.DataLayer, {
        foreignKey: 'data_layer_id',
        as: 'dataLayer',
      });
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.UserMunicipality, {
        foreignKey: 'owner_id',
        targetKey: 'user_id',
      });

      expect(belongsToManySpy).toHaveBeenCalledOnce();
      expect(belongsToManySpy).toHaveBeenCalledWith(mockModels.Map, {
        through: 'map_plot',
        foreignKey: 'plot_id',
        otherKey: 'map_id',
      });
    });
  });
});
