// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { DataTypes } from 'sequelize';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SecurityConfiguration } from '../../../src/models/securityConfiguration.model';

import { SecurityType } from '../../../src/types/dataSource.types';

const FAKE_CLIENT_SECRET = `secret-${Date.now()}`;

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
          allowNull: true,
        },
        client_id: {
          type: DataTypes.STRING,
          allowNull: true,
        },
        client_secret: {
          type: DataTypes.STRING,
          allowNull: true,
        },
        headers: {
          type: DataTypes.JSONB,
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
        tableName: 'security_configuration',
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

  it('should allow creating a security configuration with headers', async () => {
    const securityConfig = new SecurityConfiguration({
      id: 'some-uuid-1',
      datasource_id: 'some-datasource-uuid',
      security_type_id: SecurityType.EXTERNAL_OAUTH2,
      auth_server: 'http://auth.example.com',
      client_id: 'client123',
      client_secret: FAKE_CLIENT_SECRET,
      headers: [{ key: 'X-Custom-Header', value: 'CustomValue' }],
    });

    expect(securityConfig.headers).toEqual([
      { key: 'X-Custom-Header', value: 'CustomValue' },
    ]);
  });

  it('should allow creating a security configuration without headers', async () => {
    const securityConfig = new SecurityConfiguration({
      id: 'some-uuid-2',
      datasource_id: 'some-datasource-uuid-2',
      security_type_id: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
      auth_server: 'http://auth.another.example.com',
      client_id: 'client456',
      client_secret: FAKE_CLIENT_SECRET,
    });

    expect(securityConfig.headers).toBeUndefined();
  });

  it('should allow creating a security configuration with OTHER type without auth_server, client_id, and client_secret', async () => {
    const securityConfig = new SecurityConfiguration({
      id: 'some-uuid-3',
      datasource_id: 'some-datasource-uuid-3',
      security_type_id: SecurityType.OTHER,
    });

    expect(securityConfig.auth_server).toBeUndefined();
    expect(securityConfig.client_id).toBeUndefined();
    expect(securityConfig.client_secret).toBeUndefined();
  });
});
