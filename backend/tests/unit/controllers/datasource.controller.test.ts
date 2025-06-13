import { FastifyReply, FastifyRequest } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createDataSource,
  deleteDataSource,
  getDataSourceById,
  getDataSourceByName,
  listDataSources,
  updateDataSource,
} from '../../../src/controllers/datasource.controller';
import { DataSource } from '../../../src/models/dataSource.model';
import {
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

vi.mock('../../../src/services/data-source.service', () => ({
  createDataSourceService: vi.fn(),
  listDataSourcesService: vi.fn(),
  getDataSourceByIdService: vi.fn(),
  getDataSourceByNameService: vi.fn(),
  deleteDataSourceService: vi.fn(),
  updateDataSourceService: vi.fn(),
}));

vi.mock('../../../src/models/dataSource.model', () => ({
  DataSource: {
    sequelize: {
      transaction: vi.fn(),
    },
  },
}));

describe('datasource.controller', () => {
  let mockReply: FastifyReply;
  let mockTransaction: {
    commit: () => Promise<void>;
    rollback: () => Promise<void>;
  };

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
          clientSecret: 'secret123',
          authServer: 'https://auth.example.com',
        },
        municipalities: ['mun1', 'mun2'],
        dataLayers: ['layer1'],
      };
      const mockResponse = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'TestSource',
        sourceConfiguration: mockBody.sourceConfiguration,
        securityConfiguration: mockBody.securityConfiguration,
        municipalities: mockBody.municipalities,
        dataLayers: mockBody.dataLayers,
      };
      const mockRequest: FastifyRequest<{ Body: DataSourceBody }> = {
        body: mockBody,
      } as FastifyRequest<{ Body: DataSourceBody }>;

      vi.mocked(createDataSourceService).mockResolvedValue(mockResponse);

      await createDataSource(mockRequest, mockReply);

      expect(DataSource.sequelize!.transaction).toHaveBeenCalled();
      expect(createDataSourceService).toHaveBeenCalledWith(
        mockBody,
        mockTransaction
      );
      expect(mockTransaction.commit).toHaveBeenCalled();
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
          clientSecret: 'secret123',
          authServer: 'https://auth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{ Body: DataSourceBody }> = {
        body: mockBody,
      } as FastifyRequest<{ Body: DataSourceBody }>;

      vi.mocked(createDataSourceService).mockRejectedValue(
        new Error('Invalid source type')
      );

      await createDataSource(mockRequest, mockReply);

      expect(DataSource.sequelize!.transaction).toHaveBeenCalled();
      expect(mockTransaction.rollback).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Invalid source type',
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
          clientSecret: 'secret123',
          authServer: 'https://auth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{ Body: DataSourceBody }> = {
        body: mockBody,
      } as FastifyRequest<{ Body: DataSourceBody }>;

      vi.mocked(createDataSourceService).mockRejectedValue(
        new Error('Invalid security type')
      );

      await createDataSource(mockRequest, mockReply);

      expect(DataSource.sequelize!.transaction).toHaveBeenCalled();
      expect(mockTransaction.rollback).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Invalid security type',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      const mockBody: DataSourceBody = {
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
        },
      };
      const mockRequest: FastifyRequest<{ Body: DataSourceBody }> = {
        body: mockBody,
      } as FastifyRequest<{ Body: DataSourceBody }>;

      vi.mocked(createDataSourceService).mockRejectedValue(
        new Error('Database error')
      );

      await createDataSource(mockRequest, mockReply);

      expect(DataSource.sequelize!.transaction).toHaveBeenCalled();
      expect(mockTransaction.rollback).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating data source',
        details: 'Database error',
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
          clientSecret: 'secret123',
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
        body: mockBody,
      } as FastifyRequest<{ Body: DataSourceBody }>;

      vi.mocked(createDataSourceService).mockResolvedValue(mockResponse);

      await createDataSource(mockRequest, mockReply);

      expect(DataSource.sequelize!.transaction).toHaveBeenCalled();
      expect(createDataSourceService).toHaveBeenCalledWith(
        mockBody,
        mockTransaction
      );
      expect(mockTransaction.commit).toHaveBeenCalled();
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
            clientSecret: 'secret123',
            authServer: 'https://auth.example.com',
          },
          municipalities: ['mun1'],
          dataLayers: ['layer1'],
        },
      ];
      const mockRequest = {
        query: {},
      } as FastifyRequest;

      vi.mocked(listDataSourcesService).mockResolvedValue(mockResponse);

      await listDataSources(mockRequest as any, mockReply);

      expect(listDataSourcesService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it('should return 500 for unexpected errors', async () => {
      const mockRequest = {
        query: {},
      } as FastifyRequest;

      vi.mocked(listDataSourcesService).mockRejectedValue(
        new Error('Database error')
      );

      await listDataSources(mockRequest as any, mockReply);

      expect(listDataSourcesService).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error listing data sources',
        details: 'Database error',
      });
    });

    it('should return 400 if filters query is not valid JSON', async () => {
      const mockRequest = {
        query: {
          filters: 'not-a-valid-json',
        },
      } as FastifyRequest;

      const mockReply = {
        status: vi.fn().mockReturnThis(),
        send: vi.fn(),
      } as any;

      await listDataSources(mockRequest as any, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Invalid filters format',
        details: expect.stringContaining('Unexpected token'),
      });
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
          clientSecret: 'secret123',
          authServer: 'https://auth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{ Params: DataSourceParams }> = {
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
      } as FastifyRequest<{ Params: DataSourceParams }>;

      vi.mocked(getDataSourceByIdService).mockResolvedValue(mockResponse);

      await getDataSourceById(mockRequest, mockReply);

      expect(getDataSourceByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });

    it('should return 400 if dataSourceId is missing', async () => {
      const mockRequest: FastifyRequest<{ Params: DataSourceParams }> = {
        params: {} as DataSourceParams,
      } as FastifyRequest<{ Params: DataSourceParams }>;

      await getDataSourceById(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'dataSourceId is required',
      });
      expect(getDataSourceByIdService).not.toHaveBeenCalled();
    });

    it('should return 400 if dataSourceId is empty', async () => {
      const mockRequest: FastifyRequest<{ Params: DataSourceParams }> = {
        params: { dataSourceId: '' },
      } as FastifyRequest<{ Params: DataSourceParams }>;

      await getDataSourceById(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'dataSourceId is required',
      });
      expect(getDataSourceByIdService).not.toHaveBeenCalled();
    });

    it('should return 404 if data source is not found', async () => {
      const mockRequest: FastifyRequest<{ Params: DataSourceParams }> = {
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
      } as FastifyRequest<{ Params: DataSourceParams }>;

      vi.mocked(getDataSourceByIdService).mockResolvedValue(null);

      await getDataSourceById(mockRequest, mockReply);

      expect(getDataSourceByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(404);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Data source not found',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      const mockRequest: FastifyRequest<{ Params: DataSourceParams }> = {
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
      } as FastifyRequest<{ Params: DataSourceParams }>;

      vi.mocked(getDataSourceByIdService).mockRejectedValue(
        new Error('Database error')
      );

      await getDataSourceById(mockRequest, mockReply);

      expect(getDataSourceByIdService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000'
      );
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching data source',
        details: 'Database error',
      });
    });
  });

  describe('deleteDataSource', () => {
    it('should delete a data source and return 204', async () => {
      const mockRequest: FastifyRequest<{ Params: DataSourceParams }> = {
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
      } as FastifyRequest<{ Params: DataSourceParams }>;

      vi.mocked(deleteDataSourceService).mockResolvedValue({});

      await deleteDataSource(mockRequest, mockReply);

      expect(DataSource.sequelize!.transaction).toHaveBeenCalled();
      expect(deleteDataSourceService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        mockTransaction
      );
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(204);
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return 404 if data source is not found', async () => {
      const mockRequest: FastifyRequest<{ Params: DataSourceParams }> = {
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
      } as FastifyRequest<{ Params: DataSourceParams }>;

      vi.mocked(deleteDataSourceService).mockResolvedValue({ notFound: true });

      await deleteDataSource(mockRequest, mockReply);

      expect(DataSource.sequelize!.transaction).toHaveBeenCalled();
      expect(deleteDataSourceService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        mockTransaction
      );
      expect(mockTransaction.rollback).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(404);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Data source not found',
      });
    });

    it('should return 400 if data source has associations', async () => {
      const mockRequest: FastifyRequest<{ Params: DataSourceParams }> = {
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
      } as FastifyRequest<{ Params: DataSourceParams }>;

      vi.mocked(deleteDataSourceService).mockResolvedValue({
        hasAssociations: true,
      });

      await deleteDataSource(mockRequest, mockReply);

      expect(DataSource.sequelize!.transaction).toHaveBeenCalled();
      expect(deleteDataSourceService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        mockTransaction
      );
      expect(mockTransaction.rollback).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Cannot delete data source',
        details:
          'Data source has associated municipalities or data layers. Please remove all associations before deleting.',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      const mockRequest: FastifyRequest<{ Params: DataSourceParams }> = {
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
      } as FastifyRequest<{ Params: DataSourceParams }>;

      vi.mocked(deleteDataSourceService).mockRejectedValue(
        new Error('Database error')
      );

      await deleteDataSource(mockRequest, mockReply);

      expect(DataSource.sequelize!.transaction).toHaveBeenCalled();
      expect(deleteDataSourceService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        mockTransaction
      );
      expect(mockTransaction.rollback).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting data source',
        details: 'Database error',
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
          clientSecret: 'secret123',
          authServer: 'https://auth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
        params: { name: 'TestSource' },
      } as FastifyRequest<{ Params: { name: string } }>;

      vi.mocked(getDataSourceByNameService).mockResolvedValue(mockResponse);

      await getDataSourceByName(mockRequest, mockReply);

      expect(getDataSourceByNameService).toHaveBeenCalledWith('TestSource');
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith([mockResponse]);
    });

    it('should return 200 with an empty array if data source is not found', async () => {
      const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
        params: { name: 'TestSource' },
      } as FastifyRequest<{ Params: { name: string } }>;

      vi.mocked(getDataSourceByNameService).mockResolvedValue(null);

      await getDataSourceByName(mockRequest, mockReply);

      expect(getDataSourceByNameService).toHaveBeenCalledWith('TestSource');
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith([]);
    });

    it('should return 400 if name is missing or empty', async () => {
      const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
        params: { name: '' },
      } as FastifyRequest<{ Params: { name: string } }>;

      vi.mocked(getDataSourceByNameService).mockRejectedValue(
        new Error('Name is required')
      );

      await getDataSourceByName(mockRequest, mockReply);

      expect(getDataSourceByNameService).toHaveBeenCalledWith('');
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Name is required',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
        params: { name: 'TestSource' },
      } as FastifyRequest<{ Params: { name: string } }>;

      vi.mocked(getDataSourceByNameService).mockRejectedValue(
        new Error('Database error')
      );

      await getDataSourceByName(mockRequest, mockReply);

      expect(getDataSourceByNameService).toHaveBeenCalledWith('TestSource');
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error fetching data source by name',
        details: 'Database error',
      });
    });
  });

  // describe('getDataSourceByName', () => {
  //   it('should get a data source by name and return 200', async () => {
  //     const mockResponse = {
  //       id: '123e4567-e89b-12d3-a456-426614174000',
  //       name: 'TestSource',
  //       sourceConfiguration: {
  //         type: SourceType.EXTERNAL,
  //         url: 'https://example.com',
  //       },
  //       securityConfiguration: {
  //         type: SecurityType.EXTERNAL_OAUTH2,
  //         clientId: 'client123',
  //         clientSecret: 'secret123',
  //         authServer: 'https://auth.example.com',
  //       },
  //     };
  //     const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
  //       params: { name: 'TestSource' },
  //     } as FastifyRequest<{ Params: { name: string } }>;

  //     vi.mocked(getDataSourceByNameService).mockResolvedValue(mockResponse);

  //     await getDataSourceByName(mockRequest, mockReply);

  //     expect(getDataSourceByNameService).toHaveBeenCalledWith('TestSource');
  //     expect(mockReply.status).toHaveBeenCalledWith(200);
  //     expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
  //   });

  //   it('should return 404 if data source is not found', async () => {
  //     const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
  //       params: { name: 'TestSource' },
  //     } as FastifyRequest<{ Params: { name: string } }>;

  //     vi.mocked(getDataSourceByNameService).mockResolvedValue(null);

  //     await getDataSourceByName(mockRequest, mockReply);

  //     expect(getDataSourceByNameService).toHaveBeenCalledWith('TestSource');
  //     expect(mockReply.status).toHaveBeenCalledWith(404);
  //     expect(mockReply.send).toHaveBeenCalledWith({
  //       error: 'Data source not found',
  //     });
  //   });

  //   it('should return 400 if name is missing or empty', async () => {
  //     const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
  //       params: { name: '' },
  //     } as FastifyRequest<{ Params: { name: string } }>;

  //     vi.mocked(getDataSourceByNameService).mockRejectedValue(
  //       new Error('Name is required')
  //     );

  //     await getDataSourceByName(mockRequest, mockReply);

  //     expect(getDataSourceByNameService).toHaveBeenCalledWith('');
  //     expect(mockReply.status).toHaveBeenCalledWith(400);
  //     expect(mockReply.send).toHaveBeenCalledWith({
  //       error: 'Name is required',
  //     });
  //   });

  //   it('should return 500 for unexpected errors', async () => {
  //     const mockRequest: FastifyRequest<{ Params: { name: string } }> = {
  //       params: { name: 'TestSource' },
  //     } as FastifyRequest<{ Params: { name: string } }>;

  //     vi.mocked(getDataSourceByNameService).mockRejectedValue(
  //       new Error('Database error')
  //     );

  //     await getDataSourceByName(mockRequest, mockReply);

  //     expect(getDataSourceByNameService).toHaveBeenCalledWith('TestSource');
  //     expect(mockReply.status).toHaveBeenCalledWith(500);
  //     expect(mockReply.send).toHaveBeenCalledWith({
  //       error: 'Error fetching data source by name',
  //       details: 'Database error',
  //     });
  //   });
  // });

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
          clientSecret: 'newSecret123',
          authServer: 'https://newauth.example.com',
        },
        municipalities: ['mun1', 'mun2'],
        dataLayers: ['layer1'],
      };
      const mockResponse = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'UpdatedSource',
        sourceConfiguration: mockBody.sourceConfiguration,
        securityConfiguration: mockBody.securityConfiguration,
        municipalities: mockBody.municipalities,
        dataLayers: mockBody.dataLayers,
      };
      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
        Body: DataSourceBody;
      }> = {
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
        body: mockBody,
      } as FastifyRequest<{ Params: DataSourceParams; Body: DataSourceBody }>;

      vi.mocked(updateDataSourceService).mockResolvedValue(mockResponse);

      await updateDataSource(mockRequest, mockReply);

      expect(updateDataSourceService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        mockBody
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
          clientSecret: 'newSecret123',
          authServer: 'https://newauth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
        Body: DataSourceBody;
      }> = {
        params: {} as DataSourceParams,
        body: mockBody,
      } as FastifyRequest<{ Params: DataSourceParams; Body: DataSourceBody }>;

      await updateDataSource(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'dataSourceId is required',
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
          clientSecret: 'newSecret123',
          authServer: 'https://newauth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
        Body: DataSourceBody;
      }> = {
        params: { dataSourceId: '' },
        body: mockBody,
      } as FastifyRequest<{ Params: DataSourceParams; Body: DataSourceBody }>;

      await updateDataSource(mockRequest, mockReply);

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'dataSourceId is required',
      });
      expect(updateDataSourceService).not.toHaveBeenCalled();
    });

    it('should return 404 if data source is not found', async () => {
      const mockBody: DataSourceBody = {
        name: 'UpdatedSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://updated.example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          clientId: 'newClient123',
          clientSecret: 'newSecret123',
          authServer: 'https://newauth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
        Body: DataSourceBody;
      }> = {
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
        body: mockBody,
      } as FastifyRequest<{ Params: DataSourceParams; Body: DataSourceBody }>;

      vi.mocked(updateDataSourceService).mockResolvedValue(null);

      await updateDataSource(mockRequest, mockReply);

      expect(updateDataSourceService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        mockBody
      );
      expect(mockReply.status).toHaveBeenCalledWith(404);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Data source not found',
      });
    });

    it('should return 500 for unexpected errors', async () => {
      const mockBody: DataSourceBody = {
        name: 'UpdatedSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://updated.example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          clientId: 'newClient123',
          clientSecret: 'newSecret123',
          authServer: 'https://newauth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
        Body: DataSourceBody;
      }> = {
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
        body: mockBody,
      } as FastifyRequest<{ Params: DataSourceParams; Body: DataSourceBody }>;

      vi.mocked(updateDataSourceService).mockRejectedValue(
        new Error('Database error')
      );

      await updateDataSource(mockRequest, mockReply);

      expect(updateDataSourceService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        mockBody
      );
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error updating data source',
        details: 'Database error',
      });
    });

    it('should handle partial updates and return 200', async () => {
      const mockBody: DataSourceBody = {
        name: 'UpdatedSource',
      };
      const mockResponse = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'UpdatedSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'https://example.com',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          clientId: 'client123',
          clientSecret: 'secret123',
          authServer: 'https://auth.example.com',
        },
      };
      const mockRequest: FastifyRequest<{
        Params: DataSourceParams;
        Body: DataSourceBody;
      }> = {
        params: { dataSourceId: '123e4567-e89b-12d3-a456-426614174000' },
        body: mockBody,
      } as FastifyRequest<{ Params: DataSourceParams; Body: DataSourceBody }>;

      vi.mocked(updateDataSourceService).mockResolvedValue(mockResponse);

      await updateDataSource(mockRequest, mockReply);

      expect(updateDataSourceService).toHaveBeenCalledWith(
        '123e4567-e89b-12d3-a456-426614174000',
        mockBody
      );
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith(mockResponse);
    });
  });
});
