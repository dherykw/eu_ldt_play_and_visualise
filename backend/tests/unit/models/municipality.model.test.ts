import { describe, it, expect, vi, afterEach } from 'vitest';
import { DataTypes } from 'sequelize';
import { Municipality } from '../../../src/models/municipality.model';

vi.mock('../../../src/models/base.model.js', () => {
  // NOSONAR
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

describe('Municipality Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(Municipality, 'init');
  const belongsToManySpy = vi.spyOn(Municipality, 'belongsToMany');
  const hasManySpy = vi.spyOn(Municipality, 'hasMany');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should call init with the correct attributes and options', () => {
      Municipality.initialize(mockSequelize);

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
        region: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        minLatitude: {
          type: DataTypes.FLOAT,
          allowNull: false,
          field: 'min_latitude',
        },
        minLongitude: {
          type: DataTypes.FLOAT,
          allowNull: false,
          field: 'min_longitude',
        },
        maxLatitude: {
          type: DataTypes.FLOAT,
          allowNull: false,
          field: 'max_latitude',
        },
        maxLongitude: {
          type: DataTypes.FLOAT,
          allowNull: false,
          field: 'max_longitude',
        },
        createdAt: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        updatedAt: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
      };

      const expectedOptions = {
        sequelize: mockSequelize,
        tableName: 'municipality',
        timestamps: true,
        createdAt: 'createdAt',
        updatedAt: 'updatedAt',
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });

  describe('associate', () => {
    it('should configure associations correctly', () => {
      const mockModels = {
        DataSource: 'MockDataSourceModel',
        UserMunicipality: 'MockUserMunicipalityModel',
        DatalayerScope: 'MockDatalayerScopeModel',
        Map: 'MockMapModel',
      };

      Municipality.associate(mockModels);

      expect(belongsToManySpy).toHaveBeenCalledTimes(2);
      expect(belongsToManySpy).toHaveBeenCalledWith(mockModels.DataSource, {
        through: 'municipality_datasource',
        foreignKey: 'municipality_id',
        otherKey: 'datasource_id',
        timestamps: false,
      });
      expect(belongsToManySpy).toHaveBeenCalledWith(mockModels.Map, {
        through: 'municipality_map',
        foreignKey: 'municipality_id',
        otherKey: 'map_id',
        timestamps: false,
      });

      expect(hasManySpy).toHaveBeenCalledTimes(2);
      expect(hasManySpy).toHaveBeenCalledWith(mockModels.UserMunicipality, {
        foreignKey: 'municipality_id',
        sourceKey: 'id',
      });
      expect(hasManySpy).toHaveBeenCalledWith(mockModels.DatalayerScope, {
        foreignKey: 'municipality_id',
        sourceKey: 'id',
      });
    });
  });
});
