import { Op } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { DatalayerScope } from '../../../src/models/dataLayerScope.model';
import { DataSource } from '../../../src/models/dataSource.model';
import { Municipality } from '../../../src/models/municipality.model';
import {
  insertAsset,
  updateAssetWithLineage,
} from '../../../src/services/asset.service';
import {
  buildUpdateData,
  createDataLayerService,
  deleteDataLayerService,
  getDataLayerByIdService,
  getDataLayerByNameService,
  listDataLayersService,
  updateDataLayerService,
} from '../../../src/services/dataLayer.service';
import { AssetsType, RelationType } from '../../../src/types/asset.type';
import { DataLayerType } from '../../../src/types/dataLayer.types';
import { DataLayerScopeType } from '../../../src/types/dataLayerScope.type';
import {
  createAssetHandler,
  deleteAssetHandler,
} from '../../../src/utils/assetHelper';
import { buildQuery } from '../../../src/utils/buildQueryFilter';
import { toDataLayerResponse } from '../../../src/utils/datalayer.mapper';

vi.mock('../../../src/models/dataLayer.model', () => ({
  DataLayer: {
    sequelize: {
      transaction: vi.fn(),
    },
    create: vi.fn(),
    findByPk: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
  },
}));

vi.mock('../../../src/models/dataLayerScope.model', () => ({
  DatalayerScope: {
    create: vi.fn(),
    findByPk: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock('../../../src/models/dataSource.model', () => ({
  DataSource: {
    create: vi.fn(),
    findByPk: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock('../../../src/models/municipality.model', () => ({
  Municipality: {
    create: vi.fn(),
    findByPk: vi.fn(),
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

vi.mock('../../../src/utils/datalayer.mapper', () => ({
  toDataLayerResponse: vi.fn(),
  toDataLayerListResponse: vi.fn(),
}));

vi.mock('../../../src/utils/buildQueryFilter', () => ({
  buildQuery: vi.fn(),
}));

describe('createDataLayerService', () => {
  let mockTransaction: any;
  let mockBody: any;
  let mockUserId: string;

  beforeEach(() => {
    mockTransaction = {
      commit: vi.fn(),
      rollback: vi.fn(),
    };

    mockBody = {
      name: 'Test Layer',
      dataSource: 'datasource-id',
      scope: {
        type: 'UNIVERSAL',
        municipality: 'municipality-id',
      },
      type: 'BASE',
      configuration: { key: 'value' },
    };

    mockUserId = 'user-123';

    vi.clearAllMocks();

    (DataLayer.sequelize!.transaction as any).mockResolvedValue(
      mockTransaction
    );
  });

  it('should create data layer successfully', async () => {
    const mockScope = {
      dataValues: { id: 'scope-id' },
    };
    (DatalayerScope.create as any).mockResolvedValue(mockScope);

    const mockDataLayer = {
      dataValues: {
        id: 'layer-id',
        name: 'Test Layer',
        datasource_id: 'datasource-id',
        owner_id: 'user-123',
        scope_id: 'scope-id',
        type: 'BASE',
        configuration: { key: 'value' },
      },
    };
    (DataLayer.create as any).mockResolvedValue(mockDataLayer);

    const mockDataSource = {
      dataValues: {
        id: 'datasource-id',
        name: 'Test DataSource',
      },
    };
    (DataSource.findByPk as any).mockResolvedValue(mockDataSource);

    const mockMunicipality = {
      dataValues: {
        id: 'municipality-id',
        name: 'Test Municipality',
      },
    };
    (Municipality.findByPk as any).mockResolvedValue(mockMunicipality);

    const mockAssetBody = { asset: 'data' };
    (createAssetHandler as any).mockResolvedValue(mockAssetBody);

    (insertAsset as any).mockResolvedValue(undefined);

    const mockResponse = { id: 'layer-id', name: 'Test Layer' };
    (toDataLayerResponse as any).mockReturnValue(mockResponse);

    const result = await createDataLayerService(mockBody, mockUserId);

    expect(DatalayerScope.create).toHaveBeenCalledWith(
      {
        scope_type: 'UNIVERSAL',
        municipality_id: 'municipality-id',
      },
      { transaction: mockTransaction }
    );

    expect(DataLayer.create).toHaveBeenCalledWith(
      {
        name: 'Test Layer',
        datasource_id: 'datasource-id',
        owner_id: 'user-123',
        scope_id: 'scope-id',
        type: 'BASE',
        configuration: { key: 'value' },
      },
      { transaction: mockTransaction }
    );

    expect(createAssetHandler).toHaveBeenCalledWith(
      mockBody,
      [{ relationName: 'datasource_id', relationType: RelationType.PARENT }],
      mockUserId,
      mockDataLayer.dataValues,
      'layer-id',
      AssetsType.DATALAYER
    );

    expect(insertAsset).toHaveBeenCalledWith(mockAssetBody, mockTransaction);

    expect(mockTransaction.commit).toHaveBeenCalledOnce();
    expect(mockTransaction.rollback).not.toHaveBeenCalled();

    expect(result).toBe(mockResponse);
  });

  it('should rollback transaction and throw error when DataSource is not found', async () => {
    (DataSource.findByPk as any).mockResolvedValue(null);

    await expect(createDataLayerService(mockBody, mockUserId)).rejects.toThrow(
      'DataSource not found'
    );

    expect(DataSource.findByPk).toHaveBeenCalledWith('datasource-id');
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
    expect(DatalayerScope.create).not.toHaveBeenCalled();
    expect(DataLayer.create).not.toHaveBeenCalled();
  });

  it('should rollback transaction and throw error when Municipality is not found', async () => {
    const mockDataSource = {
      dataValues: {
        id: 'datasource-id',
        name: 'Test DataSource',
      },
    };
    (DataSource.findByPk as any).mockResolvedValue(mockDataSource);
    (Municipality.findByPk as any).mockResolvedValue(null);

    await expect(createDataLayerService(mockBody, mockUserId)).rejects.toThrow(
      'Municipality not found'
    );

    expect(DataSource.findByPk).toHaveBeenCalledWith('datasource-id');
    expect(Municipality.findByPk).toHaveBeenCalledWith('municipality-id');
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
    expect(DatalayerScope.create).not.toHaveBeenCalled();
    expect(DataLayer.create).not.toHaveBeenCalled();
  });

  it('should rollback transaction when DatalayerScope.create fails', async () => {
    const mockDataSource = {
      dataValues: {
        id: 'datasource-id',
        name: 'Test DataSource',
      },
    };
    const mockMunicipality = {
      dataValues: {
        id: 'municipality-id',
        name: 'Test Municipality',
      },
    };

    (DataSource.findByPk as any).mockResolvedValue(mockDataSource);
    (Municipality.findByPk as any).mockResolvedValue(mockMunicipality);
    (DatalayerScope.create as any).mockRejectedValue(
      new Error('Scope creation failed')
    );

    await expect(createDataLayerService(mockBody, mockUserId)).rejects.toThrow(
      'Scope creation failed'
    );

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should rollback transaction when DataLayer.create fails', async () => {
    const mockDataSource = {
      dataValues: {
        id: 'datasource-id',
        name: 'Test DataSource',
      },
    };
    const mockMunicipality = {
      dataValues: {
        id: 'municipality-id',
        name: 'Test Municipality',
      },
    };
    const mockScope = {
      dataValues: { id: 'scope-id' },
    };

    (DataSource.findByPk as any).mockResolvedValue(mockDataSource);
    (Municipality.findByPk as any).mockResolvedValue(mockMunicipality);
    (DatalayerScope.create as any).mockResolvedValue(mockScope);
    (DataLayer.create as any).mockRejectedValue(
      new Error('DataLayer creation failed')
    );

    await expect(createDataLayerService(mockBody, mockUserId)).rejects.toThrow(
      'DataLayer creation failed'
    );

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should rollback transaction when createAssetHandler fails', async () => {
    const mockDataSource = {
      dataValues: {
        id: 'datasource-id',
        name: 'Test DataSource',
      },
    };
    const mockMunicipality = {
      dataValues: {
        id: 'municipality-id',
        name: 'Test Municipality',
      },
    };
    const mockScope = {
      dataValues: { id: 'scope-id' },
    };
    const mockDataLayer = {
      dataValues: {
        id: 'layer-id',
        name: 'Test Layer',
        datasource_id: 'datasource-id',
        owner_id: 'user-123',
        scope_id: 'scope-id',
        type: 'BASE',
        configuration: { key: 'value' },
      },
    };

    (DataSource.findByPk as any).mockResolvedValue(mockDataSource);
    (Municipality.findByPk as any).mockResolvedValue(mockMunicipality);
    (DatalayerScope.create as any).mockResolvedValue(mockScope);
    (DataLayer.create as any).mockResolvedValue(mockDataLayer);
    (createAssetHandler as any).mockRejectedValue(
      new Error('Asset creation failed')
    );

    await expect(createDataLayerService(mockBody, mockUserId)).rejects.toThrow(
      'Asset creation failed'
    );

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should rollback transaction when insertAsset fails', async () => {
    const mockDataSource = {
      dataValues: {
        id: 'datasource-id',
        name: 'Test DataSource',
      },
    };
    const mockMunicipality = {
      dataValues: {
        id: 'municipality-id',
        name: 'Test Municipality',
      },
    };
    const mockScope = {
      dataValues: { id: 'scope-id' },
    };
    const mockDataLayer = {
      dataValues: {
        id: 'layer-id',
        name: 'Test Layer',
        datasource_id: 'datasource-id',
        owner_id: 'user-123',
        scope_id: 'scope-id',
        type: 'BASE',
        configuration: { key: 'value' },
      },
    };
    const mockAssetBody = { asset: 'data' };

    (DataSource.findByPk as any).mockResolvedValue(mockDataSource);
    (Municipality.findByPk as any).mockResolvedValue(mockMunicipality);
    (DatalayerScope.create as any).mockResolvedValue(mockScope);
    (DataLayer.create as any).mockResolvedValue(mockDataLayer);
    (createAssetHandler as any).mockResolvedValue(mockAssetBody);
    (insertAsset as any).mockRejectedValue(new Error('Insert asset failed'));

    await expect(createDataLayerService(mockBody, mockUserId)).rejects.toThrow(
      'Insert asset failed'
    );

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });
});

describe('getDataLayerByIdService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should throw error if dataLayerId is not provided', async () => {
    await expect(getDataLayerByIdService('')).rejects.toThrow(
      'dataLayerId is required'
    );

    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(toDataLayerResponse).not.toHaveBeenCalled();
  });

  it('should throw error if dataLayerId is null', async () => {
    await expect(getDataLayerByIdService(null as any)).rejects.toThrow(
      'dataLayerId is required'
    );

    expect(DataLayer.findByPk).not.toHaveBeenCalled();
  });

  it('should throw error if dataLayerId is undefined', async () => {
    await expect(getDataLayerByIdService(undefined as any)).rejects.toThrow(
      'dataLayerId is required'
    );

    expect(DataLayer.findByPk).not.toHaveBeenCalled();
  });

  it('should return null if data layer not found', async () => {
    const dataLayerId = 'non-existent-id';

    (DataLayer.findByPk as any).mockResolvedValue(null);

    const result = await getDataLayerByIdService(dataLayerId);

    expect(DataLayer.findByPk).toHaveBeenCalledWith(dataLayerId, {
      include: [
        {
          model: DatalayerScope,
          as: 'scope',
          include: [
            {
              model: Municipality,
              as: 'municipality',
            },
          ],
        },
        {
          model: DataSource,
          as: 'datasource',
        },
      ],
    });
    expect(result).toBeNull();
    expect(toDataLayerResponse).not.toHaveBeenCalled();
  });

  it('should return mapped data layer when found', async () => {
    const dataLayerId = 'layer-123';
    const mockDataLayer = {
      id: 'layer-123',
      name: 'Test Layer',
      datasource_id: 'datasource-id',
      owner_id: 'owner-id',
      scope_id: 'scope-id',
      type: 'BASE',
      configuration: { key: 'value' },
      scope: {
        id: 'scope-id',
        scope_type: 'UNIVERSAL',
        municipality: null,
      },
      datasource: null,
    };
    const mockMappedResponse = {
      id: 'layer-123',
      name: 'Test Layer',
      dataSource: 'datasource-id',
      owner: 'owner-id',
      type: 'BASE',
      configuration: { key: 'value' },
      scope: {
        type: 'UNIVERSAL',
        municipality: null,
      },
      datasource: null,
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (toDataLayerResponse as any).mockReturnValue(mockMappedResponse);

    const result = await getDataLayerByIdService(dataLayerId);

    expect(DataLayer.findByPk).toHaveBeenCalledWith(dataLayerId, {
      include: [
        {
          model: DatalayerScope,
          as: 'scope',
          include: [
            {
              model: Municipality,
              as: 'municipality',
            },
          ],
        },
        {
          model: DataSource,
          as: 'datasource',
        },
      ],
    });
    expect(toDataLayerResponse).toHaveBeenCalledWith(
      mockDataLayer,
      mockDataLayer.scope,
      null,
      null
    );
    expect(result).toBe(mockMappedResponse);
  });

  it('should handle database error gracefully', async () => {
    const dataLayerId = 'layer-123';
    const dbError = new Error('Database connection failed');

    (DataLayer.findByPk as any).mockRejectedValue(dbError);

    await expect(getDataLayerByIdService(dataLayerId)).rejects.toThrow(
      'Database connection failed'
    );

    expect(DataLayer.findByPk).toHaveBeenCalledWith(dataLayerId, {
      include: [
        {
          model: DatalayerScope,
          as: 'scope',
          include: [
            {
              model: Municipality,
              as: 'municipality',
            },
          ],
        },
        {
          model: DataSource,
          as: 'datasource',
        },
      ],
    });
    expect(toDataLayerResponse).not.toHaveBeenCalled();
  });

  it('should handle toDataLayerResponse error', async () => {
    const dataLayerId = 'layer-123';
    const mockDataLayer = {
      id: 'layer-123',
      name: 'Test Layer',
      datasource: null,
      scope: {
        id: 'scope-id',
        scope_type: 'UNIVERSAL',
        municipality: null,
      },
    };
    const mapperError = new Error('Mapper failed');

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (toDataLayerResponse as any).mockImplementation(() => {
      throw mapperError;
    });

    await expect(getDataLayerByIdService(dataLayerId)).rejects.toThrow(
      'Mapper failed'
    );

    expect(DataLayer.findByPk).toHaveBeenCalledWith(dataLayerId, {
      include: [
        {
          model: DatalayerScope,
          as: 'scope',
          include: [
            {
              model: Municipality,
              as: 'municipality',
            },
          ],
        },
        {
          model: DataSource,
          as: 'datasource',
        },
      ],
    });
    expect(toDataLayerResponse).toHaveBeenCalledWith(
      mockDataLayer,
      mockDataLayer.scope,
      null,
      null
    );
  });

  it('should handle data layer without scope gracefully', async () => {
    const dataLayerId = 'layer-without-scope';
    const mockScope = {
      id: 'scope-001',
      municipality: null,
    };
    const mockDataLayer = {
      id: 'layer-without-scope',
      name: 'Layer Without Scope',
      datasource_id: 'datasource-id',
      owner_id: 'owner-id',
      scope_id: null,
      type: 'BASE',
      configuration: {},
      scope: mockScope,
      datasource: null,
    };
    const mockMappedResponse = {
      id: 'layer-without-scope',
      name: 'Layer Without Scope',
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (toDataLayerResponse as any).mockReturnValue(mockMappedResponse);

    const result = await getDataLayerByIdService(dataLayerId);

    expect(toDataLayerResponse).toHaveBeenCalledWith(
      mockDataLayer,
      mockScope,
      null,
      null
    );
    expect(result).toBe(mockMappedResponse);
  });
});

describe('listDataLayersService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return empty array when no data layers found', async () => {
    const filters = { name: 'test' };
    const mockFilter = { name: { [Op.like]: '%test%' } };

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAll as any).mockResolvedValue([]);

    const result = await listDataLayersService(filters);

    expect(buildQuery).toHaveBeenCalledWith(filters, DataLayer);
    expect(DataLayer.findAll).toHaveBeenCalledWith({
      where: mockFilter,
      include: [
        {
          model: DatalayerScope,
          as: 'scope',
          include: [
            {
              model: Municipality,
              as: 'municipality',
            },
          ],
        },
        {
          model: DataSource,
          as: 'datasource',
        },
      ],
    });
    expect(result).toEqual([]);
  });

  it('should return empty array when dataLayers is null', async () => {
    const filters = {};
    const mockFilter = {};

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAll as any).mockResolvedValue(null);

    const result = await listDataLayersService(filters);

    expect(result).toEqual([]);
  });

  it('should return mapped data layers when found', async () => {
    const filters = { type: 'BASE' };
    const mockFilter = { type: 'BASE' };
    const mockDataLayers = [
      {
        id: 'layer-1',
        name: 'Layer 1',
        datasource_id: 'datasource-1',
        owner_id: 'owner-1',
        type: 'BASE',
        configuration: { key: 'value1' },
        scope: {
          id: 'scope-1',
          scope_type: 'UNIVERSAL',
          municipality: {
            id: 'mun-001',
            name: 'municipality-1',
          },
        },
        datasource: null,
      },
      {
        id: 'layer-2',
        name: 'Layer 2',
        datasource_id: 'datasource-2',
        owner_id: 'owner-2',
        type: 'BASE',
        configuration: { key: 'value2' },
        scope: {
          id: 'scope-2',
          scope_type: 'REGIONAL',
          municipality: {
            id: 'mun-002',
            name: 'municipality-2',
          },
        },
        datasource: null,
      },
    ];
    const mockMappedResponses = [
      {
        id: 'layer-1',
        name: 'Layer 1',
        dataSource: 'datasource-1',
        owner: 'owner-1',
        type: 'BASE',
        configuration: { key: 'value1' },
        scope: {
          type: 'UNIVERSAL',
          municipality: 'municipality-1',
        },
      },
      {
        id: 'layer-2',
        name: 'Layer 2',
        dataSource: 'datasource-2',
        owner: 'owner-2',
        type: 'BASE',
        configuration: { key: 'value2' },
        scope: {
          type: 'REGIONAL',
          municipality: 'municipality-2',
        },
      },
    ];

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAll as any).mockResolvedValue(mockDataLayers);
    (toDataLayerResponse as any)
      .mockReturnValueOnce(mockMappedResponses[0])
      .mockReturnValueOnce(mockMappedResponses[1]);

    const result = await listDataLayersService(filters);

    expect(buildQuery).toHaveBeenCalledWith(filters, DataLayer);
    expect(DataLayer.findAll).toHaveBeenCalledWith({
      where: mockFilter,
      include: [
        {
          model: DatalayerScope,
          as: 'scope',
          include: [
            {
              model: Municipality,
              as: 'municipality',
            },
          ],
        },
        {
          model: DataSource,
          as: 'datasource',
        },
      ],
    });
    expect(toDataLayerResponse).toHaveBeenCalledTimes(2);
    expect(toDataLayerResponse).toHaveBeenNthCalledWith(
      1,
      mockDataLayers[0],
      mockDataLayers[0].scope,
      null,
      mockDataLayers[0].scope.municipality
    );
    expect(toDataLayerResponse).toHaveBeenNthCalledWith(
      2,
      mockDataLayers[1],
      mockDataLayers[1].scope,
      null,
      mockDataLayers[1].scope.municipality
    );
    expect(result).toEqual(mockMappedResponses);
  });

  it('should handle complex filters', async () => {
    const complexFilters = [
      { field: 'name', operator: 'contains', value: 'test' },
      { field: 'type', operator: 'equals', value: 'BASE' },
      { field: 'owner', operator: 'in', value: ['user1', 'user2'] },
    ];
    const mockFilter = {
      name: { [Op.like]: '%test%' },
      type: 'BASE',
      owner_id: { [Op.in]: ['user1', 'user2'] },
    };
    const mockDataLayers = [
      {
        id: 'complex-layer',
        name: 'Complex Test Layer',
        type: 'BASE',
        owner_id: 'user1',
        scope: { id: 'scope-1' },
        datasource: { id: 'datasource-1' },
      },
    ];
    const mockMappedResponse = [
      { id: 'complex-layer', name: 'Complex Test Layer' },
    ];

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAll as any).mockResolvedValue(mockDataLayers);
    (toDataLayerResponse as any).mockReturnValue(mockMappedResponse[0]);

    const result = await listDataLayersService(complexFilters);

    expect(buildQuery).toHaveBeenCalledWith(complexFilters, DataLayer);
    expect(result).toEqual(mockMappedResponse);
  });

  it('should handle empty filters', async () => {
    const filters = null;
    const mockFilter = {};
    const mockDataLayers = [
      {
        id: 'layer-1',
        name: 'All Layers',
        scope: { id: 'scope-1' },
        datasource: { id: 'datasource-1' },
      },
    ];

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAll as any).mockResolvedValue(mockDataLayers);
    (toDataLayerResponse as any).mockReturnValue(mockDataLayers[0]);

    const result = await listDataLayersService(filters);

    expect(buildQuery).toHaveBeenCalledWith(filters, DataLayer);
    expect(DataLayer.findAll).toHaveBeenCalledWith({
      where: mockFilter,
      include: [
        {
          model: DatalayerScope,
          as: 'scope',
          include: [
            {
              model: Municipality,
              as: 'municipality',
            },
          ],
        },
        {
          model: DataSource,
          as: 'datasource',
        },
      ],
    });
    expect(result).toEqual([mockDataLayers[0]]);
  });

  it('should handle database error gracefully', async () => {
    const filters = { name: 'test' };
    const mockFilter = { name: { [Op.like]: '%test%' } };
    const dbError = new Error('Database connection failed');

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAll as any).mockRejectedValue(dbError);

    await expect(listDataLayersService(filters)).rejects.toThrow(
      'Database connection failed'
    );

    expect(buildQuery).toHaveBeenCalledWith(filters, DataLayer);
    expect(DataLayer.findAll).toHaveBeenCalledWith({
      where: mockFilter,
      include: [
        {
          model: DatalayerScope,
          as: 'scope',
          include: [
            {
              model: Municipality,
              as: 'municipality',
            },
          ],
        },
        {
          model: DataSource,
          as: 'datasource',
        },
      ],
    });
    expect(toDataLayerResponse).not.toHaveBeenCalled();
  });

  it('should handle buildQuery error', async () => {
    const filters = { invalid: 'filter' };
    const buildQueryError = new Error('Invalid filter format');

    (buildQuery as any).mockImplementation(() => {
      throw buildQueryError;
    });

    await expect(listDataLayersService(filters)).rejects.toThrow(
      'Invalid filter format'
    );

    expect(buildQuery).toHaveBeenCalledWith(filters, DataLayer);
    expect(DataLayer.findAll).not.toHaveBeenCalled();
  });

  it('should handle toDataLayerListResponse error', async () => {
    const filters = { name: 'test' };
    const mockFilter = { name: { [Op.like]: '%test%' } };
    const mockDataLayers = [
      {
        id: 'layer-1',
        name: 'Test Layer',
        scope: { id: 'scope-1', municipality: { id: 'mun-001' } },
        datasource: { id: 'datasource-1' },
      },
    ];
    const mapperError = new Error('Mapper failed');

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAll as any).mockResolvedValue(mockDataLayers);
    (toDataLayerResponse as any).mockImplementation(() => {
      throw mapperError;
    });

    await expect(listDataLayersService(filters)).rejects.toThrow(
      'Mapper failed'
    );

    expect(DataLayer.findAll).toHaveBeenCalled();
    expect(toDataLayerResponse).toHaveBeenCalledWith(
      mockDataLayers[0],
      mockDataLayers[0].scope,
      mockDataLayers[0].datasource,
      mockDataLayers[0].scope.municipality
    );
  });

  it('should handle data layers without scope', async () => {
    const filters = {};
    const mockFilter = {};
    const mockDataLayers = [
      {
        id: 'layer-without-scope',
        name: 'Layer Without Scope',
        scope: { municipality: null },
        datasource: null,
      },
    ];
    const mockMappedResponse = {
      id: 'layer-without-scope',
      name: 'Layer Without Scope',
    };

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAll as any).mockResolvedValue(mockDataLayers);
    (toDataLayerResponse as any).mockReturnValue(mockMappedResponse);

    const result = await listDataLayersService(filters);

    expect(toDataLayerResponse).toHaveBeenCalledWith(
      mockDataLayers[0],
      mockDataLayers[0].scope,
      null,
      null
    );
    expect(result).toEqual([mockMappedResponse]);
  });

  it('should handle large number of data layers', async () => {
    const filters = {};
    const mockFilter = {};
    const mockDataLayers = Array.from({ length: 100 }, (_, i) => ({
      id: `layer-${i}`,
      name: `Layer ${i}`,
      scope: { id: `scope-${i}` },
    }));
    const mockMappedResponses = mockDataLayers.map((layer) => ({
      id: layer.id,
      name: layer.name,
    }));

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAll as any).mockResolvedValue(mockDataLayers);
    mockMappedResponses.forEach((response) => {
      (toDataLayerResponse as any).mockReturnValueOnce(response);
    });

    const result = await listDataLayersService(filters);

    expect(toDataLayerResponse).toHaveBeenCalledTimes(100);
    expect(result).toHaveLength(100);
    expect(result).toEqual(mockMappedResponses);
  });

  it('should handle mixed data layers with and without scope', async () => {
    const filters = {};
    const mockFilter = {};
    const mockDataLayers = [
      {
        id: 'layer-1',
        name: 'Layer With Scope',
        scope: { id: 'scope-1', scope_type: 'UNIVERSAL', municipality: null },
        datasource: null,
      },
      {
        id: 'layer-2',
        name: 'Layer Without Scope',
        scope: { municipality: null },
        datasource: null,
      },
      {
        id: 'layer-3',
        name: 'Another Layer With Scope',
        scope: { id: 'scope-3', scope_type: 'REGIONAL', municipality: null },
        datasource: null,
      },
    ];

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAll as any).mockResolvedValue(mockDataLayers);
    (toDataLayerResponse as any)
      .mockReturnValueOnce({ id: 'layer-1', name: 'Layer With Scope' })
      .mockReturnValueOnce({ id: 'layer-2', name: 'Layer Without Scope' })
      .mockReturnValueOnce({ id: 'layer-3', name: 'Another Layer With Scope' });

    const result = await listDataLayersService(filters);

    expect(toDataLayerResponse).toHaveBeenNthCalledWith(
      1,
      mockDataLayers[0],
      mockDataLayers[0].scope,
      null,
      null
    );
    expect(toDataLayerResponse).toHaveBeenNthCalledWith(
      2,
      mockDataLayers[1],
      mockDataLayers[1].scope,
      null,
      null
    );
    expect(toDataLayerResponse).toHaveBeenNthCalledWith(
      3,
      mockDataLayers[2],
      mockDataLayers[2].scope,
      null,
      null
    );
    expect(result).toHaveLength(3);
  });
});

describe('deleteDataLayerService', () => {
  let mockTransaction: any;
  let mockUserId: string;
  let mockDataLayerId: string;

  beforeEach(() => {
    mockUserId = 'user-123';
    mockDataLayerId = 'layer-123';

    vi.clearAllMocks();

    mockTransaction = {
      commit: vi.fn(),
      rollback: vi.fn(),
    };

    (DataLayer.sequelize!.transaction as any).mockResolvedValue(
      mockTransaction
    );
  });

  it('should delete data layer successfully', async () => {
    const mockScope = {
      id: 'scope-123',
      destroy: vi.fn().mockResolvedValue(undefined),
    };
    const mockDataLayer = {
      id: 'layer-123',
      scope_id: 'scope-123',
      scope: mockScope,
      destroy: vi.fn().mockResolvedValue(undefined),
    };
    const mockAssetsData = {
      assetId: 'asset-123',
      assetChange: { change: 'delete' },
      assetLineage: { lineage: 'data' },
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (deleteAssetHandler as any).mockResolvedValue(mockAssetsData);
    (updateAssetWithLineage as any).mockResolvedValue(undefined);

    const result = await deleteDataLayerService(mockDataLayerId, mockUserId);

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId, {
      include: [{ model: DatalayerScope, as: 'scope' }],
    });
    expect(mockDataLayer.destroy).toHaveBeenCalledWith({
      transaction: mockTransaction,
    });
    expect(mockScope.destroy).toHaveBeenCalledWith({
      transaction: mockTransaction,
    });
    expect(deleteAssetHandler).toHaveBeenCalledWith(
      mockDataLayerId,
      mockUserId
    );
    expect(updateAssetWithLineage).toHaveBeenCalledWith(
      mockAssetsData.assetId,
      mockAssetsData.assetChange,
      mockAssetsData.assetLineage,
      mockTransaction
    );
    expect(mockTransaction.commit).toHaveBeenCalledOnce();
    expect(mockTransaction.rollback).not.toHaveBeenCalled();
    expect(result).toBe(true);
  });

  it('should throw error if dataLayerId is not provided', async () => {
    await expect(deleteDataLayerService('', mockUserId)).rejects.toThrow(
      'dataLayerId is required'
    );

    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(DataLayer.sequelize!.transaction).not.toHaveBeenCalled();
  });

  it('should throw error if dataLayerId is null', async () => {
    await expect(
      deleteDataLayerService(null as any, mockUserId)
    ).rejects.toThrow('dataLayerId is required');

    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(DataLayer.sequelize!.transaction).not.toHaveBeenCalled();
  });

  it('should throw error if dataLayerId is undefined', async () => {
    await expect(
      deleteDataLayerService(undefined as any, mockUserId)
    ).rejects.toThrow('dataLayerId is required');

    expect(DataLayer.findByPk).not.toHaveBeenCalled();
    expect(DataLayer.sequelize!.transaction).not.toHaveBeenCalled();
  });

  it('should handle transaction creation failure', async () => {
    const transactionError = new Error('Transaction creation failed');
    (DataLayer.sequelize!.transaction as any).mockRejectedValue(
      transactionError
    );

    await expect(
      deleteDataLayerService(mockDataLayerId, mockUserId)
    ).rejects.toThrow('Transaction creation failed');

    expect(DataLayer.findByPk).not.toHaveBeenCalled();
  });

  it('should handle data layer destroy failure and rollback', async () => {
    const mockScope = {
      id: 'scope-123',
      destroy: vi.fn().mockResolvedValue(undefined),
    };
    const mockDataLayer = {
      id: 'layer-123',
      scope: mockScope,
      destroy: vi.fn().mockRejectedValue(new Error('Destroy failed')),
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);

    await expect(
      deleteDataLayerService(mockDataLayerId, mockUserId)
    ).rejects.toThrow('Failed to delete data layer: Destroy failed');

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
    expect(mockScope.destroy).not.toHaveBeenCalled();
    expect(deleteAssetHandler).not.toHaveBeenCalled();
  });

  it('should handle scope destroy failure and rollback', async () => {
    const mockScope = {
      id: 'scope-123',
      destroy: vi.fn().mockRejectedValue(new Error('Scope destroy failed')),
    };
    const mockDataLayer = {
      id: 'layer-123',
      scope: mockScope,
      destroy: vi.fn().mockResolvedValue(undefined),
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);

    await expect(
      deleteDataLayerService(mockDataLayerId, mockUserId)
    ).rejects.toThrow('Failed to delete data layer: Scope destroy failed');

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
    expect(deleteAssetHandler).not.toHaveBeenCalled();
  });

  it('should handle deleteAssetHandler failure and rollback', async () => {
    const mockScope = {
      id: 'scope-123',
      destroy: vi.fn().mockResolvedValue(undefined),
    };
    const mockDataLayer = {
      id: 'layer-123',
      scope: mockScope,
      destroy: vi.fn().mockResolvedValue(undefined),
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (deleteAssetHandler as any).mockRejectedValue(
      new Error('Asset handler failed')
    );

    await expect(
      deleteDataLayerService(mockDataLayerId, mockUserId)
    ).rejects.toThrow('Failed to delete data layer: Asset handler failed');

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should handle updateAssetWithLineage failure and rollback', async () => {
    const mockScope = {
      id: 'scope-123',
      destroy: vi.fn().mockResolvedValue(undefined),
    };
    const mockDataLayer = {
      id: 'layer-123',
      scope: mockScope,
      destroy: vi.fn().mockResolvedValue(undefined),
    };
    const mockAssetsData = {
      assetId: 'asset-123',
      assetChange: { change: 'delete' },
      assetLineage: { lineage: 'data' },
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (deleteAssetHandler as any).mockResolvedValue(mockAssetsData);
    (updateAssetWithLineage as any).mockRejectedValue(
      new Error('Asset lineage update failed')
    );

    await expect(
      deleteDataLayerService(mockDataLayerId, mockUserId)
    ).rejects.toThrow(
      'Failed to delete data layer: Asset lineage update failed'
    );

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should handle data layer without scope', async () => {
    const mockDataLayer = {
      id: 'layer-123',
      scope: null,
      destroy: vi.fn().mockResolvedValue(undefined),
    };
    const mockAssetsData = {
      assetId: 'asset-123',
      assetChange: { change: 'delete' },
      assetLineage: { lineage: 'data' },
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (deleteAssetHandler as any).mockResolvedValue(mockAssetsData);
    (updateAssetWithLineage as any).mockResolvedValue(undefined);

    const result = await deleteDataLayerService(mockDataLayerId, mockUserId);

    expect(mockDataLayer.destroy).toHaveBeenCalledWith({
      transaction: mockTransaction,
    });
    expect(deleteAssetHandler).toHaveBeenCalledWith(
      mockDataLayerId,
      mockUserId
    );
    expect(updateAssetWithLineage).toHaveBeenCalledWith(
      mockAssetsData.assetId,
      mockAssetsData.assetChange,
      mockAssetsData.assetLineage,
      mockTransaction
    );
    expect(mockTransaction.commit).toHaveBeenCalledOnce();
    expect(mockTransaction.rollback).not.toHaveBeenCalled();
    expect(result).toBe(true);
  });

  it('should handle database error gracefully', async () => {
    const dbError = new Error('Database connection failed');
    (DataLayer.findByPk as any).mockRejectedValue(dbError);

    await expect(
      deleteDataLayerService(mockDataLayerId, mockUserId)
    ).rejects.toThrow(
      'Failed to delete data layer: Database connection failed'
    );

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });
});

describe('buildUpdateData', () => {
  it('should build update data with all fields', () => {
    const body = {
      name: 'Test Layer',
      dataSource: 'datasource-456',
      scope: {
        type: DataLayerScopeType.UNIVERSAL,
        municipality: 'municipality-123',
      },
      type: DataLayerType.BASE,
      configuration: { key: 'value' },
    };

    const result = buildUpdateData(body);

    expect(result).toEqual({
      name: 'Test Layer',
      datasource_id: 'datasource-456',
      type: DataLayerType.BASE,
      configuration: { key: 'value' },
    });
  });

  it('should ignore empty string fields', () => {
    const body = {
      name: '',
      dataSource: '',
      scope: {
        type: DataLayerScopeType.UNIVERSAL,
        municipality: 'municipality-123',
      },
      type: DataLayerType.BASE,
      configuration: { key: 'value' },
    };

    const result = buildUpdateData(body);

    expect(result).toEqual({
      type: DataLayerType.BASE,
      configuration: { key: 'value' },
    });
  });

  it('should handle falsy but valid values', () => {
    const body = {
      name: 'Zero Layer',
      dataSource: 'datasource-000',
      scope: {
        type: DataLayerScopeType.UNIVERSAL,
        municipality: 'municipality-123',
      },
      type: DataLayerType.BASE,
      configuration: {
        opacity: '0',
        enabled: 'false',
        count: '0',
      },
    };

    const result = buildUpdateData(body);

    expect(result).toEqual({
      name: 'Zero Layer',
      datasource_id: 'datasource-000',
      type: DataLayerType.BASE,
      configuration: {
        opacity: '0',
        enabled: 'false',
        count: '0',
      },
    });
  });
});

describe('deleteDataLayerService - Additional Coverage', () => {
  let mockTransaction: any;
  let mockUserId: string;
  let mockDataLayerId: string;

  beforeEach(() => {
    mockUserId = 'user-123';
    mockDataLayerId = 'layer-123';

    vi.clearAllMocks();

    mockTransaction = {
      commit: vi.fn(),
      rollback: vi.fn(),
    };

    (DataLayer.sequelize!.transaction as any).mockResolvedValue(
      mockTransaction
    );
  });

  it('should throw error when DataLayer is not found', async () => {
    (DataLayer.findByPk as any).mockResolvedValue(null);

    await expect(
      deleteDataLayerService(mockDataLayerId, mockUserId)
    ).rejects.toThrow('Failed to delete data layer: DataLayer not found');

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId, {
      include: [{ model: DatalayerScope, as: 'scope' }],
    });
    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });
});

describe('getDataLayerByNameService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should throw error if name is not provided', async () => {
    await expect(getDataLayerByNameService('')).rejects.toThrow(
      'Name is required'
    );

    expect(DataLayer.findOne).not.toHaveBeenCalled();
  });

  it('should throw error if name is null', async () => {
    await expect(getDataLayerByNameService(null as any)).rejects.toThrow(
      'Name is required'
    );

    expect(DataLayer.findOne).not.toHaveBeenCalled();
  });

  it('should throw error if name is undefined', async () => {
    await expect(getDataLayerByNameService(undefined as any)).rejects.toThrow(
      'Name is required'
    );

    expect(DataLayer.findOne).not.toHaveBeenCalled();
  });

  it('should return null if data layer not found by name', async () => {
    const name = 'Non-existent Layer';

    (DataLayer.findOne as any).mockResolvedValue(null);

    const result = await getDataLayerByNameService(name);

    expect(DataLayer.findOne).toHaveBeenCalledWith({
      where: expect.any(Object),
    });
    expect(result).toBeNull();
  });

  it('should return data layer when found by name', async () => {
    const name = 'Test Layer';
    const mockDataLayer = {
      id: 'layer-123',
      name: 'Test Layer',
      datasource_id: 'datasource-id',
      owner_id: 'owner-id',
      type: 'BASE',
      configuration: { key: 'value' },
    };

    (DataLayer.findOne as any).mockResolvedValue(mockDataLayer);

    const result = await getDataLayerByNameService(name);

    expect(DataLayer.findOne).toHaveBeenCalledWith({
      where: expect.any(Object),
    });
    expect(result).toBe(mockDataLayer);
  });

  it('should handle database error gracefully', async () => {
    const name = 'Test Layer';
    const dbError = new Error('Database connection failed');

    (DataLayer.findOne as any).mockRejectedValue(dbError);

    await expect(getDataLayerByNameService(name)).rejects.toThrow(
      'Database connection failed'
    );

    expect(DataLayer.findOne).toHaveBeenCalled();
  });
});

describe('updateDataLayerService', () => {
  let mockTransaction: any;
  let mockUserId: string;
  let mockDataLayerId: string;
  let mockBody: any;

  beforeEach(() => {
    mockUserId = 'user-123';
    mockDataLayerId = 'layer-123';
    mockTransaction = {
      commit: vi.fn(),
      rollback: vi.fn(),
    };

    mockBody = {
      name: 'Updated Layer',
      dataSource: 'updated-datasource-id',
      scope: {
        type: 'UNIVERSAL',
        municipality: 'updated-municipality-id',
      },
      type: 'BASE',
      configuration: { key: 'updated-value' },
    };

    vi.clearAllMocks();
  });

  it('should throw error when DataLayer is not found', async () => {
    (DataLayer.findByPk as any).mockResolvedValue(null);

    await expect(
      updateDataLayerService(
        mockDataLayerId,
        mockBody,
        mockUserId,
        mockTransaction
      )
    ).rejects.toThrow('DataLayer not found');

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId, {
      include: [{ model: DatalayerScope, as: 'scope' }],
    });
  });

  it('should throw error when DataSource is not found', async () => {
    const mockDataLayer = {
      id: 'layer-123',
      name: 'Updated Layer',
      scope_id: 'scope-123',
      update: vi.fn(),
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (DataSource.findByPk as any).mockResolvedValue(null);

    await expect(
      updateDataLayerService(
        mockDataLayerId,
        mockBody,
        mockUserId,
        mockTransaction
      )
    ).rejects.toThrow('Failed to update data layer: DataSource not found');

    expect(DataSource.findByPk).toHaveBeenCalledWith('updated-datasource-id');
  });

  it('should throw error when Municipality is not found', async () => {
    const mockDataLayer = {
      id: 'layer-123',
      name: 'Updated Layer',
      scope_id: 'scope-123',
      update: vi.fn(),
    };
    const mockDataSource = {
      dataValues: {
        id: 'updated-datasource-id',
        name: 'Updated DataSource',
      },
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (DataSource.findByPk as any).mockResolvedValue(mockDataSource);
    (Municipality.findByPk as any).mockResolvedValue(null);

    await expect(
      updateDataLayerService(
        mockDataLayerId,
        mockBody,
        mockUserId,
        mockTransaction
      )
    ).rejects.toThrow('Failed to update data layer: Municipality not found');

    expect(Municipality.findByPk).toHaveBeenCalledWith(
      'updated-municipality-id'
    );
  });

  it('should throw error when municipality is missing for new scope', async () => {
    const bodyWithoutMunicipality = {
      ...mockBody,
      scope: {
        type: 'UNIVERSAL',
        municipality: undefined,
      },
    };
    const mockDataLayer = {
      id: 'layer-123',
      name: 'Updated Layer',
      scope_id: 'old-scope-123',
      update: vi.fn().mockResolvedValue(undefined),
    };
    const mockDataSource = {
      dataValues: {
        id: 'updated-datasource-id',
        name: 'Updated DataSource',
      },
    };
    const mockMunicipality = {
      dataValues: {
        id: 'updated-municipality-id',
        name: 'Updated Municipality',
      },
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (DataSource.findByPk as any).mockResolvedValue(mockDataSource);
    (Municipality.findByPk as any).mockResolvedValue(mockMunicipality);
    (DatalayerScope.findByPk as any).mockResolvedValue(null);

    await expect(
      updateDataLayerService(
        mockDataLayerId,
        bodyWithoutMunicipality,
        mockUserId,
        mockTransaction
      )
    ).rejects.toThrow('Failed to update data layer: Municipality is required');
  });
});
