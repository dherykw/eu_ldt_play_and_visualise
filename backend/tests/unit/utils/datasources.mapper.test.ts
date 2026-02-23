// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it } from 'vitest';
import { SecurityType, SourceType } from '../../../src/types/dataSource.types';
import {
  toDataSourceResponse,
  toDataSourceTechnicianResponse,
} from '../../../src/utils/datasources.mapper';

const FAKE_CLIENT_SECRET = `secret-${Date.now()}`;

describe('datasources.mapper', () => {
  describe('toDataSourceResponse', () => {
    it('should correctly map dataSource, sourceConfig, and securityConfig to DataSourceResponse with all fields', () => {
      const mockDataSource = {
        dataValues: {
          id: 'ds-123',
          name: 'Test DataSource',
          attribution: 'Test Attribution',
          Municipalities: [{ id: 'mun1', name: 'Municipality 1' }],
          DataLayers: [{ id: 'dl1', name: 'Data Layer 1' }],
        },
      };
      const mockSourceConfig = {
        source_type_id: SourceType.EXTERNAL,
        url: 'https://example.com',
        headers: [{ key: 'Content-Type', value: 'application/json' }],
      };
      const mockSecurityConfig = {
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        auth_server: 'https://auth.example.com',
        client_id: 'client123',
        client_secret: FAKE_CLIENT_SECRET,
        headers: [{ key: 'Auth', value: 'Bearer Token' }],
      };

      const result = toDataSourceResponse(
        mockDataSource,
        mockSourceConfig,
        mockSecurityConfig
      );

      expect(result).toEqual({
        id: 'ds-123',
        name: 'Test DataSource',
        attribution: 'Test Attribution',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
          headers: [{ key: 'Content-Type', value: 'application/json' }],
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'https://auth.example.com',
          clientId: 'client123',
          clientSecret: FAKE_CLIENT_SECRET,
          headers: [{ key: 'Auth', value: 'Bearer Token' }],
        },
        municipalities: [{ id: 'mun1', name: 'Municipality 1' }],
        dataLayers: [{ id: 'dl1', name: 'Data Layer 1' }],
      });
    });

    it('should handle missing source configuration', () => {
      const mockDataSource = {
        dataValues: {
          id: 'ds-123',
          name: 'Test DataSource',
          Municipalities: [],
          DataLayers: [],
        },
      };
      const mockSourceConfig = null;
      const mockSecurityConfig = {
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        auth_server: 'https://auth.example.com',
        client_id: 'client123',
        client_secret: FAKE_CLIENT_SECRET,
      };

      const result = toDataSourceResponse(
        mockDataSource,
        mockSourceConfig,
        mockSecurityConfig
      );

      expect(result).toEqual({
        id: 'ds-123',
        name: 'Test DataSource',
        attribution: undefined,
        sourceConfiguration: {
          type: undefined,
          url: '',
          headers: [],
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'https://auth.example.com',
          clientId: 'client123',
          clientSecret: FAKE_CLIENT_SECRET,
          headers: [],
        },
        municipalities: [],
        dataLayers: [],
      });
    });

    it('should handle missing security configuration', () => {
      const mockDataSource = {
        dataValues: {
          id: 'ds-123',
          name: 'Test DataSource',
          Municipalities: [],
          DataLayers: [],
        },
      };
      const mockSourceConfig = {
        source_type_id: SourceType.EXTERNAL,
        url: 'https://example.com',
        headers: [],
      };
      const mockSecurityConfig = null;

      const result = toDataSourceResponse(
        mockDataSource,
        mockSourceConfig,
        mockSecurityConfig
      );

      expect(result).toEqual({
        id: 'ds-123',
        name: 'Test DataSource',
        attribution: undefined,
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
          headers: [],
        },
        securityConfiguration: {
          type: undefined,
          authServer: null,
          clientId: null,
          clientSecret: null,
          headers: [],
        },
        municipalities: [],
        dataLayers: [],
      });
    });

    it('should handle missing municipalities and data layers', () => {
      const mockDataSource = {
        dataValues: {
          id: 'ds-123',
          name: 'Test DataSource',
        },
      };
      const mockSourceConfig = {
        source_type_id: SourceType.EXTERNAL,
        url: 'https://example.com',
        headers: [],
      };
      const mockSecurityConfig = {
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        auth_server: 'https://auth.example.com',
        client_id: 'client123',
        client_secret: FAKE_CLIENT_SECRET,
      };

      const result = toDataSourceResponse(
        mockDataSource,
        mockSourceConfig,
        mockSecurityConfig
      );

      expect(result).toEqual({
        id: 'ds-123',
        name: 'Test DataSource',
        attribution: undefined,
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
          headers: [],
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'https://auth.example.com',
          clientId: 'client123',
          clientSecret: FAKE_CLIENT_SECRET,
          headers: [],
        },
        municipalities: [],
        dataLayers: [],
      });
    });
  });

  describe('toDataSourceTechnicianResponse', () => {
    it('should correctly map dataSource to DataSourceTechnicianResponse', () => {
      const mockDataSource = {
        dataValues: {
          id: 'ds-456',
          name: 'Technician DataSource',
          attribution: 'Some attribution',
        },
      };

      const result = toDataSourceTechnicianResponse(mockDataSource);

      expect(result).toEqual({
        id: 'ds-456',
        name: 'Technician DataSource',
        attribution: 'Some attribution',
      });
    });
  });
});
