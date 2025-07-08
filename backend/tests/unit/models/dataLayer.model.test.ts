import { describe, it, expect, vi, afterEach } from 'vitest';
import { DataTypes } from 'sequelize';
import { DataLayer } from '../../../src/models/dataLayer.model.js';

import { DataLayerType } from '../../../src/types/dataLayer.types.js';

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

describe('DataLayer Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(DataLayer, 'init');
  const belongsToSpy = vi.spyOn(DataLayer, 'belongsTo');
  const belongsToManySpy = vi.spyOn(DataLayer, 'belongsToMany');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should call init with the correct attributes and options', () => {
      DataLayer.initialize(mockSequelize);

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
        datasource_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        owner_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        scope_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        type: {
          type: DataTypes.ENUM(...Object.values(DataLayerType)),
          allowNull: false,
        },
        configuration: {
          type: DataTypes.JSONB,
          allowNull: false,
        },
      };

      const expectedOptions = {
        sequelize: mockSequelize,
        tableName: 'datalayer',
        timestamps: false,
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });

  describe('associate', () => {
    it('should configure associations correctly', () => {
      const mockModels = {
        DataSource: 'MockDataSourceModel',
        DatalayerScope: 'MockDatalayerScopeModel',
        UserMunicipality: 'MockUserMunicipalityModel',
        Map: 'MockMapModel',
      };

      DataLayer.associate(mockModels);

      expect(belongsToSpy).toHaveBeenCalledTimes(3);
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.DataSource, {
        foreignKey: 'datasource_id',
        as: 'datasource',
      });
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.DatalayerScope, {
        foreignKey: 'scope_id',
        as: 'scope',
      });
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.UserMunicipality, {
        foreignKey: 'owner_id',
        as: 'owner',
      });

      expect(belongsToManySpy).toHaveBeenCalledOnce();
      expect(belongsToManySpy).toHaveBeenCalledWith(mockModels.Map, {
        through: 'map_datalayer',
        foreignKey: 'datalayer_id',
        otherKey: 'map_id',
      });
    });
  });
});
