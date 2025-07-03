import { Op } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { DatalayerScope } from '../../../src/models/dataLayerScope.model';
import { insertAsset } from '../../../src/services/asset.service';
import {
  buildUpdateData,
  createDataLayerService,
  deleteDataLayerService,
  getDataLayerByIdService,
  listDataLayersService,
} from '../../../src/services/dataLayer.service';
import { AssetsType, RelationType } from '../../../src/types/asset.type';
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
  },
}));

vi.mock('../../../src/models/dataLayerScope.model', () => ({
  DatalayerScope: {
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
}));

vi.mock('../../../src/utils/datalayer.mapper', () => ({
  toDataLayerResponse: vi.fn(),
  buildUpdateData: vi.fn(),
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
      owner: 'owner-id',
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
        owner_id: 'owner-id',
        scope_id: 'scope-id',
        type: 'BASE',
        configuration: { key: 'value' },
      },
    };
    (DataLayer.create as any).mockResolvedValue(mockDataLayer);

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
        owner_id: 'owner-id',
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

    expect(toDataLayerResponse).toHaveBeenCalledWith(mockDataLayer, mockScope);

    expect(result).toBe(mockResponse);
  });

  it('should handle scope creation failure and rollback transaction', async () => {
    const scopeError = new Error('Scope creation failed');
    (DatalayerScope.create as any).mockRejectedValue(scopeError);

    await expect(createDataLayerService(mockBody, mockUserId)).rejects.toThrow(
      'Scope creation failed'
    );

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
    expect(DataLayer.create).not.toHaveBeenCalled();
  });

  it('should handle data layer creation failure and rollback transaction', async () => {
    const mockScope = { dataValues: { id: 'scope-id' } };
    (DatalayerScope.create as any).mockResolvedValue(mockScope);

    const layerError = new Error('DataLayer creation failed');
    (DataLayer.create as any).mockRejectedValue(layerError);

    await expect(createDataLayerService(mockBody, mockUserId)).rejects.toThrow(
      'DataLayer creation failed'
    );

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
    expect(createAssetHandler).not.toHaveBeenCalled();
  });

  it('should handle createAssetHandler failure and rollback transaction', async () => {
    const mockScope = { dataValues: { id: 'scope-id' } };
    const mockDataLayer = { dataValues: { id: 'layer-id' } };

    (DatalayerScope.create as any).mockResolvedValue(mockScope);
    (DataLayer.create as any).mockResolvedValue(mockDataLayer);

    const assetError = new Error('Asset handler failed');
    (createAssetHandler as any).mockRejectedValue(assetError);

    await expect(createDataLayerService(mockBody, mockUserId)).rejects.toThrow(
      'Asset handler failed'
    );

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
    expect(insertAsset).not.toHaveBeenCalled();
  });

  it('should handle insertAsset failure and rollback transaction', async () => {
    const mockScope = { dataValues: { id: 'scope-id' } };
    const mockDataLayer = { dataValues: { id: 'layer-id' } };
    const mockAssetBody = { asset: 'data' };

    (DatalayerScope.create as any).mockResolvedValue(mockScope);
    (DataLayer.create as any).mockResolvedValue(mockDataLayer);
    (createAssetHandler as any).mockResolvedValue(mockAssetBody);

    const insertError = new Error('Asset insertion failed');
    (insertAsset as any).mockRejectedValue(insertError);

    await expect(createDataLayerService(mockBody, mockUserId)).rejects.toThrow(
      'Asset insertion failed'
    );

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
  });

  it('should handle transaction commit failure', async () => {
    const mockScope = { dataValues: { id: 'scope-id' } };
    const mockDataLayer = { dataValues: { id: 'layer-id' } };
    const mockAssetBody = { asset: 'data' };

    (DatalayerScope.create as any).mockResolvedValue(mockScope);
    (DataLayer.create as any).mockResolvedValue(mockDataLayer);
    (createAssetHandler as any).mockResolvedValue(mockAssetBody);
    (insertAsset as any).mockResolvedValue(undefined);

    const commitError = new Error('Transaction commit failed');
    mockTransaction.commit.mockRejectedValue(commitError);

    await expect(createDataLayerService(mockBody, mockUserId)).rejects.toThrow(
      'Transaction commit failed'
    );

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
  });

  it('should handle complex body data', async () => {
    const complexBody = {
      name: 'Complex Layer',
      dataSource: 'complex-datasource-id',
      owner: 'complex-owner-id',
      scope: {
        type: 'REGIONAL',
        municipality: 'complex-municipality-id',
      },
      type: 'OVERLAY',
      configuration: {
        style: { color: 'red', opacity: 0.8 },
        metadata: { author: 'test', version: '1.0' },
        nested: { deep: { value: 'test' } },
      },
    };

    const mockScope = { dataValues: { id: 'complex-scope-id' } };
    const mockDataLayer = { dataValues: { id: 'complex-layer-id' } };
    const mockAssetBody = { asset: 'complex-data' };
    const mockResponse = { id: 'complex-layer-id', name: 'Complex Layer' };

    (DatalayerScope.create as any).mockResolvedValue(mockScope);
    (DataLayer.create as any).mockResolvedValue(mockDataLayer);
    (createAssetHandler as any).mockResolvedValue(mockAssetBody);
    (insertAsset as any).mockResolvedValue(undefined);
    (toDataLayerResponse as any).mockReturnValue(mockResponse);

    const result = await createDataLayerService(complexBody, mockUserId);

    expect(DatalayerScope.create).toHaveBeenCalledWith(
      {
        scope_type: 'REGIONAL',
        municipality_id: 'complex-municipality-id',
      },
      { transaction: mockTransaction }
    );

    expect(DataLayer.create).toHaveBeenCalledWith(
      {
        name: 'Complex Layer',
        datasource_id: 'complex-datasource-id',
        owner_id: 'complex-owner-id',
        scope_id: 'complex-scope-id',
        type: 'OVERLAY',
        configuration: complexBody.configuration,
      },
      { transaction: mockTransaction }
    );

    expect(result).toBe(mockResponse);
  });

  it('should handle transaction creation failure', async () => {
    const transactionError = new Error('Transaction creation failed');
    (DataLayer.sequelize!.transaction as any).mockRejectedValue(
      transactionError
    );

    await expect(createDataLayerService(mockBody, mockUserId)).rejects.toThrow(
      'Transaction creation failed'
    );

    expect(DatalayerScope.create).not.toHaveBeenCalled();
  });

  it('should handle toDataLayerResponse failure and rollback transaction', async () => {
    const mockScope = { dataValues: { id: 'scope-id' } };
    const mockDataLayer = { dataValues: { id: 'layer-id' } };
    const mockAssetBody = { asset: 'data' };

    (DatalayerScope.create as any).mockResolvedValue(mockScope);
    (DataLayer.create as any).mockResolvedValue(mockDataLayer);
    (createAssetHandler as any).mockResolvedValue(mockAssetBody);
    (insertAsset as any).mockResolvedValue(undefined);

    const mapperError = new Error('Mapper failed');
    (toDataLayerResponse as any).mockImplementation(() => {
      throw mapperError;
    });

    await expect(createDataLayerService(mockBody, mockUserId)).rejects.toThrow(
      'Mapper failed'
    );

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).toHaveBeenCalledOnce();
  });

  it('should handle rollback failure gracefully', async () => {
    const originalError = new Error('Original error');
    const rollbackError = new Error('Rollback failed');

    (DatalayerScope.create as any).mockRejectedValue(originalError);
    mockTransaction.rollback.mockRejectedValue(rollbackError);

    await expect(createDataLayerService(mockBody, mockUserId)).rejects.toThrow(
      'Rollback failed'
    );

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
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
      include: [{ model: DatalayerScope, as: 'scope' }],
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
        municipality_id: 'municipality-id',
      },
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
        municipality: 'municipality-id',
      },
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (toDataLayerResponse as any).mockReturnValue(mockMappedResponse);

    const result = await getDataLayerByIdService(dataLayerId);

    expect(DataLayer.findByPk).toHaveBeenCalledWith(dataLayerId, {
      include: [{ model: DatalayerScope, as: 'scope' }],
    });
    expect(toDataLayerResponse).toHaveBeenCalledWith(
      mockDataLayer,
      mockDataLayer.scope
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
      include: [{ model: DatalayerScope, as: 'scope' }],
    });
    expect(toDataLayerResponse).not.toHaveBeenCalled();
  });

  it('should handle toDataLayerResponse error', async () => {
    const dataLayerId = 'layer-123';
    const mockDataLayer = {
      id: 'layer-123',
      name: 'Test Layer',
      scope: {
        id: 'scope-id',
        scope_type: 'UNIVERSAL',
        municipality_id: 'municipality-id',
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
      include: [{ model: DatalayerScope, as: 'scope' }],
    });
    expect(toDataLayerResponse).toHaveBeenCalledWith(
      mockDataLayer,
      mockDataLayer.scope
    );
  });

  it('should handle data layer without scope gracefully', async () => {
    const dataLayerId = 'layer-without-scope';
    const mockDataLayer = {
      id: 'layer-without-scope',
      name: 'Layer Without Scope',
      datasource_id: 'datasource-id',
      owner_id: 'owner-id',
      scope_id: null,
      type: 'BASE',
      configuration: {},
      scope: null,
    };
    const mockMappedResponse = {
      id: 'layer-without-scope',
      name: 'Layer Without Scope',
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (toDataLayerResponse as any).mockReturnValue(mockMappedResponse);

    const result = await getDataLayerByIdService(dataLayerId);

    expect(toDataLayerResponse).toHaveBeenCalledWith(mockDataLayer, null);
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
          municipality_id: 'municipality-1',
        },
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
          municipality_id: 'municipality-2',
        },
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
        },
      ],
    });
    expect(toDataLayerResponse).toHaveBeenCalledTimes(2);
    expect(toDataLayerResponse).toHaveBeenNthCalledWith(
      1,
      mockDataLayers[0],
      mockDataLayers[0].scope
    );
    expect(toDataLayerResponse).toHaveBeenNthCalledWith(
      2,
      mockDataLayers[1],
      mockDataLayers[1].scope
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

  it('should handle toDataLayerResponse error', async () => {
    const filters = { name: 'test' };
    const mockFilter = { name: { [Op.like]: '%test%' } };
    const mockDataLayers = [
      {
        id: 'layer-1',
        name: 'Test Layer',
        scope: { id: 'scope-1' },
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
      mockDataLayers[0].scope
    );
  });

  it('should handle data layers without scope', async () => {
    const filters = {};
    const mockFilter = {};
    const mockDataLayers = [
      {
        id: 'layer-without-scope',
        name: 'Layer Without Scope',
        scope: null,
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

    expect(toDataLayerResponse).toHaveBeenCalledWith(mockDataLayers[0], null);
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
        scope: { id: 'scope-1', scope_type: 'UNIVERSAL' },
      },
      {
        id: 'layer-2',
        name: 'Layer Without Scope',
        scope: null,
      },
      {
        id: 'layer-3',
        name: 'Another Layer With Scope',
        scope: { id: 'scope-3', scope_type: 'REGIONAL' },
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
      mockDataLayers[0].scope
    );
    expect(toDataLayerResponse).toHaveBeenNthCalledWith(
      2,
      mockDataLayers[1],
      null
    );
    expect(toDataLayerResponse).toHaveBeenNthCalledWith(
      3,
      mockDataLayers[2],
      mockDataLayers[2].scope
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

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (deleteAssetHandler as any).mockResolvedValue(undefined);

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
      mockUserId,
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

  it('should handle transaction commit failure and rollback', async () => {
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
    (deleteAssetHandler as any).mockResolvedValue(undefined);
    mockTransaction.commit.mockRejectedValue(new Error('Commit failed'));

    await expect(
      deleteDataLayerService(mockDataLayerId, mockUserId)
    ).rejects.toThrow('Failed to delete data layer: Commit failed');

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
  });

  it('should handle data layer without scope', async () => {
    const mockDataLayer = {
      id: 'layer-123',
      scope: null,
      destroy: vi.fn().mockResolvedValue(undefined),
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (deleteAssetHandler as any).mockResolvedValue(undefined);

    await expect(
      deleteDataLayerService(mockDataLayerId, mockUserId)
    ).rejects.toThrow('Failed to delete data layer');

    expect(mockTransaction.rollback).toHaveBeenCalledOnce();
    expect(mockTransaction.commit).not.toHaveBeenCalled();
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
      owner: 'owner-123',
      dataSource: 'datasource-456',
      type: 'BASE',
      configuration: { key: 'value' },
    };

    const result = buildUpdateData(body);

    expect(result).toEqual({
      name: 'Test Layer',
      owner_id: 'owner-123',
      datasource_id: 'datasource-456',
      type: 'BASE',
      configuration: { key: 'value' },
    });
  });

  it('should build update data with only name', () => {
    const body = {
      name: 'Only Name Layer',
    };

    const result = buildUpdateData(body);

    expect(result).toEqual({
      name: 'Only Name Layer',
    });
  });

  it('should build update data with only owner', () => {
    const body = {
      owner: 'owner-789',
    };

    const result = buildUpdateData(body);

    expect(result).toEqual({
      owner_id: 'owner-789',
    });
  });

  it('should build update data with only dataSource', () => {
    const body = {
      dataSource: 'datasource-999',
    };

    const result = buildUpdateData(body);

    expect(result).toEqual({
      datasource_id: 'datasource-999',
    });
  });

  it('should build update data with only type', () => {
    const body = {
      type: 'OVERLAY',
    };

    const result = buildUpdateData(body);

    expect(result).toEqual({
      type: 'OVERLAY',
    });
  });

  it('should build update data with only configuration', () => {
    const body = {
      configuration: { style: 'modern', opacity: 0.8 },
    };

    const result = buildUpdateData(body);

    expect(result).toEqual({
      configuration: { style: 'modern', opacity: 0.8 },
    });
  });

  it('should return empty object when body is empty', () => {
    const body = {};

    const result = buildUpdateData(body);

    expect(result).toEqual({});
  });

  it('should ignore undefined fields', () => {
    const body = {
      name: 'Test Layer',
      owner: undefined,
      dataSource: 'datasource-123',
      type: undefined,
      configuration: { key: 'value' },
    };

    const result = buildUpdateData(body);

    expect(result).toEqual({
      name: 'Test Layer',
      datasource_id: 'datasource-123',
      configuration: { key: 'value' },
    });
  });

  it('should ignore null fields', () => {
    const body = {
      name: null,
      owner: 'owner-456',
      dataSource: null,
      type: 'BASE',
      configuration: null,
    };

    const result = buildUpdateData(body);

    expect(result).toEqual({
      owner_id: 'owner-456',
      type: 'BASE',
    });
  });

  it('should ignore empty string fields', () => {
    const body = {
      name: '',
      owner: 'owner-789',
      dataSource: '',
      type: 'OVERLAY',
      configuration: { key: 'value' },
    };

    const result = buildUpdateData(body);

    expect(result).toEqual({
      owner_id: 'owner-789',
      type: 'OVERLAY',
      configuration: { key: 'value' },
    });
  });

  it('should handle complex configuration object', () => {
    const body = {
      name: 'Complex Layer',
      configuration: {
        style: {
          color: 'red',
          opacity: 0.7,
          weight: 2,
        },
        metadata: {
          author: 'John Doe',
          version: '1.2.0',
          tags: ['important', 'public'],
        },
        nested: {
          deep: {
            value: 'test',
            array: [1, 2, 3],
          },
        },
      },
    };

    const result = buildUpdateData(body);

    expect(result).toEqual({
      name: 'Complex Layer',
      configuration: {
        style: {
          color: 'red',
          opacity: 0.7,
          weight: 2,
        },
        metadata: {
          author: 'John Doe',
          version: '1.2.0',
          tags: ['important', 'public'],
        },
        nested: {
          deep: {
            value: 'test',
            array: [1, 2, 3],
          },
        },
      },
    });
  });

  it('should handle falsy but valid values', () => {
    const body = {
      name: 'Zero Layer',
      owner: 'owner-000',
      dataSource: 'datasource-000',
      type: 'BASE',
      configuration: {
        opacity: 0,
        enabled: false,
        count: 0,
      },
    };

    const result = buildUpdateData(body);

    expect(result).toEqual({
      name: 'Zero Layer',
      owner_id: 'owner-000',
      datasource_id: 'datasource-000',
      type: 'BASE',
      configuration: {
        opacity: 0,
        enabled: false,
        count: 0,
      },
    });
  });

  it('should handle mixed valid and invalid fields', () => {
    const body = {
      name: 'Mixed Layer',
      owner: '',
      dataSource: 'valid-datasource',
      type: null,
      configuration: { valid: 'config' },
      extraField: 'should be ignored',
    };

    const result = buildUpdateData(body);

    expect(result).toEqual({
      name: 'Mixed Layer',
      datasource_id: 'valid-datasource',
      configuration: { valid: 'config' },
    });
  });

  it('should preserve reference types correctly', () => {
    const configObject = { shared: 'reference' };
    const body = {
      name: 'Reference Layer',
      configuration: configObject,
    };

    const result = buildUpdateData(body);

    expect(result.configuration).toBe(configObject);
    expect(result).toEqual({
      name: 'Reference Layer',
      configuration: { shared: 'reference' },
    });
  });
});
