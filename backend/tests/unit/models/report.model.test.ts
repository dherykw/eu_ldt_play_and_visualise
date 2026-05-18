// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { DataTypes } from 'sequelize';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Report } from '../../../src/models/report.model';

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

describe('Report Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(Report, 'init');
  const belongsToSpy = vi.spyOn(Report, 'belongsTo');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should call init with the correct attributes and options', () => {
      Report.initialize(mockSequelize);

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
        map_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        owner_id: {
          type: DataTypes.UUID,
          allowNull: false,
        },
        scope: {
          type: DataTypes.ENUM('PRIVATE', 'RESTRICTED', 'PUBLIC'),
          allowNull: false,
        },
        layers: {
          type: DataTypes.JSONB,
          allowNull: true,
          defaultValue: [],
        },
        plots: {
          type: DataTypes.JSONB,
          allowNull: true,
          defaultValue: [],
        },
        restricted_read: {
          type: DataTypes.ARRAY(DataTypes.STRING),
          allowNull: true,
        },
        restricted_write: {
          type: DataTypes.ARRAY(DataTypes.STRING),
          allowNull: true,
        },
        frecuency: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        next_run: {
          type: DataTypes.DATE,
          allowNull: true,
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
        tableName: 'report',
        timestamps: true,
        underscored: false,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
          {
            unique: true,
            fields: ['name', 'map_id'],
          },
        ],
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });

  describe('associate', () => {
    it('should configure associations correctly', () => {
      const mockModels = {
        Map: 'MockMapModel',
        UserMunicipality: 'MockUserMunicipalityModel',
      };

      Report.associate(mockModels);

      expect(belongsToSpy).toHaveBeenCalledTimes(2);
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.Map, {
        foreignKey: 'map_id',
        as: 'map',
      });
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.UserMunicipality, {
        foreignKey: 'owner_id',
        targetKey: 'user_id',
      });
    });
  });
});
