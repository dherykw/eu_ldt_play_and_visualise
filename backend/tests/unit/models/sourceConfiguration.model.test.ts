// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { DataTypes } from 'sequelize';
import { SourceConfiguration } from '../../../src/models/sourceConfiguration.model';

import { SourceType } from '../../../src/types/dataSource.types';

vi.mock('../../../src/models/base.model.js', () => {
  class MockBaseModel {
    constructor(attributes: any) {
      Object.assign(this, attributes);
    }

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

describe('SourceConfiguration Model', () => {
  const mockSequelize: any = {
    define: vi.fn(),
  };

  const initSpy = vi.spyOn(SourceConfiguration, 'init');
  const belongsToSpy = vi.spyOn(SourceConfiguration, 'belongsTo');

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('initialize', () => {
    it('should call init with the correct attributes and options', () => {
      SourceConfiguration.initialize(mockSequelize);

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
        source_type_id: {
          type: DataTypes.ENUM(...Object.values(SourceType)),
          allowNull: false,
        },
        url: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        headers: {
          type: DataTypes.JSONB,
          allowNull: true,
        },
      };

      const expectedOptions = {
        sequelize: mockSequelize,
        tableName: 'source_configuration',
        timestamps: false,
      };

      expect(initSpy).toHaveBeenCalledWith(expectedAttributes, expectedOptions);
    });
  });

  describe('associate', () => {
    it('should configure associations correctly', () => {
      const mockModels = {
        DataSource: 'MockDataSourceModel',
      };

      SourceConfiguration.associate(mockModels);

      expect(belongsToSpy).toHaveBeenCalledOnce();
      expect(belongsToSpy).toHaveBeenCalledWith(mockModels.DataSource, {
        foreignKey: 'datasource_id',
        targetKey: 'id',
      });
    });
  });

  it('should allow creating a source configuration with headers', async () => {
    const sourceConfig = new SourceConfiguration({
      id: 'some-uuid-1',
      datasource_id: 'some-datasource-uuid',
      source_type_id: SourceType.EXTERNAL,
      url: 'http://example.com/api',
      headers: [{ key: 'Test', value: 'Test value' }],
    });

    expect(sourceConfig.headers).toEqual([
      { key: 'Test', value: 'Test value' },
    ]);
  });

  it('should allow creating a source configuration without headers', async () => {
    const sourceConfig = new SourceConfiguration({
      id: 'some-uuid-2',
      datasource_id: 'some-datasource-uuid-2',
      source_type_id: SourceType.EU_LDT_DATA_PLATFORM,
      url: 'http://another.example.com/data',
    });

    expect(sourceConfig.headers).toBeUndefined();
  });
});
