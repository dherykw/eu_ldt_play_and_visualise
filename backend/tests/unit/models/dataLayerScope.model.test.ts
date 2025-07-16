import { describe, it, expect, vi, afterEach } from 'vitest';
import { DataTypes } from 'sequelize';
import { DatalayerScope } from '../../../src/models/dataLayerScope.model';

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

describe('DatalayerScope Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(DatalayerScope, 'init');
  const hasManySpy = vi.spyOn(DatalayerScope, 'hasMany');
  const belongsToSpy = vi.spyOn(DatalayerScope, 'belongsTo');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should call init with the correct attributes and options', () => {
      DatalayerScope.initialize(mockSequelize);

      expect(initSpy).toHaveBeenCalledOnce();

      const expectedAttributes = {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        scope_type: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        municipality_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
      };

      const expectedOptions = {
        sequelize: mockSequelize,
        tableName: 'datalayer_scope',
        timestamps: false,
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });

  describe('associate', () => {
    it('should configure associations correctly', () => {
      const mockModels = {
        DataLayer: 'MockDataLayerModel',
        Municipality: 'MockMunicipalityModel',
      };

      DatalayerScope.associate(mockModels);

      expect(hasManySpy).toHaveBeenCalledOnce();
      expect(hasManySpy).toHaveBeenCalledWith(mockModels.DataLayer, {
        foreignKey: 'scope_id',
        sourceKey: 'id',
      });

      expect(belongsToSpy).toHaveBeenCalledOnce();
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.Municipality, {
        foreignKey: 'municipality_id',
        targetKey: 'id',
        as: 'municipality',
      });
    });
  });
});
