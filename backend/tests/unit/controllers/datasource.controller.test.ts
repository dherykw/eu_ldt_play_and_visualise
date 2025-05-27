import { DataSource } from '../../../src/models/dataSource.model';
import { Municipality } from '../../../src/models/municipality.model';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { SourceConfiguration } from '../../../src/models/sourceConfiguration.model';
import { SecurityConfiguration as SecurityConfigModel } from '../../../src/models/securityConfiguration.model';
import { Model } from 'sequelize';

type DataSourceType = InstanceType<typeof DataSource>;
type MunicipalityType = InstanceType<typeof Municipality>;
type DataLayerType = InstanceType<typeof DataLayer>;
import { createDataSource, listDataSources } from '../../../src/controllers/datasource.controller';
import { SourceType, SecurityType } from '../../../src/types/dataSource.types';
import { FastifyRequest, FastifyReply } from 'fastify';
import { beforeEach, afterEach, beforeAll, afterAll, describe, expect, it, vi, MockedFunction } from 'vitest';

describe('DataSource Controller', () => {
  let mockRequest: Partial<FastifyRequest>;
  let mockReply: {
    status: MockedFunction<FastifyReply['status']>;
    send: MockedFunction<FastifyReply['send']>;
  };
  let mockDataSourceCreate: any;
  let mockFindAll: any;
  let mockTransaction: any;
  let originalSequelize: any;

  beforeAll(() => {
    // Save the original sequelize property
    originalSequelize = Object.getOwnPropertyDescriptor(DataSource, 'sequelize');
    
    // Mock DataSource.sequelize with proper typing
    Object.defineProperty(DataSource, 'sequelize', {
      get: vi.fn(() => ({
        transaction: vi.fn().mockResolvedValue(mockTransaction),
        query: vi.fn(),
        close: vi.fn(),
      })),
      set: vi.fn(),
      configurable: true, // Allow redefinition in tests if needed
    });
  });

  afterAll(() => {
    // Restore the original sequelize property
    if (originalSequelize) {
      Object.defineProperty(DataSource, 'sequelize', originalSequelize);
    } else {
      delete (DataSource as any).sequelize;
    }
  });

  beforeEach(() => {
    // Mock Fastify reply methods
    mockReply = {
      status: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis(),
    };

    // Mock transaction
    mockTransaction = {
      commit: vi.fn().mockResolvedValue(undefined),
      rollback: vi.fn().mockResolvedValue(undefined),
    };

    // Mock DataSource model methods
    mockDataSourceCreate = vi.spyOn(DataSource, 'create');
    mockFindAll = vi.spyOn(DataSource, 'findAll');

    // Reset the sequelize mock implementation
    const sequelizeMock = {
      transaction: vi.fn().mockResolvedValue(mockTransaction),
      query: vi.fn(),
      close: vi.fn(),
    };
    
    // Update the mock implementation
    (Object.getOwnPropertyDescriptor(DataSource, 'sequelize')?.get as any)?.mockImplementation(
      () => sequelizeMock
    );

    // Mock SourceConfigModel.create
    vi.spyOn(SourceConfiguration, 'create').mockResolvedValue({
      datasource_id: 'test-datasource-id',
      source_type_id: SourceType.EXTERNAL,
      url: 'http://test.com/api',
    } as any);

    // Mock SecurityConfigModel.create
    vi.spyOn(SecurityConfigModel, 'create').mockResolvedValue({
      datasource_id: 'test-datasource-id',
      security_type_id: SecurityType.EXTERNAL_OAUTH2,
      client_id: 'test-client-id',
      client_secret: 'test-client-secret',
      auth_server: 'http://auth.test.com',
    } as any);
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
    
    // Reset the transaction mock
    mockTransaction.commit.mockClear();
    mockTransaction.rollback.mockClear();
  });

  describe('createDataSource', () => {
    const validRequest = {
      body: {
        name: 'Test DataSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'http://test.com/api',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'http://auth.test.com',
          clientId: 'test-client-id',
          clientSecret: 'test-client-secret',
        },
      },
    };

    it('should create a new datasource successfully', async () => {
      // Mock successful creation
      mockDataSourceCreate.mockResolvedValueOnce({
        dataValues: {
          id: 'test-datasource-id',
          name: 'Test DataSource',
        },
        setMunicipalities: vi.fn().mockResolvedValue(undefined),
        setDataLayers: vi.fn().mockResolvedValue(undefined),
      } as any);

      await createDataSource(
        validRequest as any,
        mockReply as any
      );

      expect(mockDataSourceCreate).toHaveBeenCalledWith(
        { name: 'Test DataSource' },
        { transaction: mockTransaction }
      );
      expect(mockReply.status).toHaveBeenCalledWith(201);
      expect(mockReply.send).toHaveBeenCalledWith({
        id: 'test-datasource-id',
        name: 'Test DataSource',
        sourceConfiguration: {
          type: SourceType.EXTERNAL,
          url: 'http://test.com/api',
        },
        securityConfiguration: {
          type: SecurityType.EXTERNAL_OAUTH2,
          authServer: 'http://auth.test.com',
          clientId: 'test-client-id',
          clientSecret: 'test-client-secret',
        },
      });
      expect(mockTransaction.commit).toHaveBeenCalled();
    });

    it('should return 400 for invalid source type', async () => {
      // Mock the transaction to be undefined since we return early
      (Object.getOwnPropertyDescriptor(DataSource, 'sequelize')?.get as any)?.mockImplementationOnce(() => ({
        transaction: vi.fn().mockResolvedValue(undefined)
      }));

      const invalidRequest = {
        ...validRequest,
        body: {
          ...validRequest.body,
          sourceConfiguration: {
            ...validRequest.body.sourceConfiguration,
            type: 'INVALID_TYPE',
          },
        },
      };

      await createDataSource(
        invalidRequest as any,
        mockReply as any
      );

      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Invalid source type',
      });
      // Should not call rollback since we return before transaction starts
      expect(mockTransaction.rollback).not.toHaveBeenCalled();
    });

    it('should handle errors during creation', async () => {
      const error = new Error('Database error');
      mockDataSourceCreate.mockRejectedValueOnce(error);

      await createDataSource(
        validRequest as any,
        mockReply as any
      );

      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error creating data source',
        details: 'Database error',
      });
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });
  });

  describe('listDataSources', () => {
    it('should return a list of datasources', async () => {
      const mockDataSources = [
        {
          dataValues: {
            id: 'ds1',
            name: 'DS 1',
          },
          Municipalities: [],
          DataLayers: [],
        },
      ];

      mockFindAll.mockResolvedValueOnce(mockDataSources);

      // Mock SourceConfigModel.findOne
      vi.spyOn(SourceConfiguration, 'findOne').mockResolvedValue({
        source_type_id: SourceType.EXTERNAL,
        url: 'http://test1.com/api',
      } as any);

      // Mock SecurityConfigModel.findOne
      vi.spyOn(SecurityConfigModel, 'findOne').mockResolvedValue({
        security_type_id: SecurityType.EXTERNAL_OAUTH2,
        auth_server: 'http://auth.test.com',
        client_id: 'client1',
        client_secret: 'secret1',
      } as any);

      await listDataSources(
        {} as any,
        mockReply as any
      );

      expect(mockFindAll).toHaveBeenCalledWith({
        include: [
          {
            model: Municipality,
            as: 'Municipalities',
            through: { attributes: [] },
          },
          { model: DataLayer, as: 'DataLayers' },
        ],
      });
      expect(mockReply.status).toHaveBeenCalledWith(200);
      expect(mockReply.send).toHaveBeenCalledWith([
        {
          id: 'ds1',
          name: 'DS 1',
          sourceConfiguration: {
            type: SourceType.EXTERNAL,
            url: 'http://test1.com/api',
          },
          securityConfiguration: {
            type: SecurityType.EXTERNAL_OAUTH2,
            authServer: 'http://auth.test.com',
            clientId: 'client1',
            clientSecret: 'secret1',
          },
          municipalities: [],
          dataLayers: [],
        },
      ]);
    });

    it('should handle errors when listing datasources', async () => {
      const error = new Error('Database error');
      mockFindAll.mockRejectedValueOnce(error);

      // Mock the findOne methods to avoid unhandled rejections
      vi.spyOn(SourceConfiguration, 'findOne').mockResolvedValue(null);
      vi.spyOn(SecurityConfigModel, 'findOne').mockResolvedValue(null);

      await listDataSources(
        {} as any,
        mockReply as any
      );

      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error listing data sources',
        details: 'Database error',
      });
    });
  });

  describe('deleteDataSource', () => {
    const dataSourceId = '123e4567-e89b-12d3-a456-426614174000';
    let mockTransaction: any;
    let mockDataSource: any;

    beforeEach(() => {
      // Setup mock transaction
      mockTransaction = {
        commit: vi.fn().mockResolvedValue(undefined),
        rollback: vi.fn().mockResolvedValue(undefined)
      };

      // Setup request with params
      mockRequest = {
        params: { dataSourceId }
      };

      // Setup reply mock
      mockReply = {
        status: vi.fn().mockReturnThis(),
        send: vi.fn().mockReturnThis()
      };

      // Mock sequelize transaction
      const mockSequelize = {
        transaction: vi.fn().mockResolvedValue(mockTransaction),
        // Add required Sequelize properties
        fn: vi.fn(),
        col: vi.fn(),
        cast: vi.fn(),
        literal: vi.fn(),
        and: vi.fn(),
        or: vi.fn(),
        where: vi.fn(),
        Op: {},
        QueryTypes: {},
        // Add any other required Sequelize properties
        models: {},
        authenticate: vi.fn().mockResolvedValue(undefined),
        sync: vi.fn().mockResolvedValue(undefined),
        close: vi.fn().mockResolvedValue(undefined)
      } as unknown as typeof DataSource.sequelize;
      
      // Mock DataSource static methods and properties
      vi.spyOn(DataSource, 'sequelize', 'get').mockReturnValue(mockSequelize);
      
      // Create a mock DataSource instance with all required properties
      mockDataSource = {
        id: dataSourceId,
        name: 'Test DataSource',
        description: 'Test Description',
        sourceConfigurationId: 'config-1',
        securityConfigurationId: 'sec-1',
        Municipalities: [],
        DataLayers: [],
        destroy: vi.fn().mockResolvedValue(1),
        // Add required Sequelize model properties
        _model: { name: 'DataSource' },
        isNewRecord: false,
        dataValues: { 
          id: dataSourceId,
          name: 'Test DataSource',
          description: 'Test Description',
          sourceConfigurationId: 'config-1',
          securityConfigurationId: 'sec-1'
        },
        _previousDataValues: {},
        _changed: new Set(),
        _options: { isNewRecord: false, _schema: null, _schemaDelimiter: '' },
        _factory: undefined,
        isSoftDeleted: () => false,
        getDataValue: vi.fn().mockImplementation(function(this: any, key: string) { 
          return this.dataValues[key]; 
        }),
        setDataValue: vi.fn().mockImplementation(function(this: any, key: string, value: any) { 
          this.dataValues[key] = value; 
        }),
        validate: vi.fn().mockResolvedValue(undefined),
        save: vi.fn().mockResolvedValue(undefined),
        reload: vi.fn().mockResolvedValue(undefined),
        update: vi.fn().mockResolvedValue(undefined),
        toJSON: vi.fn().mockImplementation(function(this: any) {
          return { 
            id: this.dataValues.id,
            name: this.dataValues.name,
            description: this.dataValues.description,
            sourceConfigurationId: this.dataValues.sourceConfigurationId,
            securityConfigurationId: this.dataValues.securityConfigurationId,
            Municipalities: [],
            DataLayers: []
          };
        }),
        // Add other required Model methods
        changed: vi.fn().mockReturnValue(false),
        previous: vi.fn().mockReturnValue(undefined),
        set: vi.fn().mockReturnThis(),
        get: vi.fn().mockImplementation(function(this: any, key: string) { 
          return this.dataValues[key]; 
        }),
        // Add other required properties
        sequelize: {
          options: {},
          config: {},
          models: {}
        } as any
      } as unknown as DataSourceType;
      vi.spyOn(DataSource, 'findByPk').mockResolvedValue(mockDataSource);
      
      // Mock related models
      vi.spyOn(SourceConfiguration, 'destroy').mockResolvedValue(1);
      vi.spyOn(SecurityConfigModel, 'destroy').mockResolvedValue(1);
    });
    
    afterEach(() => {
      vi.clearAllMocks();
    });

    it('should prevent deletion when datasource has associated municipalities', async () => {
      // Create a mock DataSource with municipalities
      const mockMunicipality = {
        id: 'municipality-1',
        name: 'Test Municipality',
        // Add required model properties for the association
        _model: { name: 'Municipality' },
        isNewRecord: false,
        dataValues: { id: 'municipality-1', name: 'Test Municipality' },
        toJSON: vi.fn().mockReturnValue({ id: 'municipality-1', name: 'Test Municipality' })
      } as unknown as MunicipalityType;
      
      const mockDataSourceWithMun = {
        ...mockDataSource,
        Municipalities: [mockMunicipality],
        toJSON: vi.fn().mockImplementation(() => ({
          id: dataSourceId,
          Municipalities: [{ id: 'municipality-1', name: 'Test Municipality' }],
          DataLayers: []
        }))
      } as unknown as DataSourceType;
      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSourceWithMun);
      
      const { deleteDataSource } = await import('../../../src/controllers/datasource.controller');
      
      await deleteDataSource(
        mockRequest as any,
        mockReply as any
      );
      
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Cannot delete data source',
        details: 'Data source has associated municipalities or data layers. Please remove all associations before deleting.'
      });
      
      expect(SourceConfiguration.destroy).not.toHaveBeenCalled();
      expect(SecurityConfigModel.destroy).not.toHaveBeenCalled();
      expect(mockDataSourceWithMun.destroy).not.toHaveBeenCalled();
      expect(mockTransaction.commit).not.toHaveBeenCalled();
    });

    it('should prevent deletion when datasource has associated data layers', async () => {
      // Create a mock DataSource with data layers
      const mockDataLayer = {
        id: 'layer-1',
        name: 'Test Layer',
        // Add required model properties for the association
        _model: { name: 'DataLayer' },
        isNewRecord: false,
        dataValues: { id: 'layer-1', name: 'Test Layer' },
        toJSON: vi.fn().mockReturnValue({ id: 'layer-1', name: 'Test Layer' })
      } as unknown as DataLayerType;
      
      const mockDataSourceWithLayers = {
        ...mockDataSource,
        DataLayers: [mockDataLayer],
        toJSON: vi.fn().mockImplementation(() => ({
          id: dataSourceId,
          Municipalities: [],
          DataLayers: [{ id: 'layer-1', name: 'Test Layer' }]
        }))
      } as unknown as DataSourceType;
      vi.mocked(DataSource.findByPk).mockResolvedValue(mockDataSourceWithLayers);
      
      const { deleteDataSource } = await import('../../../src/controllers/datasource.controller');
      
      await deleteDataSource(
        mockRequest as any,
        mockReply as any
      );
      
      expect(mockReply.status).toHaveBeenCalledWith(400);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Cannot delete data source',
        details: 'Data source has associated municipalities or data layers. Please remove all associations before deleting.'
      });
    });

    it('should delete a datasource successfully when no associations exist', async () => {
      const { deleteDataSource } = await import('../../../src/controllers/datasource.controller');
      
      await deleteDataSource(
        mockRequest as any,
        mockReply as any
      );
      
      expect(DataSource.findByPk).toHaveBeenCalledWith(dataSourceId, {
        include: [
          { model: Municipality, as: 'Municipalities' },
          { model: DataLayer, as: 'DataLayers' }
        ],
        transaction: mockTransaction
      });
      
      expect(SourceConfiguration.destroy).toHaveBeenCalledWith({
        where: { datasource_id: dataSourceId },
        transaction: mockTransaction
      });
      
      expect(SecurityConfigModel.destroy).toHaveBeenCalledWith({
        where: { datasource_id: dataSourceId },
        transaction: mockTransaction
      });
      
      expect(mockDataSource.destroy).toHaveBeenCalledWith({ transaction: mockTransaction });
      expect(mockTransaction.commit).toHaveBeenCalled();
      expect(mockReply.status).toHaveBeenCalledWith(204);
      expect(mockReply.send).toHaveBeenCalled();
    });

    it('should return 404 if datasource not found', async () => {
      vi.mocked(DataSource.findByPk).mockResolvedValue(null);
      
      const { deleteDataSource } = await import('../../../src/controllers/datasource.controller');
      
      await deleteDataSource(
        mockRequest as any,
        mockReply as any
      );
      
      expect(DataSource.findByPk).toHaveBeenCalledWith(dataSourceId, {
        include: [
          { model: Municipality, as: 'Municipalities' },
          { model: DataLayer, as: 'DataLayers' }
        ],
        transaction: mockTransaction
      });
      
      expect(mockReply.status).toHaveBeenCalledWith(404);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Data source not found'
      });
      
      expect(mockTransaction.rollback).not.toHaveBeenCalled();
      expect(mockTransaction.commit).not.toHaveBeenCalled();
    });

    it('should handle errors during deletion', async () => {
      const error = new Error('Database error');
      vi.mocked(DataSource.findByPk).mockRejectedValue(error);
      
      const { deleteDataSource } = await import('../../../src/controllers/datasource.controller');
      
      await deleteDataSource(
        mockRequest as any,
        mockReply as any
      );
      
      expect(mockReply.status).toHaveBeenCalledWith(500);
      expect(mockReply.send).toHaveBeenCalledWith({
        error: 'Error deleting data source',
        details: 'Database error'
      });
      
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });
  });
});
