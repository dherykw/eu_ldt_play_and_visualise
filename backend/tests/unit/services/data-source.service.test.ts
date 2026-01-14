// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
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

const FAKE_CLIENT_SECRET = `secret-${Date.now()}`;

vi.mock('../../../src/models/dataSource.model', () => ({
  DataSource: {
    create: vi.fn(),
    findAll: vi.fn(),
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

      expect(result).toEqual({
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        headers: { 'Content-Type': 'application/json' },
        datasource_id: 'ds-123',
        auth_server: 'https://auth.example.com',
        client_id: 'client123',
        client_secret: FAKE_CLIENT_SECRET,
      });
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
      sourceConfiguration: {
        type: SourceType.EXTERNAL,
        url: 'https://example.com/wms',
        headers: { 'Content-Type': 'application/json' },
      },
      securityConfiguration: {
        type: SecurityType.OTHER,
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
      const mockDataLayers = [
        { id: 'layer-1', name: 'Layer 1' },
        { id: 'layer-2', name: 'Layer 2' },
      ];
      const mockUserInfo = { sub: 'user-123' };
      const mockAssetBody = {
        name: 'Test DataSource',
        type: AssetsType.DATASOURCE,
        owner: 'user-123',
        data_id: 'ds-123',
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

      const result = await createDataSourceService(mockBodyBase, 'token123');

      expect(DataSource.create).toHaveBeenCalledWith(
        { name: 'Test DataSource' },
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
      expect(SecurityConfigModel.create).toHaveBeenCalled();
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

    it('should throw error if source type is invalid', async () => {
      const invalidBody = {
        ...mockBodyBase,
        sourceConfiguration: {
          ...mockBodyBase.sourceConfiguration,
          type: 'INVALID_TYPE' as any,
        },
      };

      await expect(
        createDataSourceService(invalidBody, 'token123')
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
        createDataSourceService(invalidBody, 'token123')
      ).rejects.toThrow('Invalid security type');
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should throw error if data source name already exists', async () => {
      const existingDataSource = { id: 'ds-existing', name: 'Test DataSource' };
      vi.mocked(DataSource.findOne).mockResolvedValue(
        existingDataSource as any
      );

      await expect(
        createDataSourceService(mockBodyBase, 'token123')
      ).rejects.toThrow('Data source name already exists');
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should throw error if data source creation fails', async () => {
      vi.mocked(DataSource.findOne).mockResolvedValue(null);
      vi.mocked(DataSource.create).mockResolvedValue({ dataValues: {} } as any);

      await expect(
        createDataSourceService(mockBodyBase, 'token123')
      ).rejects.toThrow('Failed to create data source');
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });
  });

  describe('listDataSourcesService', () => {
    const mockParams = { name: 'test' };
    const mockToken = 'token123';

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
        include: { model: DataLayer, as: 'DataLayers' },
      });
      expect(result).toEqual([mockTechnicianResponse]);
    });

    it('should return full response for non-technician role', async () => {
      const mockDataSources = [
        {
          dataValues: { id: 'ds-1', name: 'DataSource 1' },
          DataLayers: [],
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
      vi.mocked(SourceConfigModel.findOne).mockResolvedValue(
        mockSourceConfig as any
      );
      vi.mocked(SecurityConfigModel.findOne).mockResolvedValue(
        mockSecurityConfig as any
      );
      vi.mocked(toDataSourceResponse).mockResolvedValue(
        mockFullResponse as any
      );

      const result = await listDataSourcesService(mockParams, mockToken);

      expect(SourceConfigModel.findOne).toHaveBeenCalledWith({
        where: { datasource_id: 'ds-1' },
      });
      expect(SecurityConfigModel.findOne).toHaveBeenCalledWith({
        where: { datasource_id: 'ds-1' },
      });
      expect(result).toEqual([mockFullResponse]);
    });
  });

  describe('getDataSourceByIdService', () => {
    it('should throw error if dataSourceId is not provided', async () => {
      await expect(getDataSourceByIdService('', 'token123')).rejects.toThrow(
        'dataSourceId is required'
      );
    });

    it('should throw error if data source not found', async () => {
      vi.mocked(DataSource.findByPk).mockResolvedValue(null);

      await expect(
        getDataSourceByIdService('ds-123', 'token123')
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

      const result = await getDataSourceByIdService('ds-123', 'token123');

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

      const result = await getDataSourceByIdService('ds-123', 'token123');

      expect(result).toEqual(mockFullResponse);
    });
  });

  describe('updateDataSourceService', () => {
    const mockBody = {
      name: 'Updated DataSource',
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
        updateDataSourceService('', mockBody, 'token123')
      ).rejects.toThrow('dataSourceId is required');
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should return null if data source not found', async () => {
      vi.mocked(DataSource.findByPk).mockResolvedValue(null);

      const result = await updateDataSourceService(
        'ds-123',
        mockBody,
        'token123'
      );

      expect(result).toBeNull();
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
        updateDataSourceService('ds-123', mockBody, 'token123')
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
        'token123'
      );

      expect(DataSource.update).toHaveBeenCalledWith(
        { name: 'Updated DataSource' },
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
      expect(SecurityConfigModel.update).toHaveBeenCalled();
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        'asset-123',
        { action: ActionType.UPDATE },
        [],
        mockTransaction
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
        'token123'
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
  });

  describe('deleteDataSourceService', () => {
    it('should throw error if dataSourceId is not provided', async () => {
      await expect(
        deleteDataSourceService(
          '',
          'token123',
          false,
          'user-123',
          mockTransaction
        )
      ).rejects.toThrow('dataSourceId is required');
    });

    it('should throw error if data source not found', async () => {
      vi.mocked(DataSource.findByPk).mockResolvedValue(null);

      await expect(
        deleteDataSourceService(
          'ds-123',
          'token123',
          false,
          'user-123',
          mockTransaction
        )
      ).rejects.toThrow('dataSource not found');
    });

    it('should return dependencies without deleteConfirmation', async () => {
      const mockDataSource = { id: 'ds-123', name: 'Test DataSource' };
      const mockDependencies = {
        id: 'ds-123',
        name: 'Test DataSource',
        dataLayers: [
          {
            id: 'layer-1',
            name: 'Layer 1',
            maps: [{ id: 'map-1', name: 'Map 1' }],
          },
        ],
      };

      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSource as any);
      vi.mocked(analyzeDataSourcesDependencies).mockResolvedValue(
        mockDependencies as any
      );

      const result = await deleteDataSourceService(
        'ds-123',
        'token123',
        false,
        'user-123',
        mockTransaction
      );

      expect(DataSource.findByPk).toHaveBeenCalledWith('ds-123', {
        transaction: mockTransaction,
      });
      expect(analyzeDataSourcesDependencies).toHaveBeenCalledWith('ds-123');
      expect(result).toEqual({
        dependencies: mockDependencies,
      });
      expect(SourceConfigModel.destroy).not.toHaveBeenCalled();
      expect(SecurityConfigModel.destroy).not.toHaveBeenCalled();
      expect(cascadeDeleteDataSource).not.toHaveBeenCalled();
    });

    it('should delete data source with dependencies when deleteConfirmation is true', async () => {
      const mockDataSource = {
        id: 'ds-123',
        name: 'Test DataSource',
        destroy: vi.fn(),
      };
      const mockDependencies = {
        id: 'ds-123',
        name: 'Test DataSource',
        dataLayers: [
          {
            id: 'layer-1',
            name: 'Layer 1',
            maps: [{ id: 'map-1', name: 'Map 1' }],
          },
        ],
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
        'token123',
        true,
        'user-123',
        mockTransaction
      );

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
      expect(authProvider.getUserInfo).toHaveBeenCalledWith('token123');
      expect(deleteAssetHandler).toHaveBeenCalledWith('ds-123', 'user-123');
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        'asset-123',
        { action: ActionType.DELETE },
        [],
        mockTransaction
      );
      expect(result).toEqual({ deleted: true });
    });

    it('should delete data source without dependencies when deleteConfirmation is true', async () => {
      const mockDataSource = {
        id: 'ds-123',
        name: 'Test DataSource',
        destroy: vi.fn(),
      };
      const mockDependencies = null;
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
      vi.mocked(SourceConfigModel.destroy).mockResolvedValue(1 as any);
      vi.mocked(SecurityConfigModel.destroy).mockResolvedValue(1 as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: mockUserInfo,
      } as any);
      vi.mocked(deleteAssetHandler).mockResolvedValue(mockAssetsData as any);
      vi.mocked(updateAssetWithLineage).mockResolvedValue();

      const result = await deleteDataSourceService(
        'ds-123',
        'token123',
        true,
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
      expect(deleteAssetHandler).toHaveBeenCalledWith('ds-123', 'user-123');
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
