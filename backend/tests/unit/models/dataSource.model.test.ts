// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import SequelizePkg from 'sequelize';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DataSource } from '../../../src/models/dataSource.model';

const { DataTypes } = SequelizePkg;

vi.mock('../../../src/models/base.model.js', () => {
  class MockBaseModel {
    static readonly init = vi.fn();
    static readonly associate = vi.fn();
    static readonly belongsToMany = vi.fn();
    static readonly hasMany = vi.fn();
    static readonly hasOne = vi.fn();
  }
  return {
    BaseModel: MockBaseModel,
  };
});

describe('DataSource Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(DataSource, 'init');
  const belongsToManySpy = vi.spyOn(DataSource, 'belongsToMany');
  const hasManySpy = vi.spyOn(DataSource, 'hasMany');
  const hasOneSpy = vi.spyOn(DataSource, 'hasOne');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('debería llamar a init con los atributos y opciones correctas', () => {
      DataSource.initialize(mockSequelize);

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
        attribution: {
          type: DataTypes.STRING,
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
        tableName: 'datasource',
        timestamps: true,
        underscored: false,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });

  describe('associate', () => {
    it('debería configurar las asociaciones correctamente', () => {
      const mockModels = {
        DataLayer: 'MockDataLayerModel',
        SourceConfiguration: 'MockSourceConfigurationModel',
        SecurityConfiguration: 'MockSecurityConfigurationModel',
      };

      DataSource.associate(mockModels);

      expect(belongsToManySpy).toHaveBeenCalledTimes(0);

      expect(hasManySpy).toHaveBeenCalledOnce();
      expect(hasManySpy).toHaveBeenCalledWith(mockModels.DataLayer, {
        foreignKey: 'datasource_id',
        sourceKey: 'id',
      });

      expect(hasOneSpy).toHaveBeenCalledTimes(2);
      expect(hasOneSpy).toHaveBeenCalledWith(mockModels.SourceConfiguration, {
        foreignKey: 'datasource_id',
        as: 'SourceConfiguration',
      });
      expect(hasOneSpy).toHaveBeenCalledWith(mockModels.SecurityConfiguration, {
        foreignKey: 'datasource_id',
        as: 'SecurityConfiguration',
      });
    });
  });
});
