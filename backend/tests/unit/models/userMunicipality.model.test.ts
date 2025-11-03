// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { DataTypes } from 'sequelize';
import { UserMunicipality } from '../../../src/models/userMunicipality.model';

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

describe('UserMunicipality Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(UserMunicipality, 'init');
  const hasManySpy = vi.spyOn(UserMunicipality, 'hasMany');
  const belongsToSpy = vi.spyOn(UserMunicipality, 'belongsTo');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should call init with the correct attributes and options', () => {
      UserMunicipality.initialize(mockSequelize);

      expect(initSpy).toHaveBeenCalledOnce();

      const expectedAttributes = {
        user_id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
        },
        municipality_id: {
          type: DataTypes.UUID,
          primaryKey: true,
          allowNull: false,
        },
      };

      const expectedOptions = {
        sequelize: mockSequelize,
        tableName: 'user_municipality',
        timestamps: false,
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });

  describe('associate', () => {
    it('should configure associations correctly', () => {
      const mockModels = {
        DataLayer: 'MockDataLayerModel',
        Map: 'MockMapModel',
        Plot: 'MockPlotModel',
        Municipality: 'MockMunicipalityModel',
        Report: 'MockReportModel',
      };

      UserMunicipality.associate(mockModels);

      expect(hasManySpy).toHaveBeenCalledTimes(4);
      expect(hasManySpy).toHaveBeenCalledWith(mockModels.DataLayer, {
        foreignKey: 'owner_id',
        sourceKey: 'user_id',
      });
      expect(hasManySpy).toHaveBeenCalledWith(mockModels.Map, {
        foreignKey: 'owner_id',
        sourceKey: 'user_id',
      });
      expect(hasManySpy).toHaveBeenCalledWith(mockModels.Plot, {
        foreignKey: 'owner_id',
        sourceKey: 'user_id',
      });
      expect(hasManySpy).toHaveBeenCalledWith(mockModels.Report, {
        foreignKey: 'owner_id',
        sourceKey: 'user_id',
      });

      expect(belongsToSpy).toHaveBeenCalledOnce();
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.Municipality, {
        foreignKey: 'municipality_id',
        targetKey: 'id',
      });
    });
  });
});
