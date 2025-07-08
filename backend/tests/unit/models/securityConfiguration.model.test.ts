import { describe, it, expect, vi, afterEach } from 'vitest';
import { DataTypes } from 'sequelize';
import { SecurityConfiguration } from '../../../src/models/securityConfiguration.model.js';

import { SecurityType } from '../../../src/types/dataSource.types.js';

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

describe('SecurityConfiguration Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(SecurityConfiguration, 'init');
  const belongsToSpy = vi.spyOn(SecurityConfiguration, 'belongsTo');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should call init with the correct attributes and options', () => {
      SecurityConfiguration.initialize(mockSequelize);

      expect(initSpy).toHaveBeenCalledOnce();

      const expectedAttributes = {
        id: {
          type: DataTypes.UUID,
          primaryKey: true,
          defaultValue: DataTypes.UUIDV4,
        },
        datasource_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        security_type_id: {
          type: DataTypes.ENUM(...Object.values(SecurityType)),
          allowNull: false,
        },
        auth_server: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        client_id: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        client_secret: {
          type: DataTypes.STRING,
          allowNull: false,
        },
      };

      const expectedOptions = {
        sequelize: mockSequelize,
        tableName: 'security_configuration',
        timestamps: true,
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });

  describe('associate', () => {
    it('should configure associations correctly', () => {
      const mockModels = {
        DataSource: 'MockDataSourceModel',
      };

      SecurityConfiguration.associate(mockModels);

      expect(belongsToSpy).toHaveBeenCalledOnce();
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.DataSource, {
        foreignKey: 'datasource_id',
        as: 'datasource',
      });
    });
  });
});
