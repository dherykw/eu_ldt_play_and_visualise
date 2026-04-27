// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Pablo Bruixola
 */
import { randomBytes } from 'node:crypto';
import { Op, col, fn, where } from 'sequelize';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { DataSource } from '../../../src/models/dataSource.model';
import { SecurityConfiguration as SecurityConfigModel } from '../../../src/models/securityConfiguration.model';
import { SourceConfiguration as SourceConfigModel } from '../../../src/models/sourceConfiguration.model';
import { authProvider } from '../../../src/providers/provider-resolver';
import {
    insertAsset,
    updateAssetWithLineage,
} from '../../../src/services/asset.service';
import {
    buildSecurityConfigData,
    checkDataSourceDependenciesService,
    createDataSourceService,
    deleteDataSourceService,
    getDataSourceByIdService,
    getDataSourceByNameService,
    listDataSourcesService,
    updateDataSourceService,
} from '../../../src/services/data-source.service';
import {
    analyzeDataSourcesDependencies,
    cascadeDeleteDataSource,
} from '../../../src/services/deleteDependencies/deleteDataSource.service';
import { ActionType, AssetsType } from '../../../src/types/asset.type';
import { SecurityType, SourceType } from '../../../src/types/dataSource.types';
import { Roles } from '../../../src/types/roles.enum';
import {
    createAssetHandler,
    deleteAssetHandler,
    updateAssetHandler,
} from '../../../src/utils/assetHelper';
import { buildQuery } from '../../../src/utils/buildQueryFilter';
import {
    toDataSourceResponse,
    toDataSourceTechnicianResponse,
} from '../../../src/utils/datasources.mapper';
import { decryptSecret } from '../../../src/utils/secretsUtils';

const FAKE_CLIENT_SECRET = `secret-${Date.now()}`;
const TEST_MASTER_KEY = randomBytes(32).toString('hex');
const TEST_TOKEN = `token-${Date.now()}`;

vi.mock('../../../src/models/dataSource.model', () => ({
  DataSource: {
    create: vi.fn(),
    findAll: vi.fn(),
    findAndCountAll: vi.fn(),
    findByPk: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    sequelize: {
      transaction: vi.fn(),
    },
  },
}));

vi.mock('../../../src/models/municipality.model', () => ({
  Municipality: {
    findAll: vi.fn(),
  },
}));

vi.mock('../../../src/models/dataLayer.model', () => ({
  DataLayer: {
    findAll: vi.fn(),
  },
}));

vi.mock('../../../src/models/sourceConfiguration.model', () => ({
  SourceConfiguration: {
    create: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    destroy: vi.fn(),
  },
}));

vi.mock('../../../src/models/securityConfiguration.model', () => ({
  SecurityConfiguration: {
    create: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    destroy: vi.fn(),
  },
}));

vi.mock('../../../src/utils/assetHelper', () => ({
  createAssetHandler: vi.fn(),
  updateAssetHandler: vi.fn(),
  deleteAssetHandler: vi.fn(),
}));

vi.mock('../../../src/services/asset.service', () => ({
  insertAsset: vi.fn(),
  updateAssetWithLineage: vi.fn(),
}));

vi.mock('../../../src/providers/provider-resolver', () => ({
  authProvider: {
    getUserInfo: vi.fn(),
  },
}));

vi.mock('../../../src/utils/buildQueryFilter', () => ({
  buildQuery: vi.fn(),
}));

vi.mock('../../../src/utils/datasources.mapper', () => ({
  toDataSourceResponse: vi.fn(),
  toDataSourceTechnicianResponse: vi.fn(),
}));

vi.mock(
  '../../../src/services/deleteDependencies/deleteDataSource.service',
  () => ({
    analyzeDataSourcesDependencies: vi.fn(),
    cascadeDeleteDataSource: vi.fn(),
  })
);

describe('data-source.service', () => {
  let mockTransaction: {
    commit: () => Promise<void>;
    rollback: () => Promise<void>;
    afterCommit: (callback: Function) => void;
    LOCK: any;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('PRIVATE_MASTER_KEY', TEST_MASTER_KEY);
    mockTransaction = {
      commit: vi.fn().mockResolvedValue(undefined),
      rollback: vi.fn().mockResolvedValue(undefined),
      afterCommit: vi.fn(),
      LOCK: {},
    };
    vi.mocked(DataSource.sequelize!.transaction).mockResolvedValue(
      mockTransaction
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  describe('buildSecurityConfigData', () => {
    it('should build security config data for EXTERNAL_OAUTH2 type', () => {
      const securityConfig = {
        type: SecurityType.EXTERNAL_OAUTH2,
        headers: { 'Content-Type': 'application/json' },
        authServer: 'https://auth.example.com',
        clientId: 'client123',
        clientSecret: FAKE_CLIENT_SECRET,
      };
      const dataSourceId = 'ds-123';

      const result = buildSecurityConfigData(
        securityConfig,
        dataSourceId,
        false
      );

      expect(result.security_type_id).toBe(SecurityType.EXTERNAL_OAUTH2);
      expect(result.headers).toEqual({ 'Content-Type': 'application/json' });
      expect(result.datasource_id).toBe('ds-123');
      expect(result.auth_server).toBe('https://auth.example.com');
      expect(result.client_id).toBe('client123');
      expect(result.client_secret).toBeDefined();
      expect(result.client_secret).not.toBe(FAKE_CLIENT_SECRET);
    });

    it('should build security config data for non-OAUTH2 type', () => {
      const securityConfig = {
        type: SecurityType.OTHER,
        headers: { 'Content-Type': 'application/json' },
      };
      const dataSourceId = 'ds-123';

      const result = buildSecurityConfigData(
        securityConfig,
        dataSourceId,
        false
      );

      expect(result).toEqual({
        security_type_id: SecurityType.OTHER,
        headers: { 'Content-Type': 'application/json' },
        datasource_id: 'ds-123',
      });
    });

    it('should build security config data for update operation', () => {
      const securityConfig = {
        type: SecurityType.OTHER,
        headers: { 'Content-Type': 'application/json' },
      };

      const result = buildSecurityConfigData(securityConfig, undefined, true);

      expect(result).toEqual({
        security_type_id: SecurityType.OTHER,
        headers: { 'Content-Type': 'application/json' },
        auth_server: null,
        client_id: null,
        client_secret: null,
      });
    });

    it('should handle OAUTH2 with undefined optional fields', () => {
      const securityConfig = {
        type: SecurityType.EXTERNAL_OAUTH2,
        headers: {},
      } as any;

      const result = buildSecurityConfigData(securityConfig, 'ds-123', false);

      expect(result).toEqual({
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        headers: {},
        datasource_id: 'ds-123',
        auth_server: null,
        client_id: null,
      });
    });
  });

  describe('getDataSourceByNameService', () => {
    it('should throw error if name is not provided', async () => {
      await expect(getDataSourceByNameService('')).rejects.toThrow(
        'Name is required'
      );
    });

    it('should find data source by name', async () => {
      const mockDataSource = { id: 'ds-123', name: 'Test DataSource' };
      vi.mocked(DataSource.findOne).mockResolvedValue(mockDataSource as any);

      const result = await getDataSourceByNameService('Test DataSource');

      expect(DataSource.findOne).toHaveBeenCalledWith({
        where: where(fn('unaccent', col('name')), {
          [Op.iLike]: fn('unaccent', 'Test DataSource'),
        }),
      });
      expect(result).toEqual(mockDataSource);
    });

    it('should return null if data source not found', async () => {
      vi.mocked(DataSource.findOne).mockResolvedValue(null);

      const result = await getDataSourceByNameService('Nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('createDataSourceService', () => {
    const mockBodyBase = {
      name: 'Test DataSource',
      attribution: 'Test Attribution',
      sourceConfiguration: {
        type: SourceType.EXTERNAL,
        url: 'https://example.com/wms',
        headers: { 'Content-Type': 'application/json' },
      },
      securityConfiguration: {
        type: SecurityType.EXTERNAL_OAUTH2,
        authServer: 'https://auth.example.com',
        clientId: 'client-123',
        clientSecret: FAKE_CLIENT_SECRET,
        headers: { Authorization: 'Bearer token' },
      },
      municipalities: ['mun-1', 'mun-2'],
      dataLayers: ['layer-1', 'layer-2'],
    };

    it('should create a data source successfully', async () => {
      const mockDataSource = {
        dataValues: {
          id: 'ds-123',
          name: 'Test DataSource',
          attribution: 'Test Attribution',
        },
        setDataLayers: vi.fn(),
      };
      const mockSourceConfig = {
        source_type_id: SourceType.EXTERNAL,
        url: 'https://example.com/wms',
        headers: { 'Content-Type': 'application/json' },
      };
      const mockSecurityConfig = {
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        auth_server: 'https://auth.example.com',
        client_id: 'client-123',
        client_secret: FAKE_CLIENT_SECRET,
        headers: { Authorization: 'Bearer token' },
      };
      const mockDataLayers = [
        { id: 'layer-1', name: 'Layer 1' },
        { id: 'layer-2', name: 'Layer 2' },
      ];
      const mockUserInfo = { sub: 'user-123' };
      const mockAssetBody = {
        id: 'ds-123',
        name: 'Test DataSource',
        type: AssetsType.DATASOURCE,
        owner: 'user-123',
      };

      vi.mocked(DataSource.findOne).mockResolvedValue(null);
      vi.mocked(DataSource.create).mockResolvedValue(mockDataSource as any);
      vi.mocked(SourceConfigModel.create).mockResolvedValue(
        mockSourceConfig as any
      );
      vi.mocked(SecurityConfigModel.create).mockResolvedValue(
        mockSecurityConfig as any
      );
      vi.mocked(DataLayer.findAll).mockResolvedValue(mockDataLayers as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: mockUserInfo,
      } as any);
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody as any);
      vi.mocked(insertAsset).mockResolvedValue();

      const result = await createDataSourceService(mockBodyBase, TEST_TOKEN);

      expect(DataSource.create).toHaveBeenCalledWith(
        { name: 'Test DataSource', attribution: 'Test Attribution' },
        { transaction: mockTransaction }
      );
      expect(SourceConfigModel.create).toHaveBeenCalledWith(
        {
          datasource_id: 'ds-123',
          source_type_id: SourceType.EXTERNAL,
          url: 'https://example.com/wms',
          headers: { 'Content-Type': 'application/json' },
        },
        { transaction: mockTransaction }
      );
      
      const securityCreateCall = vi.mocked(SecurityConfigModel.create).mock.calls[0]?.[0];
      expect(securityCreateCall).toBeDefined();
      expect(securityCreateCall?.client_secret).toBeDefined();
      
      const decryptedSecret = decryptSecret(securityCreateCall?.client_secret as string, Buffer.from(TEST_MASTER_KEY, 'hex'));
      
      expect(securityCreateCall).toMatchObject({
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        headers: { Authorization: 'Bearer token' },
        datasource_id: 'ds-123',
        auth_server: 'https://auth.example.com',
        client_id: 'client-123',
      });
      expect(decryptedSecret).toBe(FAKE_CLIENT_SECRET);
      expect(mockDataSource.setDataLayers).toHaveBeenCalledWith(
        mockDataLayers,
        {
          transaction: mockTransaction,
        }
      );
      expect(mockTransaction.commit).toHaveBeenCalled();

      expect(result).toEqual({
        id: 'ds-123',
        name: 'Test DataSource',
        attribution: 'Test Attribution',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com/wms',
          headers: { 'Content-Type': 'application/json' },
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'https://auth.example.com',
          clientId: 'client-123',
          clientSecret: FAKE_CLIENT_SECRET,
          headers: { Authorization: 'Bearer token' },
        },
      });
    });

    it('should throw error if source type is invalid', async () => {
      const invalidBody = {
        ...mockBodyBase,
        sourceConfiguration: {
          ...mockBodyBase.sourceConfiguration,
          type: 'INVALID_TYPE' as any,
        },
      };

      await expect(
        createDataSourceService(invalidBody, TEST_TOKEN)
      ).rejects.toThrow('Invalid source type');
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should throw error if security type is invalid', async () => {
      const invalidBody = {
        ...mockBodyBase,
        securityConfiguration: {
          ...mockBodyBase.securityConfiguration,
          type: 'INVALID_TYPE' as any,
        },
      };

      await expect(
        createDataSourceService(invalidBody, TEST_TOKEN)
      ).rejects.toThrow('Invalid security type');
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should throw error if data source name already exists', async () => {
      const existingDataSource = { id: 'ds-existing', name: 'Test DataSource' };
      vi.mocked(DataSource.findOne).mockResolvedValue(
        existingDataSource as any
      );

      await expect(
        createDataSourceService(mockBodyBase, TEST_TOKEN)
      ).rejects.toThrow('Data source name already exists');
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should throw error if data source creation fails', async () => {
      vi.mocked(DataSource.findOne).mockResolvedValue(null);
      vi.mocked(DataSource.create).mockResolvedValue({ dataValues: {} } as any);

      await expect(
        createDataSourceService(mockBodyBase, TEST_TOKEN)
      ).rejects.toThrow('Failed to create data source');
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should create data source without dataLayers', async () => {
      const mockDataSource = {
        dataValues: {
          id: 'ds-123',
          name: 'Test DataSource',
          attribution: 'Test Attribution',
        },
        setDataLayers: vi.fn(),
      };
      const mockBodyWithoutLayers = {
        ...mockBodyBase,
        dataLayers: [],
      };
      const mockUserInfo = { sub: 'user-123' };

      vi.mocked(DataSource.findOne).mockResolvedValue(null);
      vi.mocked(DataSource.create).mockResolvedValue(mockDataSource as any);
      vi.mocked(SourceConfigModel.create).mockResolvedValue({} as any);
      vi.mocked(SecurityConfigModel.create).mockResolvedValue({} as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: mockUserInfo,
      } as any);
      vi.mocked(createAssetHandler).mockResolvedValue({} as any);
      vi.mocked(insertAsset).mockResolvedValue();

      await createDataSourceService(mockBodyWithoutLayers, TEST_TOKEN);

      expect(DataLayer.findAll).not.toHaveBeenCalled();
      expect(mockDataSource.setDataLayers).not.toHaveBeenCalled();
    });

    it('should create a data source with OTHER security type (no OAuth)', async () => {
      const mockBodyWithOther = {
        name: 'Other Security DataSource',
        attribution: 'Other Attribution',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com/wms',
          headers: { 'Content-Type': 'application/json' },
        },
        securityConfiguration: {
          type: SecurityType.OTHER,
          headers: { Authorization: 'Bearer token' },
        },
        dataLayers: [],
      };

      const mockDataSource = {
        dataValues: {
          id: 'ds-other-123',
          name: 'Other Security DataSource',
          attribution: 'Other Attribution',
        },
        setDataLayers: vi.fn(),
      };
      const mockSourceConfig = {
        source_type_id: SourceType.EXTERNAL,
        url: 'https://example.com/wms',
        headers: { 'Content-Type': 'application/json' },
      };
      const mockSecurityConfig = {
        security_type_id: SecurityType.OTHER,
        headers: { Authorization: 'Bearer token' },
      };
      const mockUserInfo = { sub: 'user-123' };
      const mockAssetBody = {
        name: 'Other Security DataSource',
        type: AssetsType.DATASOURCE,
        owner: 'user-123',
        data_id: 'ds-other-123',
      };

      vi.mocked(DataSource.findOne).mockResolvedValue(null);
      vi.mocked(DataSource.create).mockResolvedValue(mockDataSource as any);
      vi.mocked(SourceConfigModel.create).mockResolvedValue(
        mockSourceConfig as any
      );
      vi.mocked(SecurityConfigModel.create).mockResolvedValue(
        mockSecurityConfig as any
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: mockUserInfo,
      } as any);
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody as any);
      vi.mocked(insertAsset).mockResolvedValue();

      const result = await createDataSourceService(mockBodyWithOther, TEST_TOKEN);

      expect(SecurityConfigModel.create).toHaveBeenCalledWith(
        {
          security_type_id: SecurityType.OTHER,
          headers: { Authorization: 'Bearer token' },
          datasource_id: 'ds-other-123',
        },
        { transaction: mockTransaction }
      );
      expect(mockTransaction.commit).toHaveBeenCalled();

      expect(result).toEqual({
        id: 'ds-other-123',
        name: 'Other Security DataSource',
        attribution: 'Other Attribution',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com/wms',
          headers: { 'Content-Type': 'application/json' },
        },
        securityConfiguration: {
          type: SecurityType.OTHER,
          authServer: undefined,
          clientId: undefined,
          clientSecret: undefined,
          headers: { Authorization: 'Bearer token' },
        },
      });
    });
  });

  describe('listDataSourcesService', () => {
    const mockParams = [{ field: 'name', operator: 'eq', value: 'test' }];
    const mockToken = TEST_TOKEN;

    it('should return technician response for technician role', async () => {
      const mockDataSources = [
        {
          dataValues: { id: 'ds-1', name: 'DataSource 1' },
          DataLayers: [],
        },
      ];
      const mockUserInfo = { roles: [Roles.TECHNICIAN] };
      const mockTechnicianResponse = { id: 'ds-1', name: 'DataSource 1' };

      vi.mocked(buildQuery).mockReturnValue({});
      vi.mocked(DataSource.findAll).mockResolvedValue(mockDataSources as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue(
        mockUserInfo as any
      );
      vi.mocked(toDataSourceTechnicianResponse).mockResolvedValue(
        mockTechnicianResponse as any
      );

      const result = await listDataSourcesService(mockParams, mockToken);

      expect(buildQuery).toHaveBeenCalledWith(mockParams, DataSource);
      expect(DataSource.findAll).toHaveBeenCalledWith({
        where: {},
        include: expect.arrayContaining([
          { model: DataLayer, as: 'DataLayers' },
          expect.objectContaining({ model: SourceConfigModel }),
          expect.objectContaining({ model: SecurityConfigModel }),
        ]),
        order: [['updated_at', 'DESC']],
      });
      expect(result).toEqual([mockTechnicianResponse]);
    });

    it('should return full response for non-technician role', async () => {
      const mockDataSources = [
        {
          dataValues: { id: 'ds-1', name: 'DataSource 1' },
          DataLayers: [],
          get: vi.fn((key: string) => {
            if (key === 'SourceConfiguration') return mockSourceConfig;
            if (key === 'SecurityConfiguration') return mockSecurityConfig;
            return undefined;
          }),
        },
      ];
      const mockUserInfo = { roles: [Roles.ADMIN] };
      const mockSourceConfig = { source_type_id: SourceType.EXTERNAL };
      const mockSecurityConfig = { security_type_id: SecurityType.OTHER };
      const mockFullResponse = {
        id: 'ds-1',
        name: 'DataSource 1',
        sourceConfiguration: {},
      };

      vi.mocked(buildQuery).mockReturnValue({});
      vi.mocked(DataSource.findAll).mockResolvedValue(mockDataSources as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue(
        mockUserInfo as any
      );
      vi.mocked(toDataSourceResponse).mockResolvedValue(
        mockFullResponse as any
      );

      const result = await listDataSourcesService(mockParams, mockToken);

      expect(toDataSourceResponse).toHaveBeenCalledWith(
        mockDataSources[0],
        mockSourceConfig,
        mockSecurityConfig
      );
      expect(result).toEqual([mockFullResponse]);
    });

    it('should filter by sourceConfiguration fields', async () => {
      const paramsWithSourceConfig = [
        { field: 'name', operator: 'eq', value: 'test' },
        {
          field: 'sourceConfiguration.type',
          operator: 'eq',
          value: 'EXTERNAL',
        },
      ];
      const mockDataSources = [
        {
          dataValues: { id: 'ds-1', name: 'DataSource 1' },
          DataLayers: [],
          get: vi.fn(() => undefined),
        },
      ];
      const mockUserInfo = { roles: [Roles.ADMIN] };

      vi.mocked(buildQuery).mockReturnValue({ type: 'EXTERNAL' });
      vi.mocked(DataSource.findAll).mockResolvedValue(mockDataSources as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue(
        mockUserInfo as any
      );
      vi.mocked(toDataSourceResponse).mockResolvedValue({} as any);

      await listDataSourcesService(paramsWithSourceConfig, mockToken);

      expect(DataSource.findAll).toHaveBeenCalledWith({
        where: { type: 'EXTERNAL' },
        include: expect.arrayContaining([
          expect.objectContaining({
            model: SourceConfigModel,
            where: { type: 'EXTERNAL' },
            required: true,
          }),
        ]),
        order: [['updated_at', 'DESC']],
      });
    });

    it('should filter by securityConfiguration fields', async () => {
      const paramsWithSecurityConfig = [
        { field: 'name', operator: 'eq', value: 'test' },
        {
          field: 'securityConfiguration.type',
          operator: 'eq',
          value: 'OAUTH2',
        },
      ];
      const mockDataSources = [
        {
          dataValues: { id: 'ds-1', name: 'DataSource 1' },
          DataLayers: [],
          get: vi.fn(() => undefined),
        },
      ];
      const mockUserInfo = { roles: [Roles.ADMIN] };

      vi.mocked(buildQuery).mockReturnValue({ type: 'OAUTH2' });
      vi.mocked(DataSource.findAll).mockResolvedValue(mockDataSources as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue(
        mockUserInfo as any
      );
      vi.mocked(toDataSourceResponse).mockResolvedValue({} as any);

      await listDataSourcesService(paramsWithSecurityConfig, mockToken);

      expect(DataSource.findAll).toHaveBeenCalledWith({
        where: { type: 'OAUTH2' },
        include: expect.arrayContaining([
          expect.objectContaining({
            model: SecurityConfigModel,
            where: { type: 'OAUTH2' },
            required: true,
          }),
        ]),
        order: [['updated_at', 'DESC']],
      });
    });

    it('should call findAll when page or pageSize is undefined', async () => {
      const mockDataSources = [
        {
          dataValues: { id: 'ds-1', name: 'DataSource 1' },
          DataLayers: [],
          get: vi.fn(() => undefined),
        },
      ];
      const mockUserInfo = { roles: [Roles.ADMIN] };

      vi.mocked(buildQuery).mockReturnValue({});
      vi.mocked(DataSource.findAll).mockResolvedValue(mockDataSources as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue(
        mockUserInfo as any
      );
      vi.mocked(toDataSourceResponse).mockResolvedValue({} as any);

      // No page or pageSize → should use findAll
      await listDataSourcesService(mockParams, mockToken);

      expect(DataSource.findAll).toHaveBeenCalled();
      expect(DataSource.findAndCountAll).not.toHaveBeenCalled();
    });

    it('should use findAndCountAll and return paginated shape for ADMIN role', async () => {
      const mockRows = [
        {
          dataValues: { id: 'ds-1', name: 'DataSource 1' },
          DataLayers: [],
          get: vi.fn((key: string) => {
            if (key === 'SourceConfiguration')
              return { source_type_id: SourceType.EXTERNAL };
            if (key === 'SecurityConfiguration')
              return { security_type_id: SecurityType.OTHER };
            return undefined;
          }),
        },
      ];
      const mockUserInfo = { roles: [Roles.ADMIN] };
      const mockFullResponse = { id: 'ds-1', name: 'DataSource 1' };

      vi.mocked(buildQuery).mockReturnValue({});
      vi.mocked(DataSource.findAndCountAll).mockResolvedValue({
        rows: mockRows,
        count: 25,
      } as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue(
        mockUserInfo as any
      );
      vi.mocked(toDataSourceResponse).mockResolvedValue(
        mockFullResponse as any
      );

      const result = await listDataSourcesService(mockParams, mockToken, 2, 10);

      expect(DataSource.findAndCountAll).toHaveBeenCalledWith({
        where: {},
        include: expect.any(Array),
        order: [['updated_at', 'DESC']],
        limit: 10,
        offset: 10,
        distinct: true,
      });
      expect(DataSource.findAll).not.toHaveBeenCalled();
      expect(result).toEqual({
        dataSources: [mockFullResponse],
        total: 25,
        page: 2,
        pageSize: 10,
      });
    });

    it('should use findAndCountAll and return paginated shape for TECHNICIAN role', async () => {
      const mockRows = [
        {
          dataValues: { id: 'ds-1', name: 'DataSource 1' },
          DataLayers: [],
        },
      ];
      const mockUserInfo = { roles: [Roles.TECHNICIAN] };
      const mockTechResponse = { id: 'ds-1', name: 'DataSource 1' };

      vi.mocked(buildQuery).mockReturnValue({});
      vi.mocked(DataSource.findAndCountAll).mockResolvedValue({
        rows: mockRows,
        count: 5,
      } as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue(
        mockUserInfo as any
      );
      vi.mocked(toDataSourceTechnicianResponse).mockResolvedValue(
        mockTechResponse as any
      );

      const result = await listDataSourcesService(mockParams, mockToken, 1, 5);

      expect(DataSource.findAndCountAll).toHaveBeenCalledWith({
        where: {},
        include: expect.any(Array),
        order: [['updated_at', 'DESC']],
        limit: 5,
        offset: 0,
        distinct: true,
      });
      expect(result).toEqual({
        dataSources: [mockTechResponse],
        total: 5,
        page: 1,
        pageSize: 5,
      });
    });

    it('should return only id and name when select parameter is true', async () => {
      const mockDataSources = [
        {
          dataValues: {
            id: 'datasource-id-1',
            name: 'DataSource One',
          },
        },
        {
          dataValues: {
            id: 'datasource-id-2',
            name: 'DataSource Two',
          },
        },
      ];
      const mockUserInfo = { roles: [Roles.ADMIN] };

      vi.mocked(buildQuery).mockReturnValue({});
      vi.mocked(DataSource.findAll).mockResolvedValue(mockDataSources as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue(
        mockUserInfo as any
      );

      const result = await listDataSourcesService(
        mockParams,
        mockToken,
        undefined,
        undefined,
        true
      );

      expect(DataSource.findAll).toHaveBeenCalledWith({
        where: {},
        attributes: ['id', 'name'],
        include: [],
        order: [['updated_at', 'DESC']],
      });
      expect(Array.isArray(result)).toBe(true);
      if (Array.isArray(result)) {
        expect(result).toEqual([
          { id: 'datasource-id-1', name: 'DataSource One' },
          { id: 'datasource-id-2', name: 'DataSource Two' },
        ]);
      }
      expect(toDataSourceResponse).not.toHaveBeenCalled();
      expect(toDataSourceTechnicianResponse).not.toHaveBeenCalled();
    });

    it('should return paginated select response when select=true with pagination', async () => {
      const mockDataSources = [
        {
          dataValues: {
            id: 'datasource-id-1',
            name: 'DataSource One',
          },
        },
        {
          dataValues: {
            id: 'datasource-id-2',
            name: 'DataSource Two',
          },
        },
      ];
      const mockUserInfo = { roles: [Roles.ADMIN] };

      vi.mocked(buildQuery).mockReturnValue({});
      vi.mocked(DataSource.findAndCountAll).mockResolvedValue({
        rows: mockDataSources,
        count: 15,
      } as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue(
        mockUserInfo as any
      );

      const result = await listDataSourcesService(
        mockParams,
        mockToken,
        1,
        10,
        true
      );

      expect(DataSource.findAndCountAll).toHaveBeenCalledWith({
        where: {},
        attributes: ['id', 'name'],
        include: [],
        order: [['updated_at', 'DESC']],
        limit: 10,
        offset: 0,
        distinct: true,
      });
      expect(result).toEqual({
        dataSources: [
          { id: 'datasource-id-1', name: 'DataSource One' },
          { id: 'datasource-id-2', name: 'DataSource Two' },
        ],
        total: 15,
        page: 1,
        pageSize: 10,
      });
      expect(toDataSourceResponse).not.toHaveBeenCalled();
      expect(toDataSourceTechnicianResponse).not.toHaveBeenCalled();
    });
  });

  describe('getDataSourceByIdService', () => {
    it('should throw error if dataSourceId is not provided', async () => {
      await expect(getDataSourceByIdService('', TEST_TOKEN)).rejects.toThrow(
        'dataSourceId is required'
      );
    });

    it('should throw error if data source not found', async () => {
      vi.mocked(DataSource.findByPk).mockResolvedValue(null);

      await expect(
        getDataSourceByIdService('ds-123', TEST_TOKEN)
      ).rejects.toThrow('Data source not found');
    });

    it('should return technician response for technician role', async () => {
      const mockDataSource = {
        dataValues: { id: 'ds-123', name: 'Test DataSource' },
        DataLayers: [],
      };
      const mockUserInfo = { roles: [Roles.TECHNICIAN] };
      const mockTechnicianResponse = { id: 'ds-123', name: 'Test DataSource' };

      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSource as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue(
        mockUserInfo as any
      );
      vi.mocked(toDataSourceTechnicianResponse).mockReturnValue(
        mockTechnicianResponse as any
      );

      const result = await getDataSourceByIdService('ds-123', TEST_TOKEN);

      expect(DataSource.findByPk).toHaveBeenCalledWith('ds-123', {
        include: { model: DataLayer, as: 'DataLayers' },
      });
      expect(result).toEqual(mockTechnicianResponse);
    });

    it('should return full response for non-technician role', async () => {
      const mockDataSource = {
        dataValues: { id: 'ds-123', name: 'Test DataSource' },
        DataLayers: [],
      };
      const mockUserInfo = { roles: [Roles.ADMIN] };
      const mockSourceConfig = { source_type_id: SourceType.EXTERNAL };
      const mockSecurityConfig = { security_type_id: SecurityType.OTHER };
      const mockFullResponse = {
        id: 'ds-123',
        name: 'Test DataSource',
        sourceConfiguration: {},
      };

      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSource as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue(
        mockUserInfo as any
      );
      vi.mocked(SourceConfigModel.findOne).mockResolvedValue(
        mockSourceConfig as any
      );
      vi.mocked(SecurityConfigModel.findOne).mockResolvedValue(
        mockSecurityConfig as any
      );
      vi.mocked(toDataSourceResponse).mockReturnValue(mockFullResponse as any);

      const result = await getDataSourceByIdService('ds-123', TEST_TOKEN);

      expect(result).toEqual(mockFullResponse);
    });
  });

  describe('updateDataSourceService', () => {
    const mockBody = {
      name: 'Updated DataSource',
      attribution: 'Updated Attribution',
      sourceConfiguration: {
        type: SourceType.EU_LDT_DATA_PLATFORM,
        url: 'https://updated.com/wfs',
        headers: { Updated: 'header' },
      },
      securityConfiguration: {
        type: SecurityType.EXTERNAL_OAUTH2,
        authServer: 'https://auth.updated.com',
        clientId: 'updatedClient',
        clientSecret: FAKE_CLIENT_SECRET,
        headers: { 'Updated-Auth': 'token' },
      },
    };

    it('should throw error if dataSourceId is not provided', async () => {
      await expect(
        updateDataSourceService('', mockBody, TEST_TOKEN)
      ).rejects.toThrow('dataSourceId is required');
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should throw error if data source not found', async () => {
      vi.mocked(DataSource.findByPk).mockResolvedValue(null);

      await expect(
        updateDataSourceService('ds-123', mockBody, TEST_TOKEN)
      ).rejects.toThrow('Data source not found');

      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should throw error if new name already exists', async () => {
      const mockDataSource = { id: 'ds-123', name: 'Old Name' };
      const existingDataSource = { id: 'ds-456', name: 'Updated DataSource' };

      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSource as any);
      vi.mocked(DataSource.findOne).mockResolvedValue(
        existingDataSource as any
      );

      await expect(
        updateDataSourceService('ds-123', mockBody, TEST_TOKEN)
      ).rejects.toThrow('Data source name already exists');
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should update data source successfully', async () => {
      const mockDataSource = { id: 'ds-123', name: 'Old Name' };
      const mockUserInfo = { sub: 'user-123' };
      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: { action: ActionType.UPDATE },
        assetLineage: [],
      };
      const mockUpdatedDataSource = {
        id: 'ds-123',
        name: 'Updated DataSource',
      };

      const mockDataSourceForGet = {
        dataValues: { id: 'ds-123', name: 'Updated DataSource' },
        Municipalities: [],
        DataLayers: [],
      };
      const mockSourceConfigForGet = {
        source_type_id: SourceType.EU_LDT_DATA_PLATFORM,
      };
      const mockSecurityConfigForGet = {
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
      };

      vi.mocked(DataSource.findByPk)
        .mockResolvedValueOnce(mockDataSource as any)
        .mockResolvedValueOnce(mockDataSourceForGet as any);

      vi.mocked(DataSource.findOne).mockResolvedValue(null);
      vi.mocked(DataSource.update).mockResolvedValue([1] as any);
      vi.mocked(SourceConfigModel.update).mockResolvedValue([1] as any);
      vi.mocked(SecurityConfigModel.update).mockResolvedValue([1] as any);
      vi.mocked(authProvider.getUserInfo)
        .mockResolvedValueOnce({
          userInfo: mockUserInfo,
        } as any)
        .mockResolvedValueOnce({
          roles: [Roles.ADMIN],
        } as any);
      vi.mocked(updateAssetHandler).mockResolvedValue(mockAssetsData as any);
      vi.mocked(updateAssetWithLineage).mockResolvedValue();

      vi.mocked(SourceConfigModel.findOne).mockResolvedValue(
        mockSourceConfigForGet as any
      );
      vi.mocked(SecurityConfigModel.findOne).mockResolvedValue(
        mockSecurityConfigForGet as any
      );
      vi.mocked(toDataSourceResponse).mockReturnValue(
        mockUpdatedDataSource as any
      );

      const result = await updateDataSourceService(
        'ds-123',
        mockBody,
        TEST_TOKEN
      );

      expect(DataSource.update).toHaveBeenCalledWith(
        { name: 'Updated DataSource', attribution: 'Updated Attribution' },
        { where: { id: 'ds-123' }, transaction: mockTransaction }
      );
      expect(SourceConfigModel.update).toHaveBeenCalledWith(
        {
          source_type_id: SourceType.EU_LDT_DATA_PLATFORM,
          url: 'https://updated.com/wfs',
          headers: { Updated: 'header' },
        },
        { where: { datasource_id: 'ds-123' }, transaction: mockTransaction }
      );
      
      const securityUpdateCall = vi.mocked(SecurityConfigModel.update).mock.calls[0]?.[0];
      expect(securityUpdateCall).toBeDefined();
      expect(securityUpdateCall?.client_secret).toBeDefined();
      
      const decryptedSecret = decryptSecret(securityUpdateCall?.client_secret as string, Buffer.from(TEST_MASTER_KEY, 'hex'));
      
      expect(securityUpdateCall).toMatchObject({
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        headers: { 'Updated-Auth': 'token' },
        auth_server: 'https://auth.updated.com',
        client_id: 'updatedClient',
      });
      expect(decryptedSecret).toBe(FAKE_CLIENT_SECRET);
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        'asset-123',
        { action: ActionType.UPDATE },
        [],
        mockTransaction,
        undefined
      );
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(result).toEqual(mockUpdatedDataSource);
    });

    it('should handle partial updates', async () => {
      const partialBody = {
        name: 'Partially Updated',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
          headers: {},
        },
        securityConfiguration: {
          type: SecurityType.OTHER,
          headers: {},
        },
      };
      const mockDataSource = { id: 'ds-123', name: 'Old Name' };
      const mockUserInfo = { sub: 'user-123' };
      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: { action: ActionType.UPDATE },
        assetLineage: [],
      };
      const mockUpdatedDataSource = {
        id: 'ds-123',
        name: 'Partially Updated',
      };

      const mockDataSourceForGet = {
        dataValues: { id: 'ds-123', name: 'Partially Updated' },
        Municipalities: [],
        DataLayers: [],
      };
      const mockSourceConfigForGet = {
        source_type_id: SourceType.EXTERNAL,
      };
      const mockSecurityConfigForGet = {
        security_type_id: SecurityType.OTHER,
      };

      vi.mocked(DataSource.findByPk)
        .mockResolvedValueOnce(mockDataSource as any)
        .mockResolvedValueOnce(mockDataSourceForGet as any);

      vi.mocked(DataSource.findOne).mockResolvedValue(null);
      vi.mocked(DataSource.update).mockResolvedValue([1] as any);
      vi.mocked(SourceConfigModel.update).mockResolvedValue([1] as any);
      vi.mocked(SecurityConfigModel.update).mockResolvedValue([1] as any);
      vi.mocked(authProvider.getUserInfo)
        .mockResolvedValueOnce({
          userInfo: mockUserInfo,
        } as any)
        .mockResolvedValueOnce({
          roles: [Roles.ADMIN],
        } as any);
      vi.mocked(updateAssetHandler).mockResolvedValue(mockAssetsData as any);
      vi.mocked(updateAssetWithLineage).mockResolvedValue();

      vi.mocked(SourceConfigModel.findOne).mockResolvedValue(
        mockSourceConfigForGet as any
      );
      vi.mocked(SecurityConfigModel.findOne).mockResolvedValue(
        mockSecurityConfigForGet as any
      );
      vi.mocked(toDataSourceResponse).mockReturnValue(
        mockUpdatedDataSource as any
      );

      const result = await updateDataSourceService(
        'ds-123',
        partialBody,
        TEST_TOKEN
      );

      expect(DataSource.update).toHaveBeenCalledWith(
        { name: 'Partially Updated' },
        { where: { id: 'ds-123' }, transaction: mockTransaction }
      );
      expect(SourceConfigModel.update).toHaveBeenCalled();
      expect(SecurityConfigModel.update).toHaveBeenCalled();
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(result).toEqual(mockUpdatedDataSource);
    });

    it('should update data source without changing name', async () => {
      const bodyWithoutName = {
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://updated.com',
          headers: {},
        },
      };
      const mockDataSource = { id: 'ds-123', name: 'Original Name' };
      const mockDataSourceForGet = {
        dataValues: { id: 'ds-123', name: 'Original Name' },
        Municipalities: [],
        DataLayers: [],
      };
      const mockUserInfo = { sub: 'user-123' };

      vi.mocked(DataSource.findByPk)
        .mockResolvedValueOnce(mockDataSource as any)
        .mockResolvedValueOnce(mockDataSourceForGet as any);

      vi.mocked(SourceConfigModel.update).mockResolvedValue([1] as any);
      vi.mocked(authProvider.getUserInfo)
        .mockResolvedValueOnce({ userInfo: mockUserInfo } as any)
        .mockResolvedValueOnce({ roles: [Roles.ADMIN] } as any);
      vi.mocked(updateAssetHandler).mockResolvedValue({} as any);
      vi.mocked(updateAssetWithLineage).mockResolvedValue();
      vi.mocked(SourceConfigModel.findOne).mockResolvedValue({} as any);
      vi.mocked(SecurityConfigModel.findOne).mockResolvedValue({} as any);
      vi.mocked(toDataSourceResponse).mockReturnValue({} as any);

      await updateDataSourceService(
        'ds-123',
        bodyWithoutName as any,
        TEST_TOKEN
      );

      expect(DataSource.update).not.toHaveBeenCalled();
      expect(SourceConfigModel.update).toHaveBeenCalled();
    });

    it('should update data source without changing sourceConfiguration', async () => {
      const bodyWithoutSourceConfig = {
        name: 'Updated Name',
      };
      const mockDataSource = { id: 'ds-123', name: 'Original Name' };
      const mockDataSourceForGet = {
        dataValues: { id: 'ds-123', name: 'Updated Name' },
        Municipalities: [],
        DataLayers: [],
      };
      const mockUserInfo = { sub: 'user-123' };

      vi.mocked(DataSource.findByPk)
        .mockResolvedValueOnce(mockDataSource as any)
        .mockResolvedValueOnce(mockDataSourceForGet as any);

      vi.mocked(DataSource.findOne).mockResolvedValue(null);
      vi.mocked(DataSource.update).mockResolvedValue([1] as any);
      vi.mocked(authProvider.getUserInfo)
        .mockResolvedValueOnce({ userInfo: mockUserInfo } as any)
        .mockResolvedValueOnce({ roles: [Roles.ADMIN] } as any);
      vi.mocked(updateAssetHandler).mockResolvedValue({} as any);
      vi.mocked(updateAssetWithLineage).mockResolvedValue();
      vi.mocked(SourceConfigModel.findOne).mockResolvedValue({} as any);
      vi.mocked(SecurityConfigModel.findOne).mockResolvedValue({} as any);
      vi.mocked(toDataSourceResponse).mockReturnValue({} as any);

      await updateDataSourceService(
        'ds-123',
        bodyWithoutSourceConfig as any,
        TEST_TOKEN
      );

      expect(DataSource.update).toHaveBeenCalled();
      expect(SourceConfigModel.update).not.toHaveBeenCalled();
    });

    it('should update data source without changing securityConfiguration', async () => {
      const bodyWithoutSecurityConfig = {
        name: 'Updated Name',
      };
      const mockDataSource = { id: 'ds-123', name: 'Original Name' };
      const mockDataSourceForGet = {
        dataValues: { id: 'ds-123', name: 'Updated Name' },
        Municipalities: [],
        DataLayers: [],
      };
      const mockUserInfo = { sub: 'user-123' };

      vi.mocked(DataSource.findByPk)
        .mockResolvedValueOnce(mockDataSource as any)
        .mockResolvedValueOnce(mockDataSourceForGet as any);

      vi.mocked(DataSource.findOne).mockResolvedValue(null);
      vi.mocked(DataSource.update).mockResolvedValue([1] as any);
      vi.mocked(authProvider.getUserInfo)
        .mockResolvedValueOnce({ userInfo: mockUserInfo } as any)
        .mockResolvedValueOnce({ roles: [Roles.ADMIN] } as any);
      vi.mocked(updateAssetHandler).mockResolvedValue({} as any);
      vi.mocked(updateAssetWithLineage).mockResolvedValue();
      vi.mocked(SourceConfigModel.findOne).mockResolvedValue({} as any);
      vi.mocked(SecurityConfigModel.findOne).mockResolvedValue({} as any);
      vi.mocked(toDataSourceResponse).mockReturnValue({} as any);

      await updateDataSourceService(
        'ds-123',
        bodyWithoutSecurityConfig as any,
        TEST_TOKEN
      );

      expect(DataSource.update).toHaveBeenCalled();
      expect(SecurityConfigModel.update).not.toHaveBeenCalled();
    });
  });

  describe('deleteDataSourceService', () => {
    it('should throw error if dataSourceId is not provided', async () => {
      await expect(
        deleteDataSourceService('', TEST_TOKEN, 'user-123', mockTransaction)
      ).rejects.toThrow('dataSourceId is required');
    });

    it('should throw error if data source not found', async () => {
      vi.mocked(DataSource.findByPk).mockResolvedValue(null);

      await expect(
        deleteDataSourceService(
          'ds-123',
          TEST_TOKEN,
          'user-123',
          mockTransaction
        )
      ).rejects.toThrow('dataSource not found');
    });

    it('should delete data source with dependencies', async () => {
      const mockDataSource = {
        id: 'ds-123',
        name: 'Test DataSource',
        dataValues: { id: 'ds-123', name: 'Test DataSource' },
        destroy: vi.fn(),
      };
      const mockDependencies = {
        DataSource: {
          id: 'ds-123',
          name: 'Test DataSource',
          DataLayers: [
            {
              id: 'layer-1',
              name: 'Layer 1',
            },
          ],
        },
      };
      const mockUserInfo = { sub: 'user-123' };
      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: { action: ActionType.DELETE },
        assetLineage: [],
      };

      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSource as any);
      vi.mocked(analyzeDataSourcesDependencies).mockResolvedValue(
        mockDependencies as any
      );
      vi.mocked(cascadeDeleteDataSource).mockResolvedValue();
      vi.mocked(SourceConfigModel.destroy).mockResolvedValue(1 as any);
      vi.mocked(SecurityConfigModel.destroy).mockResolvedValue(1 as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: mockUserInfo,
      } as any);
      vi.mocked(deleteAssetHandler).mockResolvedValue(mockAssetsData as any);
      vi.mocked(updateAssetWithLineage).mockResolvedValue();

      const result = await deleteDataSourceService(
        'ds-123',
        TEST_TOKEN,
        'user-123',
        mockTransaction
      );

      expect(DataSource.findByPk).toHaveBeenCalledWith('ds-123', {
        transaction: mockTransaction,
      });
      expect(analyzeDataSourcesDependencies).toHaveBeenCalledWith('ds-123');
      expect(cascadeDeleteDataSource).toHaveBeenCalledWith(
        mockDependencies,
        'user-123',
        mockTransaction
      );
      expect(SourceConfigModel.destroy).toHaveBeenCalledWith({
        where: { datasource_id: 'ds-123' },
        transaction: mockTransaction,
      });
      expect(SecurityConfigModel.destroy).toHaveBeenCalledWith({
        where: { datasource_id: 'ds-123' },
        transaction: mockTransaction,
      });
      expect(mockDataSource.destroy).toHaveBeenCalledWith({
        transaction: mockTransaction,
      });
      expect(deleteAssetHandler).toHaveBeenCalledWith(
        'ds-123',
        'user-123',
        mockDataSource.dataValues,
        []
      );
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        'asset-123',
        { action: ActionType.DELETE },
        [],
        mockTransaction
      );
      expect(result).toEqual({ deleted: true });
    });

    it('should delete data source without dependencies', async () => {
      const mockDataSource = {
        id: 'ds-123',
        name: 'Test DataSource',
        dataValues: { id: 'ds-123', name: 'Test DataSource' },
        destroy: vi.fn(),
      };
      const mockUserInfo = { sub: 'user-123' };
      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: { action: ActionType.DELETE },
        assetLineage: [],
      };

      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSource as any);
      vi.mocked(analyzeDataSourcesDependencies).mockResolvedValue(null);
      vi.mocked(SourceConfigModel.destroy).mockResolvedValue(1 as any);
      vi.mocked(SecurityConfigModel.destroy).mockResolvedValue(1 as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: mockUserInfo,
      } as any);
      vi.mocked(deleteAssetHandler).mockResolvedValue(mockAssetsData as any);
      vi.mocked(updateAssetWithLineage).mockResolvedValue();

      const result = await deleteDataSourceService(
        'ds-123',
        TEST_TOKEN,
        'user-123',
        mockTransaction
      );

      expect(analyzeDataSourcesDependencies).toHaveBeenCalledWith('ds-123');
      expect(cascadeDeleteDataSource).not.toHaveBeenCalled();
      expect(SourceConfigModel.destroy).toHaveBeenCalledWith({
        where: { datasource_id: 'ds-123' },
        transaction: mockTransaction,
      });
      expect(SecurityConfigModel.destroy).toHaveBeenCalledWith({
        where: { datasource_id: 'ds-123' },
        transaction: mockTransaction,
      });
      expect(mockDataSource.destroy).toHaveBeenCalledWith({
        transaction: mockTransaction,
      });
      expect(deleteAssetHandler).toHaveBeenCalledWith(
        'ds-123',
        'user-123',
        mockDataSource.dataValues,
        []
      );
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        'asset-123',
        { action: ActionType.DELETE },
        [],
        mockTransaction
      );
      expect(result).toEqual({ deleted: true });
    });
  });

  describe('checkDataSourceDependenciesService', () => {
    it('should throw error when dataSourceId is not provided', async () => {
      await expect(checkDataSourceDependenciesService('')).rejects.toThrow(
        'dataSourceId is required'
      );
    });

    it('should throw error when data source is not found', async () => {
      const dataSourceId = '123e4567-e89b-12d3-a456-426614174000';

      vi.mocked(DataSource.findByPk).mockResolvedValue(null);

      await expect(
        checkDataSourceDependenciesService(dataSourceId)
      ).rejects.toThrow('Data source not found');
    });

    it('should return dependencies when data source has dependencies', async () => {
      const dataSourceId = '123e4567-e89b-12d3-a456-426614174000';
      const mockDependencies = {
        DataSource: {
          DataLayers: [
            {
              id: 'layer-1',
              name: 'Layer 1',
              type: 'Feature Layer',
            },
            {
              id: 'layer-2',
              name: 'Layer 2',
              type: 'Raster Layer',
            },
          ],
        },
      };

      const mockDataSource = {
        id: dataSourceId,
        name: 'Test DataSource',
      };

      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSource as any);
      vi.mocked(analyzeDataSourcesDependencies).mockResolvedValue(
        mockDependencies as any
      );

      const result = await checkDataSourceDependenciesService(dataSourceId);

      expect(DataSource.findByPk).toHaveBeenCalledWith(dataSourceId);
      expect(analyzeDataSourcesDependencies).toHaveBeenCalledWith(dataSourceId);
      expect(result).toEqual(mockDependencies);
    });

    it('should return null when data source has no dependencies', async () => {
      const dataSourceId = '123e4567-e89b-12d3-a456-426614174000';

      const mockDataSource = {
        id: dataSourceId,
        name: 'Test DataSource',
      };

      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSource as any);
      vi.mocked(analyzeDataSourcesDependencies).mockResolvedValue(null);

      const result = await checkDataSourceDependenciesService(dataSourceId);

      expect(DataSource.findByPk).toHaveBeenCalledWith(dataSourceId);
      expect(analyzeDataSourcesDependencies).toHaveBeenCalledWith(dataSourceId);
      expect(result).toBeNull();
    });
  });
});
