import { Op, col, fn, where } from 'sequelize';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { DataSource } from '../../../src/models/dataSource.model';
import { Municipality } from '../../../src/models/municipality.model';
import { SecurityConfiguration } from '../../../src/models/securityConfiguration.model';
import { SourceConfiguration } from '../../../src/models/sourceConfiguration.model';
import { authProvider } from '../../../src/providers/provider-resolver';
import {
  insertAsset,
  updateAssetWithLineage,
} from '../../../src/services/asset.service';
import {
  createDataSourceService,
  deleteDataSourceService,
  getDataSourceByIdService,
  getDataSourceByNameService,
  listDataSourcesService,
  updateDataSourceService,
} from '../../../src/services/data-source.service';
import { ActionType, AssetsType } from '../../../src/types/asset.type';
import { SecurityType, SourceType } from '../../../src/types/dataSource.types';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../../../src/utils/assetHelper';
import { Roles } from '../../../src/types/roles.enum';

vi.mock('../../../src/models/dataSource.model', () => ({
  DataSource: {
    create: vi.fn(),
    findAll: vi.fn(),
    findByPk: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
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
    destroy: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock('../../../src/models/securityConfiguration.model', () => ({
  SecurityConfiguration: {
    create: vi.fn(),
    findOne: vi.fn(),
    destroy: vi.fn(),
    update: vi.fn(),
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

describe('data-source.service', () => {
  let mockTransaction: {
    commit: () => Promise<void>;
    rollback: () => Promise<void>;
  };

  const fakeToken = `mocked.jwt.token.${Date.now()}`;

  beforeEach(() => {
    vi.clearAllMocks();
    mockTransaction = {
      commit: vi.fn().mockResolvedValue(undefined),
      rollback: vi.fn().mockResolvedValue(undefined),
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('createDataSourceService', () => {
    const mockBodyBase = {
      name: 'TestSource',
      sourceConfiguration: {
        type: SourceType.EXTERNAL,
        url: 'https://example.com',
      },
      securityConfiguration: {
        type: SecurityType.EXTERNAL_OAUTH2,
        clientId: 'client123',
        clientSecret: 'secret123',
        authServer: 'https://auth.example.com',
        headers: [{ key: 'Initial', value: 'InitialValue' }],
      },
    };

    it('should create a data source with headers', async () => {
      const mockBody = {
        ...mockBodyBase,
        sourceConfiguration: {
          ...mockBodyBase.sourceConfiguration,
          headers: [{ key: 'Test', value: 'Test Value' }],
        },
      };
      const mockDataSource = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestSource',
        },
        setMunicipalities: vi.fn().mockResolvedValue(undefined),
        setDataLayers: vi.fn().mockResolvedValue(undefined),
      };
      const mockSourceConfig = {
        source_type_id: SourceType.EXTERNAL,
        url: 'https://example.com',
        headers: mockBody.sourceConfiguration.headers,
      };
      const mockSecurityConfig = {
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        client_id: 'client123',
        client_secret: 'secret123',
        auth_server: 'https://auth.example.com',
        headers: mockBody.securityConfiguration.headers,
      };
      const mockAssetBody = {
        name: 'TestSource',
        type: AssetsType.DATASOURCE,
        owner: 'user-id-123',
        data_id: '123e4567-e89b-12d3-a456-426614174000',
        lineage: [],
        change: {
          user_id: 'user-id-123',
          action: ActionType.CREATE,
          fields: [],
        },
      };

      vi.mocked(DataSource.create).mockResolvedValue(mockDataSource as any);
      vi.mocked(SourceConfiguration.create).mockResolvedValue(
        mockSourceConfig as any
      );
      vi.mocked(SecurityConfiguration.create).mockResolvedValue(
        mockSecurityConfig as any
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id-123' },
      });
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      const result = await createDataSourceService(
        mockBody,
        mockTransaction,
        fakeToken
      );

      expect(SourceConfiguration.create).toHaveBeenCalledWith(
        {
          datasource_id: '123e4567-e89b-12d3-a456-426614174000',
          source_type_id: SourceType.EXTERNAL,
          url: 'https://example.com',
          headers: mockBody.sourceConfiguration.headers,
        },
        { transaction: mockTransaction }
      );
      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
          headers: mockBody.sourceConfiguration.headers,
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'https://auth.example.com',
          clientId: 'client123',
          clientSecret: 'secret123',
          headers: mockBody.securityConfiguration.headers,
        },
      });
    });

    it('should create a data source with municipalities and data layers', async () => {
      const mockBody = {
        ...mockBodyBase,
        municipalities: ['mun1', 'mun2'],
        dataLayers: ['layer1'],
      };
      const mockDataSource = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestSource',
        },
        setMunicipalities: vi.fn().mockResolvedValue(undefined),
        setDataLayers: vi.fn().mockResolvedValue(undefined),
      };
      const mockSourceConfig = {
        source_type_id: SourceType.EXTERNAL,
        url: 'https://example.com',
      };
      const mockSecurityConfig = {
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        client_id: 'client123',
        client_secret: 'secret123',
        auth_server: 'https://auth.example.com',
        headers: mockBodyBase.securityConfiguration.headers,
      };
      const mockMunicipalities = [{ id: 'mun1' }, { id: 'mun2' }];
      const mockDataLayers = [{ id: 'layer1' }];
      const mockAssetBody = {
        name: 'TestSource',
        type: AssetsType.DATASOURCE,
        owner: 'user-id-123',
        data_id: '123e4567-e89b-12d3-a456-426614174000',
        lineage: [],
        change: {
          user_id: 'user-id-123',
          action: ActionType.CREATE,
          fields: [],
        },
      };

      vi.mocked(DataSource.create).mockResolvedValue(mockDataSource as any);
      vi.mocked(SourceConfiguration.create).mockResolvedValue(
        mockSourceConfig as any
      );
      vi.mocked(SecurityConfiguration.create).mockResolvedValue(
        mockSecurityConfig as any
      );
      vi.mocked(Municipality.findAll).mockResolvedValue(
        mockMunicipalities as any
      );
      vi.mocked(DataLayer.findAll).mockResolvedValue(mockDataLayers as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id-123' },
      });
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      const result = await createDataSourceService(
        mockBody,
        mockTransaction,
        fakeToken
      );

      expect(DataSource.create).toHaveBeenCalledWith(
        { name: 'TestSource' },
        { transaction: mockTransaction }
      );
      expect(SourceConfiguration.create).toHaveBeenCalledWith(
        {
          datasource_id: '123e4567-e89b-12d3-a456-426614174000',
          source_type_id: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        { transaction: mockTransaction }
      );
      expect(SecurityConfiguration.create).toHaveBeenCalledWith(
        {
          datasource_id: '123e4567-e89b-12d3-a456-426614174000',
          security_type_id: SecurityType.EXTERNAL_OAUTH2,
          client_id: 'client123',
          client_secret: 'secret123',
          auth_server: 'https://auth.example.com',
          headers: mockBodyBase.securityConfiguration.headers,
        },
        { transaction: mockTransaction }
      );
      expect(Municipality.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['mun1', 'mun2'] } },
      });
      expect(DataLayer.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['layer1'] } },
      });
      expect(mockDataSource.setMunicipalities).toHaveBeenCalledWith(
        mockMunicipalities
      );
      expect(mockDataSource.setDataLayers).toHaveBeenCalledWith(mockDataLayers);
      expect(createAssetHandler).toHaveBeenCalledWith(
        mockBody,
        [],
        'user-id-123',
        mockDataSource.dataValues,
        mockDataSource.dataValues.id,
        AssetsType.DATASOURCE
      );
      expect(insertAsset).toHaveBeenCalledWith(mockAssetBody, mockTransaction);
      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'https://auth.example.com',
          clientId: 'client123',
          clientSecret: 'secret123',
          headers: mockBodyBase.securityConfiguration.headers,
        },
      });
    });

    it('should create a data source without municipalities or data layers', async () => {
      const mockBody = { ...mockBodyBase };
      const mockDataSource = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestSource',
        },
        setMunicipalities: vi.fn().mockResolvedValue(undefined),
        setDataLayers: vi.fn().mockResolvedValue(undefined),
      };
      const mockSourceConfig = {
        source_type_id: SourceType.EXTERNAL,
        url: 'https://example.com',
      };
      const mockSecurityConfig = {
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        client_id: 'client123',
        client_secret: 'secret123',
        auth_server: 'https://auth.example.com',
      };
      const mockAssetBody = {
        name: 'TestSource',
        type: AssetsType.DATASOURCE,
        owner: 'user-id-123',
        data_id: '123e4567-e89b-12d3-a456-426614174000',
        lineage: [],
        change: {
          user_id: 'user-id-123',
          action: ActionType.CREATE,
          fields: [],
        },
      };

      vi.mocked(DataSource.create).mockResolvedValue(mockDataSource as any);
      vi.mocked(SourceConfiguration.create).mockResolvedValue(
        mockSourceConfig as any
      );
      vi.mocked(SecurityConfiguration.create).mockResolvedValue(
        mockSecurityConfig as any
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id-123' },
      });
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      const result = await createDataSourceService(
        mockBody,
        mockTransaction,
        fakeToken
      );

      expect(Municipality.findAll).not.toHaveBeenCalled();
      expect(DataLayer.findAll).not.toHaveBeenCalled();
      expect(mockDataSource.setMunicipalities).not.toHaveBeenCalled();
      expect(mockDataSource.setDataLayers).not.toHaveBeenCalled();
      expect(createAssetHandler).toHaveBeenCalledWith(
        mockBody,
        [],
        'user-id-123',
        mockDataSource.dataValues,
        mockDataSource.dataValues.id,
        AssetsType.DATASOURCE
      );
      expect(insertAsset).toHaveBeenCalledWith(mockAssetBody, mockTransaction);
      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'https://auth.example.com',
          clientId: 'client123',
          clientSecret: 'secret123',
        },
      });
    });

    it('should handle municipalities with whitespace in IDs', async () => {
      const mockBody = {
        ...mockBodyBase,
        municipalities: [' mun1 ', 'mun2  '],
      };
      const mockDataSource = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestSource',
        },
        setMunicipalities: vi.fn().mockResolvedValue(undefined),
        setDataLayers: vi.fn().mockResolvedValue(undefined),
      };
      const mockSourceConfig = {
        source_type_id: SourceType.EXTERNAL,
        url: 'https://example.com',
      };
      const mockSecurityConfig = {
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        client_id: 'client123',
        client_secret: 'secret123',
        auth_server: 'https://auth.example.com',
      };
      const mockMunicipalities = [{ id: 'mun1' }, { id: 'mun2' }];
      const mockAssetBody = {
        name: 'TestSource',
        type: AssetsType.DATASOURCE,
        owner: 'user-id-123',
        data_id: '123e4567-e89b-12d3-a456-426614174000',
        lineage: [],
        change: {
          user_id: 'user-id-123',
          action: ActionType.CREATE,
          fields: [],
        },
      };

      vi.mocked(DataSource.create).mockResolvedValue(mockDataSource as any);
      vi.mocked(SourceConfiguration.create).mockResolvedValue(
        mockSourceConfig as any
      );
      vi.mocked(SecurityConfiguration.create).mockResolvedValue(
        mockSecurityConfig as any
      );
      vi.mocked(Municipality.findAll).mockResolvedValue(
        mockMunicipalities as any
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id-123' },
      });
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      const result = await createDataSourceService(
        mockBody,
        mockTransaction,
        fakeToken
      );

      expect(Municipality.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['mun1', 'mun2'] } },
      });
      expect(mockDataSource.setMunicipalities).toHaveBeenCalledWith(
        mockMunicipalities
      );
      expect(createAssetHandler).toHaveBeenCalledWith(
        mockBody,
        [],
        'user-id-123',
        mockDataSource.dataValues,
        mockDataSource.dataValues.id,
        AssetsType.DATASOURCE
      );
      expect(insertAsset).toHaveBeenCalledWith(mockAssetBody, mockTransaction);
      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'https://auth.example.com',
          clientId: 'client123',
          clientSecret: 'secret123',
        },
      });
    });

    it('should handle partial municipality matches', async () => {
      const mockBody = {
        ...mockBodyBase,
        municipalities: ['mun1', 'mun2'],
      };
      const mockDataSource = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestSource',
        },
        setMunicipalities: vi.fn().mockResolvedValue(undefined),
        setDataLayers: vi.fn().mockResolvedValue(undefined),
      };
      const mockSourceConfig = {
        source_type_id: SourceType.EXTERNAL,
        url: 'https://example.com',
      };
      const mockSecurityConfig = {
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        client_id: 'client123',
        client_secret: 'secret123',
        auth_server: 'https://auth.example.com',
      };
      const mockMunicipalities = [{ id: 'mun1' }];
      const mockAssetBody = {
        name: 'TestSource',
        type: AssetsType.DATASOURCE,
        owner: 'user-id-123',
        data_id: '123e4567-e89b-12d3-a456-426614174000',
        lineage: [],
        change: {
          user_id: 'user-id-123',
          action: ActionType.CREATE,
          fields: [],
        },
      };

      vi.mocked(DataSource.create).mockResolvedValue(mockDataSource as any);
      vi.mocked(SourceConfiguration.create).mockResolvedValue(
        mockSourceConfig as any
      );
      vi.mocked(SecurityConfiguration.create).mockResolvedValue(
        mockSecurityConfig as any
      );
      vi.mocked(Municipality.findAll).mockResolvedValue(
        mockMunicipalities as any
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id-123' },
      });
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      const result = await createDataSourceService(
        mockBody,
        mockTransaction,
        fakeToken
      );

      expect(Municipality.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['mun1', 'mun2'] } },
      });
      expect(mockDataSource.setMunicipalities).toHaveBeenCalledWith(
        mockMunicipalities
      );
      expect(createAssetHandler).toHaveBeenCalledWith(
        mockBody,
        [],
        'user-id-123',
        mockDataSource.dataValues,
        mockDataSource.dataValues.id,
        AssetsType.DATASOURCE
      );
      expect(insertAsset).toHaveBeenCalledWith(mockAssetBody, mockTransaction);
      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'https://auth.example.com',
          clientId: 'client123',
          clientSecret: 'secret123',
        },
      });
    });

    it('should handle non-existent municipalities', async () => {
      const mockBody = {
        ...mockBodyBase,
        municipalities: ['mun1', 'mun2'],
      };
      const mockDataSource = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestSource',
        },
        setMunicipalities: vi.fn().mockResolvedValue(undefined),
        setDataLayers: vi.fn().mockResolvedValue(undefined),
      };
      const mockSourceConfig = {
        source_type_id: SourceType.EXTERNAL,
        url: 'https://example.com',
      };
      const mockSecurityConfig = {
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        client_id: 'client123',
        client_secret: 'secret123',
        auth_server: 'https://auth.example.com',
      };
      const mockAssetBody = {
        name: 'TestSource',
        type: AssetsType.DATASOURCE,
        owner: 'user-id-123',
        data_id: '123e4567-e89b-12d3-a456-426614174000',
        lineage: [],
        change: {
          user_id: 'user-id-123',
          action: ActionType.CREATE,
          fields: [],
        },
      };

      vi.mocked(DataSource.create).mockResolvedValue(mockDataSource as any);
      vi.mocked(SourceConfiguration.create).mockResolvedValue(
        mockSourceConfig as any
      );
      vi.mocked(SecurityConfiguration.create).mockResolvedValue(
        mockSecurityConfig as any
      );
      vi.mocked(Municipality.findAll).mockResolvedValue([]);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id-123' },
      });
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      const result = await createDataSourceService(
        mockBody,
        mockTransaction,
        fakeToken
      );

      expect(Municipality.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['mun1', 'mun2'] } },
      });
      expect(mockDataSource.setMunicipalities).toHaveBeenCalledWith([]);
      expect(createAssetHandler).toHaveBeenCalledWith(
        mockBody,
        [],
        'user-id-123',
        mockDataSource.dataValues,
        mockDataSource.dataValues.id,
        AssetsType.DATASOURCE
      );
      expect(insertAsset).toHaveBeenCalledWith(mockAssetBody, mockTransaction);
      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'https://auth.example.com',
          clientId: 'client123',
          clientSecret: 'secret123',
        },
      });
    });

    it('should handle partial data layer matches', async () => {
      const mockBody = {
        ...mockBodyBase,
        dataLayers: ['layer1', 'layer2'],
      };
      const mockDataSource = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestSource',
        },
        setMunicipalities: vi.fn().mockResolvedValue(undefined),
        setDataLayers: vi.fn().mockResolvedValue(undefined),
      };
      const mockSourceConfig = {
        source_type_id: SourceType.EXTERNAL,
        url: 'https://example.com',
      };
      const mockSecurityConfig = {
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        client_id: 'client123',
        client_secret: 'secret123',
        auth_server: 'https://auth.example.com',
      };
      const mockDataLayers = [{ id: 'layer1' }];
      const mockAssetBody = {
        name: 'TestSource',
        type: AssetsType.DATASOURCE,
        owner: 'user-id-123',
        data_id: '123e4567-e89b-12d3-a456-426614174000',
        lineage: [],
        change: {
          user_id: 'user-id-123',
          action: ActionType.CREATE,
          fields: [],
        },
      };

      vi.mocked(DataSource.create).mockResolvedValue(mockDataSource as any);
      vi.mocked(SourceConfiguration.create).mockResolvedValue(
        mockSourceConfig as any
      );
      vi.mocked(SecurityConfiguration.create).mockResolvedValue(
        mockSecurityConfig as any
      );
      vi.mocked(DataLayer.findAll).mockResolvedValue(mockDataLayers as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id-123' },
      });
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      const result = await createDataSourceService(
        mockBody,
        mockTransaction,
        fakeToken
      );

      expect(DataLayer.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['layer1', 'layer2'] } },
      });
      expect(mockDataSource.setDataLayers).toHaveBeenCalledWith(mockDataLayers);
      expect(createAssetHandler).toHaveBeenCalledWith(
        mockBody,
        [],
        'user-id-123',
        mockDataSource.dataValues,
        mockDataSource.dataValues.id,
        AssetsType.DATASOURCE
      );
      expect(insertAsset).toHaveBeenCalledWith(mockAssetBody, mockTransaction);
      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'https://auth.example.com',
          clientId: 'client123',
          clientSecret: 'secret123',
        },
      });
    });

    it('should handle non-existent data layers', async () => {
      const mockBody = {
        ...mockBodyBase,
        dataLayers: ['layer1'],
      };
      const mockDataSource = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestSource',
        },
        setMunicipalities: vi.fn().mockResolvedValue(undefined),
        setDataLayers: vi.fn().mockResolvedValue(undefined),
      };
      const mockSourceConfig = {
        source_type_id: SourceType.EXTERNAL,
        url: 'https://example.com',
      };
      const mockSecurityConfig = {
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        client_id: 'client123',
        client_secret: 'secret123',
        auth_server: 'https://auth.example.com',
      };
      const mockAssetBody = {
        name: 'TestSource',
        type: AssetsType.DATASOURCE,
        owner: 'user-id-123',
        data_id: '123e4567-e89b-12d3-a456-426614174000',
        lineage: [],
        change: {
          user_id: 'user-id-123',
          action: ActionType.CREATE,
          fields: [],
        },
      };

      vi.mocked(DataSource.create).mockResolvedValue(mockDataSource as any);
      vi.mocked(SourceConfiguration.create).mockResolvedValue(
        mockSourceConfig as any
      );
      vi.mocked(SecurityConfiguration.create).mockResolvedValue(
        mockSecurityConfig as any
      );
      vi.mocked(DataLayer.findAll).mockResolvedValue([]);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id-123' },
      });
      vi.mocked(createAssetHandler).mockResolvedValue(mockAssetBody);
      vi.mocked(insertAsset).mockResolvedValue(undefined);

      const result = await createDataSourceService(
        mockBody,
        mockTransaction,
        fakeToken
      );

      expect(DataLayer.findAll).toHaveBeenCalledWith({
        where: { id: { [Op.in]: ['layer1'] } },
      });
      expect(mockDataSource.setDataLayers).toHaveBeenCalledWith([]);
      expect(createAssetHandler).toHaveBeenCalledWith(
        mockBody,
        [],
        'user-id-123',
        mockDataSource.dataValues,
        mockDataSource.dataValues.id,
        AssetsType.DATASOURCE
      );
      expect(insertAsset).toHaveBeenCalledWith(mockAssetBody, mockTransaction);
      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'https://auth.example.com',
          clientId: 'client123',
          clientSecret: 'secret123',
        },
      });
    });

    it('should throw error for invalid source type', async () => {
      const mockBody = {
        ...mockBodyBase,
        sourceConfiguration: { type: 'INVALID', url: 'https://example.com' },
      };

      await expect(
        createDataSourceService(mockBody, mockTransaction, fakeToken)
      ).rejects.toThrow('Invalid source type');
      expect(DataSource.create).not.toHaveBeenCalled();
      expect(createAssetHandler).not.toHaveBeenCalled();
    });

    it('should throw error for invalid security type', async () => {
      const mockBody = {
        ...mockBodyBase,
        securityConfiguration: {
          type: 'INVALID',
          clientId: 'client123',
          clientSecret: 'secret123',
          authServer: 'https://auth.example.com',
        },
      };

      await expect(
        createDataSourceService(mockBody, mockTransaction, fakeToken)
      ).rejects.toThrow('Invalid security type');
      expect(DataSource.create).not.toHaveBeenCalled();
      expect(createAssetHandler).not.toHaveBeenCalled();
    });

    it('should throw error if data source creation fails', async () => {
      const mockBody = { ...mockBodyBase };
      vi.mocked(DataSource.create).mockResolvedValue(null);

      await expect(
        createDataSourceService(mockBody, mockTransaction, fakeToken)
      ).rejects.toThrow('Failed to create data source');
      expect(createAssetHandler).not.toHaveBeenCalled();
    });
  });

  describe('listDataSourcesService', () => {
    it('should list all data sources with associations', async () => {
      const mockDataSources = [
        {
          dataValues: {
            id: '123e4567-e89b-12d3-a456-426614174000',
            name: 'TestSource',
            Municipalities: [{ id: 'mun1' }],
            DataLayers: [{ id: 'layer1' }],
          },
        },
      ];
      const mockSourceConfig = {
        source_type_id: SourceType.EXTERNAL,
        url: 'https://example.com',
      };
      const mockSecurityConfig = {
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        auth_server: 'https://auth.example.com',
        client_id: 'client123',
        client_secret: 'secret123',
        headers: [{ key: 'Test', value: 'Test Value' }],
      };
      vi.mocked(DataSource.findAll).mockResolvedValue(mockDataSources as any);
      vi.mocked(SourceConfiguration.findOne).mockResolvedValue(
        mockSourceConfig as any
      );
      vi.mocked(SecurityConfiguration.findOne).mockResolvedValue(
        mockSecurityConfig as any
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        roles: [Roles.ADMIN],
      });

      const params = [];

      const result = await listDataSourcesService(params, fakeToken);

      expect(DataSource.findAll).toHaveBeenCalledWith({
        where: {},
        include: [
          {
            model: Municipality,
            as: 'Municipalities',
            through: { attributes: [] },
          },
          { model: DataLayer, as: 'DataLayers' },
        ],
      });
      expect(SourceConfiguration.findOne).toHaveBeenCalledWith({
        where: { datasource_id: '123e4567-e89b-12d3-a456-426614174000' },
      });
      expect(SecurityConfiguration.findOne).toHaveBeenCalledWith({
        where: { datasource_id: '123e4567-e89b-12d3-a456-426614174000' },
      });
      expect(result).toEqual([
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestSource',
          sourceConfiguration: {
            type: SourceType.EXTERNAL,
            url: 'https://example.com',
            headers: [],
          },
          securityConfiguration: {
            type: SecurityType.EXTERNAL_OAUTH2,
            authServer: 'https://auth.example.com',
            clientId: 'client123',
            clientSecret: 'secret123',
            headers: [{ key: 'Test', value: 'Test Value' }],
          },
          municipalities: [{ id: 'mun1' }],
          dataLayers: [{ id: 'layer1' }],
        },
      ]);
    });

    it('should handle missing source and security configurations', async () => {
      const mockDataSources = [
        {
          dataValues: {
            id: '123e4567-e89b-12d3-a456-426614174000',
            name: 'TestSource',
            Municipalities: [],
            DataLayers: [],
          },
        },
      ];
      vi.mocked(DataSource.findAll).mockResolvedValue(mockDataSources as any);
      vi.mocked(SourceConfiguration.findOne).mockResolvedValue(null);
      vi.mocked(SecurityConfiguration.findOne).mockResolvedValue(null);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        roles: [Roles.ADMIN],
      });

      const params = [];

      const result = await listDataSourcesService(params, fakeToken);

      expect(result).toEqual([
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestSource',
          sourceConfiguration: { type: undefined, url: '', headers: [] },
          securityConfiguration: {
            type: undefined,
            authServer: '',
            clientId: '',
            clientSecret: '',
            headers: [],
          },
          municipalities: [],
          dataLayers: [],
        },
      ]);
    });

    it('should return technician response if user has TECHNICIAN role', async () => {
      const mockDataSources = [
        {
          dataValues: {
            id: '123e4567-e89b-12d3-a456-426614174000',
            name: 'TestSource',
          },
        },
      ];
      vi.mocked(DataSource.findAll).mockResolvedValue(mockDataSources as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        roles: [Roles.TECHNICIAN],
      });

      const params = [];

      const result = await listDataSourcesService(params, fakeToken);

      expect(result).toEqual([
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestSource',
        },
      ]);
    });

    it('should handle empty data sources', async () => {
      vi.mocked(DataSource.findAll).mockResolvedValue([] as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        roles: [Roles.ADMIN],
      });

      const params = [];

      const result = await listDataSourcesService(params, fakeToken);

      expect(DataSource.findAll).toHaveBeenCalled();
      expect(result).toEqual([]);
      expect(SourceConfiguration.findOne).not.toHaveBeenCalled();
      expect(SecurityConfiguration.findOne).not.toHaveBeenCalled();
    });
  });

  describe('getDataSourceByIdService', () => {
    it('should get a data source by ID', async () => {
      const mockDataSource = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestSource',
          Municipalities: [{ id: 'mun1' }],
          DataLayers: [{ id: 'layer1' }],
        },
      };
      const mockSourceConfig = {
        source_type_id: SourceType.EXTERNAL,
        url: 'https://example.com',
      };
      const mockSecurityConfig = {
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        auth_server: 'https://auth.example.com',
        client_id: 'client123',
        client_secret: 'secret123',
        headers: [{ key: 'Test', value: 'Test Value' }],
      };
      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSource as any);
      vi.mocked(SourceConfiguration.findOne).mockResolvedValue(
        mockSourceConfig as any
      );
      vi.mocked(SecurityConfiguration.findOne).mockResolvedValue(
        mockSecurityConfig as any
      );
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        roles: [Roles.ADMIN],
      });

      const result = await getDataSourceByIdService(
        '123e4567-e89b-12d3-a456-426614174000',
        fakeToken
      );

      expect(DataSource.findByPk).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        {
          include: [
            {
              model: Municipality,
              as: 'Municipalities',
              through: { attributes: [] },
            },
            { model: DataLayer, as: 'DataLayers' },
          ],
        }
      );
      expect(SourceConfiguration.findOne).toHaveBeenCalledWith({
        where: { datasource_id: '123e4567-e89b-12d3-a456-426614174000' },
      });
      expect(SecurityConfiguration.findOne).toHaveBeenCalledWith({
        where: { datasource_id: '123e4567-e89b-12d3-a456-426614174000' },
      });
      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
          headers: [],
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'https://auth.example.com',
          clientId: 'client123',
          clientSecret: 'secret123',
          headers: [{ key: 'Test', value: 'Test Value' }],
        },
        municipalities: [{ id: 'mun1' }],
        dataLayers: [{ id: 'layer1' }],
      });
    });

    it('should throw error if dataSourceId is missing', async () => {
      await expect(getDataSourceByIdService('', fakeToken)).rejects.toThrow(
        'dataSourceId is required'
      );
      expect(DataSource.findByPk).not.toHaveBeenCalled();
    });

    it('should return null if data source is not found', async () => {
      vi.mocked(DataSource.findByPk).mockResolvedValue(null);

      const result = await getDataSourceByIdService(
        '123e4567-e89b-12d3-a456-426614174000',
        fakeToken
      );

      expect(DataSource.findByPk).toHaveBeenCalled();
      expect(result).toBeNull();
    });

    it('should return technician response if user has TECHNICIAN role', async () => {
      const mockDataSource = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestSource',
        },
      };
      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSource as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        roles: [Roles.TECHNICIAN],
      });

      const result = await getDataSourceByIdService(
        '123e4567-e89b-12d3-a456-426614174000',
        fakeToken
      );

      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestSource',
      });
    });
  });

  describe('deleteDataSourceService', () => {
    it('should delete a data source', async () => {
      const mockDataSource = {
        dataValues: { id: '123e4567-e89b-12d3-a456-426614174000' },
        Municipalities: [],
        DataLayers: [],
        destroy: vi.fn().mockResolvedValue(undefined),
      };
      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: 'user-id-123',
          action: ActionType.DELETE,
          fields: [],
        },
        assetLineage: [],
      };
      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSource as any);
      vi.mocked(SourceConfiguration.destroy).mockResolvedValue(1);
      vi.mocked(SecurityConfiguration.destroy).mockResolvedValue(1);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id-123' },
      });
      vi.mocked(deleteAssetHandler).mockResolvedValue(mockAssetsData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);

      const result = await deleteDataSourceService(
        '123e4567-e89b-12d3-a456-426614174000',
        mockTransaction,
        fakeToken
      );

      expect(DataSource.findByPk).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        {
          include: [
            { model: Municipality, as: 'Municipalities' },
            { model: DataLayer, as: 'DataLayers' },
          ],
          transaction: mockTransaction,
        }
      );
      expect(SourceConfiguration.destroy).toHaveBeenCalledWith({
        where: { datasource_id: '123e4567-e89b-12d3-a456-426614174000' },
        transaction: mockTransaction,
      });
      expect(SecurityConfiguration.destroy).toHaveBeenCalledWith({
        where: { datasource_id: '123e4567-e89b-12d3-a456-426614174000' },
        transaction: mockTransaction,
      });
      expect(mockDataSource.destroy).toHaveBeenCalledWith({
        transaction: mockTransaction,
      });
      expect(deleteAssetHandler).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        'user-id-123'
      );
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        mockAssetsData.assetId,
        mockAssetsData.assetChange,
        mockAssetsData.assetLineage,
        mockTransaction
      );
      expect(result).toEqual({ deleted: true });
    });

    it('should throw error if dataSourceId is missing', async () => {
      await expect(
        deleteDataSourceService('', mockTransaction, fakeToken)
      ).rejects.toThrow('dataSourceId is required');
      expect(DataSource.findByPk).not.toHaveBeenCalled();
      expect(deleteAssetHandler).not.toHaveBeenCalled();
      expect(updateAssetWithLineage).not.toHaveBeenCalled();
    });

    it('should return notFound if data source does not exist', async () => {
      vi.mocked(DataSource.findByPk).mockResolvedValue(null as any);

      const result = await deleteDataSourceService(
        '123e4567-e89b-12d3-a456-426614174000',
        mockTransaction,
        fakeToken
      );

      expect(DataSource.findByPk).toHaveBeenCalled();
      expect(deleteAssetHandler).not.toHaveBeenCalled();
      expect(updateAssetWithLineage).not.toHaveBeenCalled();
      expect(result).toEqual({ notFound: true });
    });

    it('should return hasAssociations if data source has related records', async () => {
      const mockDataSource = {
        dataValues: { id: '123e4567-e89b-12d3-a456-426614174000' },
        Municipalities: [{ id: 'mun1' }],
        DataLayers: [],
      };
      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSource as any);

      const result = await deleteDataSourceService(
        '123e4567-e89b-12d3-a456-426614174000',
        mockTransaction,
        fakeToken
      );

      expect(DataSource.findByPk).toHaveBeenCalled();
      expect(SourceConfiguration.destroy).not.toHaveBeenCalled();
      expect(SecurityConfiguration.destroy).not.toHaveBeenCalled();
      expect(deleteAssetHandler).not.toHaveBeenCalled();
      expect(updateAssetWithLineage).not.toHaveBeenCalled();
      expect(result).toEqual({ hasAssociations: true });
    });
  });

  describe('getDataSourceByNameService', () => {
    it('should get a data source by name', async () => {
      const mockDataSource = {
        dataValues: {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestSource',
        },
      };
      vi.mocked(DataSource.findOne).mockResolvedValue(mockDataSource as any);

      const result = await getDataSourceByNameService('TestSource');

      expect(DataSource.findOne).toHaveBeenCalledWith({
        where: where(fn('unaccent', col('name')), {
          [Op.iLike]: fn('unaccent', 'TestSource'),
        }),
      });
      expect(result).toEqual(mockDataSource);
    });

    it('should throw error if name is missing', async () => {
      await expect(getDataSourceByNameService('')).rejects.toThrow(
        'Name is required'
      );
      expect(DataSource.findOne).not.toHaveBeenCalled();
    });

    it('should return null if data source is not found', async () => {
      vi.mocked(DataSource.findOne).mockResolvedValue(null as any);

      const result = await getDataSourceByNameService('TestSource');

      expect(DataSource.findOne).toHaveBeenCalled();
      expect(result).toBeNull();
    });
  });

  describe('updateDataSourceService', () => {
    it('should throw if dataSourceId is missing', async () => {
      await expect(
        updateDataSourceService(
          undefined as any,
          {} as any,
          mockTransaction,
          fakeToken
        )
      ).rejects.toThrow('dataSourceId is required');
      expect(updateAssetHandler).not.toHaveBeenCalled();
      expect(updateAssetWithLineage).not.toHaveBeenCalled();
    });

    it('should return null if data source does not exist', async () => {
      vi.mocked(DataSource.findByPk).mockResolvedValue(null as any);

      const result = await updateDataSourceService(
        'non-existent-id',
        {} as any,
        mockTransaction,
        fakeToken
      );

      expect(DataSource.findByPk).toHaveBeenCalledWith('non-existent-id');
      expect(updateAssetHandler).not.toHaveBeenCalled();
      expect(updateAssetWithLineage).not.toHaveBeenCalled();
      expect(result).toBeNull();
    });

    it('should update name if provided in body', async () => {
      const dataSourceId = 'test-id';
      const body = { name: 'Updated Name' };
      const mockDataSource = {
        dataValues: { id: dataSourceId, name: body.name },
      };
      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: 'user-id-123',
          action: ActionType.UPDATE,
          fields: [],
        },
        assetLineage: [],
      };
      const updatedDataSource = {
        id: dataSourceId,
        name: 'Updated Name',
        sourceConfiguration: { type: undefined, url: '', headers: [] },
        securityConfiguration: {
          type: undefined,
          authServer: '',
          clientId: '',
          clientSecret: '',
          headers: [],
        },
        municipalities: [],
        dataLayers: [],
      };

      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSource as any);
      vi.mocked(DataSource.update).mockResolvedValue([1]);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id-123' },
        roles: [Roles.ADMIN],
      });
      vi.mocked(updateAssetHandler).mockResolvedValue(mockAssetsData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);
      vi.spyOn(
        { getDataSourceByIdService },
        'getDataSourceByIdService'
      ).mockResolvedValue(updatedDataSource);

      const result = await updateDataSourceService(
        dataSourceId,
        body as any,
        mockTransaction,
        fakeToken
      );

      expect(DataSource.update).toHaveBeenCalledWith(
        { name: 'Updated Name' },
        { where: { id: dataSourceId }, transaction: mockTransaction }
      );
      expect(updateAssetHandler).toHaveBeenCalledWith(
        body,
        dataSourceId,
        'user-id-123',
        DataSource,
        []
      );
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        mockAssetsData.assetId,
        mockAssetsData.assetChange,
        mockAssetsData.assetLineage,
        mockTransaction
      );
      expect(result).toEqual(updatedDataSource);
    });

    it('should return the updated data source from getDataSourceByIdService', async () => {
      const dataSourceId = 'test-id';
      const body = { name: 'Updated Name' };
      const mockDataSource = {
        dataValues: { id: dataSourceId, name: body.name },
      };
      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: 'user-id-123',
          action: ActionType.UPDATE,
          fields: [],
        },
        assetLineage: [],
      };
      const updatedDataSource = {
        id: dataSourceId,
        name: 'Updated Name',
        sourceConfiguration: { type: undefined, url: '', headers: [] },
        securityConfiguration: {
          type: undefined,
          authServer: '',
          clientId: '',
          clientSecret: '',
          headers: [],
        },
        municipalities: [],
        dataLayers: [],
      };

      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSource as any);
      vi.mocked(DataSource.update).mockResolvedValue([1]);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id-123' },
        roles: [Roles.ADMIN],
      });
      vi.mocked(updateAssetHandler).mockResolvedValue(mockAssetsData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);
      vi.spyOn(
        { getDataSourceByIdService },
        'getDataSourceByIdService'
      ).mockResolvedValue(updatedDataSource);

      const result = await updateDataSourceService(
        dataSourceId,
        body as any,
        mockTransaction,
        fakeToken
      );

      expect(updateAssetHandler).toHaveBeenCalledWith(
        body,
        dataSourceId,
        'user-id-123',
        DataSource,
        []
      );
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        mockAssetsData.assetId,
        mockAssetsData.assetChange,
        mockAssetsData.assetLineage,
        mockTransaction
      );
      expect(result).toEqual(updatedDataSource);
    });

    it('should update sourceConfiguration if provided in body', async () => {
      const dataSourceId = 'test-id';
      const body = {
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://updated.com',
          headers: [{ key: 'X-Custom', value: 'Value' }],
        },
      };
      const mockDataSource = {
        dataValues: { id: dataSourceId, name: 'Original Name' },
      };
      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: 'user-id-123',
          action: ActionType.UPDATE,
          fields: [],
        },
        assetLineage: [],
      };
      const updatedDataSource = {
        id: dataSourceId,
        name: 'Original Name',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://updated.com',
          headers: [{ key: 'X-Custom', value: 'Value' }],
        },
        securityConfiguration: {
          type: undefined,
          authServer: '',
          clientId: '',
          clientSecret: '',
          headers: [],
        },
        municipalities: [],
        dataLayers: [],
      };

      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSource as any);
      vi.mocked(SourceConfiguration.update).mockResolvedValue([1]);
      vi.mocked(SourceConfiguration.findOne).mockResolvedValue({
        source_type_id: body.sourceConfiguration.type,
        url: body.sourceConfiguration.url,
        headers: body.sourceConfiguration.headers,
      } as any);
      vi.mocked(SecurityConfiguration.findOne).mockResolvedValue(null);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id-123' },
        roles: [Roles.ADMIN],
      });
      vi.mocked(updateAssetHandler).mockResolvedValue(mockAssetsData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);
      vi.spyOn(
        { getDataSourceByIdService },
        'getDataSourceByIdService'
      ).mockResolvedValue(updatedDataSource);

      const result = await updateDataSourceService(
        dataSourceId,
        body as any,
        mockTransaction,
        fakeToken
      );

      expect(SourceConfiguration.update).toHaveBeenCalledWith(
        {
          source_type_id: body.sourceConfiguration.type,
          url: body.sourceConfiguration.url,
          headers: body.sourceConfiguration.headers,
        },
        { where: { datasource_id: dataSourceId }, transaction: mockTransaction }
      );
      expect(updateAssetHandler).toHaveBeenCalledWith(
        body,
        dataSourceId,
        'user-id-123',
        DataSource,
        []
      );
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        mockAssetsData.assetId,
        mockAssetsData.assetChange,
        mockAssetsData.assetLineage,
        mockTransaction
      );
      expect(result).toEqual(updatedDataSource);
    });

    it('should update securityConfiguration if provided in body', async () => {
      const dataSourceId = 'test-id';
      const body = {
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'https://updated-auth.com',
          clientId: 'updated-client',
          clientSecret: 'updated-secret',
          headers: [{ key: 'X-Updated', value: 'UpdatedValue' }],
        },
      };
      const mockDataSource = {
        dataValues: { id: dataSourceId, name: 'Original Name' },
      };
      const mockAssetsData = {
        assetId: 'asset-123',
        assetChange: {
          user_id: 'user-id-123',
          action: ActionType.UPDATE,
          fields: [],
        },
        assetLineage: [],
      };
      const updatedDataSource = {
        id: dataSourceId,
        name: 'Original Name',
        sourceConfiguration: { type: undefined, url: '', headers: [] },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'https://updated-auth.com',
          clientId: 'updated-client',
          clientSecret: 'updated-secret',
          headers: [{ key: 'X-Updated', value: 'UpdatedValue' }],
        },
        municipalities: [],
        dataLayers: [],
      };

      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSource as any);
      vi.mocked(SecurityConfiguration.update).mockResolvedValue([1]);
      vi.mocked(SourceConfiguration.findOne).mockResolvedValue(null);
      vi.mocked(SecurityConfiguration.findOne).mockResolvedValue({
        security_type_id: body.securityConfiguration.type,
        auth_server: body.securityConfiguration.authServer,
        client_id: body.securityConfiguration.clientId,
        client_secret: body.securityConfiguration.clientSecret,
        headers: body.securityConfiguration.headers,
      } as any);
      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: 'user-id-123' },
        roles: [Roles.ADMIN],
      });
      vi.mocked(updateAssetHandler).mockResolvedValue(mockAssetsData);
      vi.mocked(updateAssetWithLineage).mockResolvedValue(undefined);
      vi.spyOn(
        { getDataSourceByIdService },
        'getDataSourceByIdService'
      ).mockResolvedValue(updatedDataSource);

      const result = await updateDataSourceService(
        dataSourceId,
        body as any,
        mockTransaction,
        fakeToken
      );

      expect(SecurityConfiguration.update).toHaveBeenCalledWith(
        {
          security_type_id: body.securityConfiguration.type,
          auth_server: body.securityConfiguration.authServer,
          client_id: body.securityConfiguration.clientId,
          client_secret: body.securityConfiguration.clientSecret,
          headers: body.securityConfiguration.headers,
        },
        { where: { datasource_id: dataSourceId }, transaction: mockTransaction }
      );
      expect(updateAssetHandler).toHaveBeenCalledWith(
        body,
        dataSourceId,
        'user-id-123',
        DataSource,
        []
      );
      expect(updateAssetWithLineage).toHaveBeenCalledWith(
        mockAssetsData.assetId,
        mockAssetsData.assetChange,
        mockAssetsData.assetLineage,
        mockTransaction
      );
      expect(result).toEqual(updatedDataSource);
    });
  });
});
