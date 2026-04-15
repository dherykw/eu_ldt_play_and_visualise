// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Victor J. Ruiperez
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    checkDataSourceDependencies,
    createDataSource,
    deleteDataSource,
    getDataSourceById,
    getDataSourceByName,
    listDataSources,
    updateDataSource,
} from '../../../src/controllers/datasource.controller';
import { DataSource } from '../../../src/models/dataSource.model';
import { authProvider } from '../../../src/providers/provider-resolver';
import {
    checkDataSourceDependenciesService,
    createDataSourceService,
    deleteDataSourceService,
    getDataSourceByIdService,
    getDataSourceByNameService,
    listDataSourcesService,
    updateDataSourceService,
} from '../../../src/services/data-source.service';
import {
    DataSourceBody,
    DataSourceParams,
    SecurityType,
    SourceType,
} from '../../../src/types/dataSource.types';
import { DeleteActions } from '../../../src/types/deleteDependencies.types';
import { FAKE_TOKEN } from '../../constants';

const FAKE_CLIENT_SECRET = `secret-${Date.now()}`;
const FAKE_SECOND_CLIENT_SECRET = `newSecret-${Date.now()}`;
const ERROR_MSG = {
  CREATE: 'Error creating data source',
  LIST: 'Error listing data sources',
  FETCH: 'Error fetching data source',
  FETCH_BY_NAME: 'Error fetching data source by name',
  DELETE: 'Error deleting data source',
  UPDATE: 'Error updating data source',
  CHECK_DEPENDENCIES: 'Error checking data source dependencies',
} as const;
const ERROR_DETAIL = {
  DATASOURCE_ID_REQUIRED: 'dataSourceId is required',
  DATASOURCE_NOT_FOUND: 'Data source not found for the provided dataSourceId',
  USER_ID_REQUIRED: 'UserId is required',
  INVALID_FILTERS: 'Invalid filters format',
} as const;

vi.mock('../../../src/services/data-source.service', () => ({
  checkDataSourceDependenciesService: vi.fn(),
  createDataSourceService: vi.fn(),
  listDataSourcesService: vi.fn(),
  getDataSourceByIdService: vi.fn(),
  getDataSourceByNameService: vi.fn(),
  deleteDataSourceService: vi.fn(),
  updateDataSourceService: vi.fn(),
}));

vi.mock('../../../src/providers/provider-resolver.js', () => ({
  authProvider: {
    getUserInfo: vi.fn(),
  },
}));

vi.mock('../../../src/models/dataSource.model', () => ({
  DataSource: {
    sequelize: {
      transaction: vi.fn(),
    },
    getAttributes: vi.fn(() => ({
      id: { type: { constructor: { name: 'UUID' } } },
      name: { type: { constructor: { name: 'STRING' } } },
      description: { type: { constructor: { name: 'TEXT' } } },
      createdAt: { type: { constructor: { name: 'DATE' } } },
      updatedAt: { type: { constructor: { name: 'DATE' } } },
    })),
  },
}));

vi.mock('../../../src/utils/errorUtils.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/utils/errorUtils.js')>();
  return {
    ...actual,
    serializeErrorForLogging: vi.fn(() => ({
      error: 'Internal server error',
    })),
  };
});

describe('datasource.controller', () => {
  let mockReply: FastifyReply;
  let mockTransaction: any;

  const fakeToken = FAKE_TOKEN;
  const mockUserInfo = {
    sub: 'test-user-123',
    name: 'Test User',
  };

  const createMockRequest = () => ({
    raw: { context: {} },
    cookies: { access_token: fakeToken },
  });

  beforeEach(() => {
    vi.clearAllMocks();

    mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
      code: vi.fn().mockReturnThis(),
    } as unknown as FastifyReply;

    mockTransaction = {
      commit: vi.fn().mockResolvedValue(undefined),
      rollback: vi.fn().mockResolvedValue(undefined),
    };
    vi.mocked(DataSource.sequelize!.transaction).mockResolvedValue(
      mockTransaction
    );

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  describe('createDataSource', () => {
    it('should create a data source and return 201', async () => {
      const mockBody: DataSourceBody = {
        name: 'TestSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          clientId: 'client123',
          clientSecret: FAKE_CLIENT_SECRET,
          authServer: 'https://auth.example.com',
        },
        dataLayers: ['layer1'],
      };
      const mockResponse = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestSource',
        sourceConfiguration: mockBody.sourceConfiguration,
        securityConfiguration: mockBody.securityConfiguration,
        dataLayers: mockBody.dataLayers,
      };
      const mockRequest: FastifyRequest<{ Body: DataSourceBody }> = {
        ...createMockRequest(),
        body: mockBody,
      } as any;

      vi.mocked(createDataSourceService).mockResolvedValue(mockResponse as any);

      await createDataSource(mockRequest, mockReply);

      expect(createDataSourceService).toHaveBeenCalledWith(mockBody, fakeToken);
      expect(mockReply.status).toHaveBeenCalledWith(201);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it('should return 400 for invalid source type', async () => {
      const mockBody: DataSourceBody = {
        name: 'TestSource',
        sourceConfiguration: {
          type: 'INVALID' as any,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          clientId: 'client123',
          clientSecret: FAKE_CLIENT_SECRET,
          authServer: 'https://auth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{ Body: DataSourceBody }> = {
        ...createMockRequest(),
        body: mockBody,
      } as any;

      vi.mocked(createDataSourceService).mockRejectedValue(
        new Error('Invalid source type')
      );

      await createDataSource(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating data source',
        details: 'The provided source type is invalid',
      });
    });

    it('should return 400 for invalid security type', async () => {
      const mockBody: DataSourceBody = {
        name: 'TestSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: 'INVALID' as any,
          clientId: 'client123',
          clientSecret: FAKE_CLIENT_SECRET,
          authServer: 'https://auth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{ Body: DataSourceBody }> = {
        ...createMockRequest(),
        body: mockBody,
      } as any;

      vi.mocked(createDataSourceService).mockRejectedValue(
        new Error('Invalid security type')
      );

      await createDataSource(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating data source',
        details: 'The provided security type is invalid',
      });
    });

    it('should return 400 for unexpected errors during creation', async () => {
      const mockBody: DataSourceBody = {
        name: 'TestSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          clientId: 'client123',
          clientSecret: FAKE_CLIENT_SECRET,
          authServer: 'https://auth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{ Body: DataSourceBody }> = {
        ...createMockRequest(),
        body: mockBody,
      } as any;

      vi.mocked(createDataSourceService).mockRejectedValue(
        new Error('Database error')
      );

      await createDataSource(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating data source',
      });
    });

    it('should return 409 for data source name already exists', async () => {
      const mockBody: DataSourceBody = {
        name: 'TestSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          clientId: 'client123',
          clientSecret: FAKE_CLIENT_SECRET,
          authServer: 'https://auth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{ Body: DataSourceBody }> = {
        ...createMockRequest(),
        body: mockBody,
      } as any;

      vi.mocked(createDataSourceService).mockRejectedValue(
        new Error('Data source name already exists')
      );

      await createDataSource(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(409);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating data source',
        details: 'A data source with this name already exists',
      });
    });

    it('should handle missing optional fields and return 201', async () => {
      const mockBody: DataSourceBody = {
        name: 'TestSource',
        sourceConfiguration: {
          type: SourceType.EU_LDT_DATA_PLATFORM,
          url: 'https://eu-ldt.com',
        },
        securityConfiguration: {
          type: SecurityType.EU_LDT_IDENTITY_MANAGEMENT,
          clientId: 'client123',
          clientSecret: FAKE_CLIENT_SECRET,
          authServer: 'https://auth.eu-ldt.com',
        },
      };
      const mockResponse = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestSource',
        sourceConfiguration: mockBody.sourceConfiguration,
        securityConfiguration: mockBody.securityConfiguration,
      };
      const mockRequest: FastifyRequest<{ Body: DataSourceBody }> = {
        ...createMockRequest(),
        body: mockBody,
      } as any;

      vi.mocked(createDataSourceService).mockResolvedValue(mockResponse as any);

      await createDataSource(mockRequest, mockReply);

      expect(createDataSourceService).toHaveBeenCalledWith(mockBody, fakeToken);
      expect(mockReply.status).toHaveBeenCalledWith(201);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });
  });

  describe('listDataSources', () => {
    it('should list data sources and return 200', async () => {
      const mockResponse = [
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestSource',
          sourceConfiguration: {
            type: SourceType.EXTERNAL,
            url: 'https://example.com',
          },
          securityConfiguration: {
            type: SecurityType.EXTERNAL_OAUTH2,
            clientId: 'client123',
            clientSecret: FAKE_CLIENT_SECRET,
            authServer: 'https://auth.example.com',
          },
          dataLayers: ['layer1'],
        },
      ];
      const mockRequest = {
        ...createMockRequest(),
        query: {},
      } as any;

      vi.mocked(listDataSourcesService).mockResolvedValue(mockResponse);

      await listDataSources(mockRequest, mockReply);

      expect(listDataSourcesService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it('should return 500 for unexpected errors during listing', async () => {
      const mockRequest = {
        ...createMockRequest(),
        query: {},
      } as any;

      vi.mocked(listDataSourcesService).mockRejectedValue(
        new Error('Database error')
      );

      await listDataSources(mockRequest, mockReply);

      expect(listDataSourcesService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: ERROR_MSG.LIST,
      });
    });

    it('should return 400 if filters query is not valid JSON', async () => {
      const mockRequest = {
        ...createMockRequest(),
        query: {
          filters: 'not-a-valid-json',
        },
      } as any;

      await listDataSources(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: ERROR_MSG.LIST,
        details: ERROR_DETAIL.INVALID_FILTERS,
      });
    });

    it('should return 401 if userInfo.sub is missing', async () => {
      const mockRequest = {
        ...createMockRequest(),
        query: {},
      } as any;

      vi.mocked(authProvider.getUserInfo).mockResolvedValue({
        userInfo: { sub: undefined },
      } as any);

      await listDataSources(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(401);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: ERROR_MSG.LIST,
        details: ERROR_DETAIL.USER_ID_REQUIRED,
      });
    });

    it('should pass page and pageSize to service when provided', async () => {
      const mockRequest = {
        ...createMockRequest(),
        query: { page: '2', pageSize: '20' },
      } as any;
      const mockPaginatedResponse = {
        dataSources: [],
        total: 40,
        page: 2,
        pageSize: 20,
      };

      vi.mocked(listDataSourcesService).mockResolvedValue(
        mockPaginatedResponse as any
      );

      await listDataSources(mockRequest, mockReply);

      expect(listDataSourcesService).toHaveBeenCalledWith(
        [],
        fakeToken,
        2,
        20,
        false
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        data: [],
        pagination: {
          total: 40,
          page: 2,
          pageSize: 20,
          totalPages: 2,
        },
      });
    });

    it('should pass undefined page and pageSize when not provided', async () => {
      const mockRequest = {
        ...createMockRequest(),
        query: {},
      } as any;
      const mockArrayResponse = [{ id: 'ds-1', name: 'Source 1' }];

      vi.mocked(listDataSourcesService).mockResolvedValue(
        mockArrayResponse as any
      );

      await listDataSources(mockRequest, mockReply);

      expect(listDataSourcesService).toHaveBeenCalledWith(
        [],
        fakeToken,
        undefined,
        undefined,
        false
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockArrayResponse);
    });

    it('should clamp page to minimum 1 for invalid values', async () => {
      const mockRequest = {
        ...createMockRequest(),
        query: { page: '0', pageSize: '10' },
      } as any;

      vi.mocked(listDataSourcesService).mockResolvedValue([] as any);

      await listDataSources(mockRequest, mockReply);

      expect(listDataSourcesService).toHaveBeenCalledWith(
        [],
        fakeToken,
        1,
        10,
        false
      );
    });

    it('should clamp pageSize to maximum 50', async () => {
      const mockRequest = {
        ...createMockRequest(),
        query: { page: '1', pageSize: '100' },
      } as any;

      vi.mocked(listDataSourcesService).mockResolvedValue([] as any);

      await listDataSources(mockRequest, mockReply);

      expect(listDataSourcesService).toHaveBeenCalledWith(
        [],
        fakeToken,
        1,
        50,
        false
      );
    });

    it('should apply default fallback of 10 when pageSize is 0 (falsy)', async () => {
      const mockRequest = {
        ...createMockRequest(),
        query: { page: '1', pageSize: '0' },
      } as any;

      vi.mocked(listDataSourcesService).mockResolvedValue([] as any);

      await listDataSources(mockRequest, mockReply);

      // parseInt('0', 10) || 10 → 10 because 0 is falsy, so the fallback applies
      expect(listDataSourcesService).toHaveBeenCalledWith(
        [],
        fakeToken,
        1,
        10,
        false
      );
    });

    it('should return array response when service returns plain array', async () => {
      const mockArrayResponse = [
        { id: 'ds-1', name: 'Source 1' },
        { id: 'ds-2', name: 'Source 2' },
      ];
      const mockRequest = {
        ...createMockRequest(),
        query: {},
      } as any;

      vi.mocked(listDataSourcesService).mockResolvedValue(
        mockArrayResponse as any
      );

      await listDataSources(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockArrayResponse);
    });

    it('should list data sources with select=true and return 200', async () => {
      const mockResponse = [
        {
          id: '123e4567-e89b-12d3-a456-426614174000',
          name: 'TestSource',
        },
      ];
      const mockRequest = {
        ...createMockRequest(),
        query: { select: 'true' },
      } as any;

      vi.mocked(listDataSourcesService).mockResolvedValue(mockResponse);

      await listDataSources(mockRequest, mockReply);

      expect(listDataSourcesService).toHaveBeenCalledWith(
        [],
        fakeToken,
        undefined,
        undefined,
        true
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });
  });

  describe('getDataSourceById', () => {
    it('should get a data source by ID and return 200', async () => {
      const mockResponse = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          clientId: 'client123',
          clientSecret: FAKE_CLIENT_SECRET,
          authServer: 'https://auth.example.com',
        },
      };
      const mockRequest = {
        ...createMockRequest(),
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
      } as any;

      vi.mocked(getDataSourceByIdService).mockResolvedValue(mockResponse);

      await getDataSourceById(mockRequest, mockReply);

      expect(getDataSourceByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        fakeToken
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it('should return 400 if dataSourceId is missing', async () => {
      const mockRequest: FastifyRequest<{ Params: DataSourceParams }> = {
        raw: { context: {} },
        params: {} as DataSourceParams,
      } as any;

      await getDataSourceById(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching data source',
        details: 'dataSourceId is required',
      });
      expect(getDataSourceByIdService).not.toHaveBeenCalled();
    });

    it('should return 400 if dataSourceId is empty', async () => {
      const mockRequest: FastifyRequest<{ Params: DataSourceParams }> = {
        raw: { context: {} },
        params: { dataSourceId: '' },
      } as any;

      await getDataSourceById(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching data source',
        details: 'dataSourceId is required',
      });
      expect(getDataSourceByIdService).not.toHaveBeenCalled();
    });

    it('should return 400 if data source is not found', async () => {
      const mockRequest = {
        ...createMockRequest(),
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
      } as any;

      vi.mocked(getDataSourceByIdService).mockResolvedValue(null as any);

      await getDataSourceById(mockRequest, mockReply);

      expect(getDataSourceByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        fakeToken
      );
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: ERROR_MSG.FETCH,
        details: ERROR_DETAIL.DATASOURCE_NOT_FOUND,
      });
    });

    it('should return 500 for unexpected errors during fetching by ID', async () => {
      const mockRequest = {
        ...createMockRequest(),
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
      } as any;

      vi.mocked(getDataSourceByIdService).mockRejectedValue(
        new Error('Database error')
      );

      await getDataSourceById(mockRequest, mockReply);

      expect(getDataSourceByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        fakeToken
      );
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: ERROR_MSG.FETCH,
      });
    });
  });

  describe('deleteDataSource', () => {
    it('should delete a data source and return 204', async () => {
      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
      }> = {
        ...createMockRequest(),
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
      } as any;

      vi.mocked(deleteDataSourceService).mockResolvedValue({ deleted: true });

      await deleteDataSource(mockRequest, mockReply);

      expect(deleteDataSourceService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        fakeToken,
        mockUserInfo.sub,
        mockTransaction
      );
      expect(mockReply.status).toHaveBeenCalledWith(204);
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return 400 if data source is not found', async () => {
      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
      }> = {
        ...createMockRequest(),
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
      } as any;

      vi.mocked(deleteDataSourceService).mockRejectedValue(
        new Error('dataSource not found')
      );

      await deleteDataSource(mockRequest, mockReply);

      expect(deleteDataSourceService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        fakeToken,
        mockUserInfo.sub,
        mockTransaction
      );
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: ERROR_MSG.DELETE,
        details: 'The requested resource was not found',
      });
    });

    it('should return 500 for unexpected errors during deletion', async () => {
      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
      }> = {
        ...createMockRequest(),
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
      } as any;

      vi.mocked(deleteDataSourceService).mockRejectedValue(
        new Error('Database error')
      );

      await deleteDataSource(mockRequest, mockReply);

      expect(deleteDataSourceService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        fakeToken,
        mockUserInfo.sub,
        mockTransaction
      );
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: ERROR_MSG.DELETE,
      });
    });
  });

  describe('getDataSourceByName', () => {
    it('should get a data source by name and return 200 with an array', async () => {
      const mockResponse = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          clientId: 'client123',
          clientSecret: FAKE_CLIENT_SECRET,
          authServer: 'https://auth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
        raw: { context: {} },
        params: { name: 'TestSource' },
      } as any;

      vi.mocked(getDataSourceByNameService).mockResolvedValue(
        mockResponse as any
      );

      await getDataSourceByName(mockRequest, mockReply);

      expect(getDataSourceByNameService).toHaveBeenCalledWith('TestSource');
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith([mockResponse]);
    });

    it('should return 200 with an empty array if data source is not found', async () => {
      const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
        raw: { context: {} },
        params: { name: 'TestSource' },
      } as any;

      vi.mocked(getDataSourceByNameService).mockResolvedValue(null);

      await getDataSourceByName(mockRequest, mockReply);

      expect(getDataSourceByNameService).toHaveBeenCalledWith('TestSource');
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith([]);
    });

    it('should return 400 if name is missing or empty', async () => {
      const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
        raw: { context: {} },
        params: { name: '' },
      } as any;

      vi.mocked(getDataSourceByNameService).mockRejectedValue(
        new Error('Name is required')
      );

      await getDataSourceByName(mockRequest, mockReply);

      expect(getDataSourceByNameService).toHaveBeenCalledWith('');
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching data source by name',
        details: 'Name is required',
      });
    });

    it('should return 500 for database errors during fetching by name', async () => {
      const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
        raw: { context: {} },
        params: { name: 'TestSource' },
      } as any;

      vi.mocked(getDataSourceByNameService).mockRejectedValue(
        new Error('Database error')
      );

      await getDataSourceByName(mockRequest, mockReply);

      expect(getDataSourceByNameService).toHaveBeenCalledWith('TestSource');
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: ERROR_MSG.FETCH_BY_NAME,
      });
    });
  });

  describe('updateDataSource', () => {
    it('should update a data source and return 200', async () => {
      const mockBody: DataSourceBody = {
        name: 'UpdatedSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://updated.example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          clientId: 'newClient123',
          clientSecret: FAKE_SECOND_CLIENT_SECRET,
          authServer: 'https://newauth.example.com',
        },
        dataLayers: ['layer1'],
      };
      const mockResponse = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'UpdatedSource',
        sourceConfiguration: mockBody.sourceConfiguration,
        securityConfiguration: mockBody.securityConfiguration,
        dataLayers: mockBody.dataLayers,
      };
      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
        Body: DataSourceBody;
      }> = {
        ...createMockRequest(),
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
        body: mockBody,
      } as any;

      vi.mocked(updateDataSourceService).mockResolvedValue(mockResponse);

      await updateDataSource(mockRequest, mockReply);

      expect(updateDataSourceService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        mockBody,
        fakeToken
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it('should return 400 if dataSourceId is missing', async () => {
      const mockBody: DataSourceBody = {
        name: 'UpdatedSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://updated.example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          clientId: 'newClient123',
          clientSecret: FAKE_SECOND_CLIENT_SECRET,
          authServer: 'https://newauth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
        Body: DataSourceBody;
      }> = {
        raw: { context: {} },
        params: {} as DataSourceParams,
        body: mockBody,
      } as any;

      await updateDataSource(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating data source',
        details: 'dataSourceId is required',
      });
      expect(updateDataSourceService).not.toHaveBeenCalled();
    });

    it('should return 400 if dataSourceId is empty', async () => {
      const mockBody: DataSourceBody = {
        name: 'UpdatedSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://updated.example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          clientId: 'newClient123',
          clientSecret: FAKE_SECOND_CLIENT_SECRET,
          authServer: 'https://newauth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
        Body: DataSourceBody;
      }> = {
        raw: { context: {} },
        params: { dataSourceId: '' },
        body: mockBody,
      } as any;

      await updateDataSource(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating data source',
        details: 'dataSourceId is required',
      });
      expect(updateDataSourceService).not.toHaveBeenCalled();
    });

    it('should return 400 if data source is not found', async () => {
      const mockBody: DataSourceBody = {
        name: 'UpdatedSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://updated.example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          clientId: 'newClient123',
          clientSecret: FAKE_SECOND_CLIENT_SECRET,
          authServer: 'https://newauth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
        Body: DataSourceBody;
      }> = {
        ...createMockRequest(),
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
        body: mockBody,
      } as any;

      vi.mocked(updateDataSourceService).mockRejectedValue(new Error('Data source not found'));

      await updateDataSource(mockRequest, mockReply);

      expect(updateDataSourceService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        mockBody,
        fakeToken
      );
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: ERROR_MSG.UPDATE,
        details: 'The requested resource was not found',
      });
    });

    it('should handle partial updates and return 200', async () => {
      const mockBody: DataSourceBody = {
        name: 'UpdatedSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          clientId: 'client123',
          clientSecret: FAKE_CLIENT_SECRET,
          authServer: 'https://auth.example.com',
        },
      };
      const mockResponse = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'UpdatedSource',
        sourceConfiguration: mockBody.sourceConfiguration,
        securityConfiguration: mockBody.securityConfiguration,
      };
      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
        Body: DataSourceBody;
      }> = {
        ...createMockRequest(),
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
        body: mockBody,
      } as any;

      vi.mocked(updateDataSourceService).mockResolvedValue(mockResponse as any);

      await updateDataSource(mockRequest, mockReply);

      expect(updateDataSourceService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        mockBody,
        fakeToken
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it('should return 409 for data source name already exists', async () => {
      const mockBody: DataSourceBody = {
        name: 'UpdatedSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          clientId: 'client123',
          clientSecret: FAKE_CLIENT_SECRET,
          authServer: 'https://auth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
        Body: DataSourceBody;
      }> = {
        ...createMockRequest(),
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
        body: mockBody,
      } as any;

      vi.mocked(updateDataSourceService).mockRejectedValue(
        new Error('Data source name already exists')
      );

      await updateDataSource(mockRequest, mockReply);

      expect(updateDataSourceService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        mockBody,
        fakeToken
      );
      expect(mockReply.status).toHaveBeenCalledWith(409);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating data source',
        details: 'A data source with this name already exists',
      });
    });
  });

  describe('checkDataSourceDependencies', () => {
    it('should return hasDependencies=true with dependencies list when data source has dependencies', async () => {
      const dataSourceId = '123e4567-e89b-12d3-a456-426614174000';
      const mockDependencies = {
        DataSource: {
          id: 'ds-123',
          name: 'Test DataSource',
          created_at: new Date(),
          updated_at: new Date(),
          actions: DeleteActions.DISASSOCIATE,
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

      vi.mocked(checkDataSourceDependenciesService).mockResolvedValue(
        mockDependencies as any
      );

      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
      }> = {
        raw: { context: {} },
        params: { dataSourceId },
      } as any;

      await checkDataSourceDependencies(mockRequest, mockReply);

      expect(checkDataSourceDependenciesService).toHaveBeenCalledWith(
        dataSourceId
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        hasDependencies: true,
        dependencies: mockDependencies,
      });
    });

    it('should return hasDependencies=false with null dependencies when data source has no dependencies', async () => {
      const dataSourceId = '123e4567-e89b-12d3-a456-426614174000';

      vi.mocked(checkDataSourceDependenciesService).mockResolvedValue(null);

      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
      }> = {
        raw: { context: {} },
        params: { dataSourceId },
      } as any;

      await checkDataSourceDependencies(mockRequest, mockReply);

      expect(checkDataSourceDependenciesService).toHaveBeenCalledWith(
        dataSourceId
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith({
        hasDependencies: false,
        dependencies: null,
      });
    });

    it('should return 400 error when dataSourceId is not provided', async () => {
      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
      }> = {
        raw: { context: {} },
        params: {},
      } as any;

      await checkDataSourceDependencies(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: ERROR_MSG.CHECK_DEPENDENCIES,
        details: ERROR_DETAIL.DATASOURCE_ID_REQUIRED,
      });
      expect(checkDataSourceDependenciesService).not.toHaveBeenCalled();
    });

    it('should return 400 error when data source is not found', async () => {
      const dataSourceId = '123e4567-e89b-12d3-a456-426614174000';

      vi.mocked(checkDataSourceDependenciesService).mockRejectedValue(
        new Error('Data source not found')
      );

      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
      }> = {
        raw: { context: {} },
        params: { dataSourceId },
      } as any;

      await checkDataSourceDependencies(mockRequest, mockReply);

      expect(checkDataSourceDependenciesService).toHaveBeenCalledWith(
        dataSourceId
      );
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error checking data source dependencies',
        details: 'The requested resource was not found',
      });
    });

    it('should return 500 error for database errors checking dependencies', async () => {
      const dataSourceId = '123e4567-e89b-12d3-a456-426614174000';
      const error = new Error('Database connection error');

      vi.mocked(checkDataSourceDependenciesService).mockRejectedValue(error);

      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
      }> = {
        raw: { context: {} },
        params: { dataSourceId },
      } as any;

      await checkDataSourceDependencies(mockRequest, mockReply);

      expect(checkDataSourceDependenciesService).toHaveBeenCalledWith(
        dataSourceId
      );
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error checking data source dependencies',
      });
    });
  });
});
