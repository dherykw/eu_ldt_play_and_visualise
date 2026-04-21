// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
import { Op } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { DataSource } from '../../../src/models/dataSource.model';
import { Municipality } from '../../../src/models/municipality.model';
import {
  insertAsset,
  updateAssetWithLineage,
} from '../../../src/services/asset.service';
import {
  buildUpdateData,
  checkDataLayerDependenciesService,
  createDataLayerService,
  deleteDataLayerService,
  getDataLayerByIdService,
  getDataLayerByNameService,
  listDataLayersService,
  updateDataLayerService,
} from '../../../src/services/dataLayer.service';
import {
  analyzeDataLayerDependencies,
  cascadeDeleteDataLayer,
} from '../../../src/services/deleteDependencies/deleteDataLayer.service';
import { listPlotsService } from '../../../src/services/plot.service';
import { AssetsType, RelationType } from '../../../src/types/asset.type';
import { DataLayerType } from '../../../src/types/dataLayer.types';
import {
  createAssetHandler,
  deleteAssetHandler,
  updateAssetHandler,
} from '../../../src/utils/assetHelper';
import { buildQuery } from '../../../src/utils/buildQueryFilter';
import { toDataLayerResponse } from '../../../src/utils/datalayer.mapper';

vi.mock('../../../src/services/plot.service', () => ({
  listPlotsService: vi.fn(),
}));

vi.mock('../../../src/models/dataLayer.model', () => ({
  DataLayer: {
    sequelize: {
      transaction: vi.fn(),
    },
    create: vi.fn(),
    findByPk: vi.fn(),
    findAll: vi.fn(),
    findAndCountAll: vi.fn(),
    findOne: vi.fn(),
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

vi.mock(
  '../../../src/services/deleteDependencies/deleteDataLayer.service',
  () => ({
    analyzeDataLayerDependencies: vi.fn(),
    cascadeDeleteDataLayer: vi.fn(),
  })
);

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
    const mockDataLayer = {
      dataValues: {
        id: 'layer-id',
        name: 'Test Layer',
        datasource_id: 'datasource-id',
        owner_id: 'user-123',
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

    expect(DataLayer.create).toHaveBeenCalledWith(
      {
        name: 'Test Layer',
        datasource_id: 'datasource-id',
        owner_id: 'user-123',
        type: 'BASE',
        configuration: { key: 'value' },
      },
      { transaction: mockTransaction }
    );

    expect(createAssetHandler).toHaveBeenCalledWith(
      mockBody,
      [{ relationName: 'datasource_id', relationType: RelationType.USES }],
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
    expect(DataLayer.create).not.toHaveBeenCalled();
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

    (DataSource.findByPk as any).mockResolvedValue(mockDataSource);
    (Municipality.findByPk as any).mockResolvedValue(mockMunicipality);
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
    const mockDataLayer = {
      dataValues: {
        id: 'layer-id',
        name: 'Test Layer',
        datasource_id: 'datasource-id',
        owner_id: 'user-123',
        type: 'BASE',
        configuration: { key: 'value' },
      },
    };

    (DataSource.findByPk as any).mockResolvedValue(mockDataSource);
    (Municipality.findByPk as any).mockResolvedValue(mockMunicipality);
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
    const mockDataLayer = {
      dataValues: {
        id: 'layer-id',
        name: 'Test Layer',
        datasource_id: 'datasource-id',
        owner_id: 'user-123',
        type: 'BASE',
        configuration: { key: 'value' },
      },
    };
    const mockAssetBody = { asset: 'data' };

    (DataSource.findByPk as any).mockResolvedValue(mockDataSource);
    (Municipality.findByPk as any).mockResolvedValue(mockMunicipality);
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

  it('should throw error if data layer not found', async () => {
    const dataLayerId = 'non-existent-id';

    (DataLayer.findByPk as any).mockResolvedValue(null);

    await expect(getDataLayerByIdService(dataLayerId)).rejects.toThrow(
      'DataLayer not found for the provided dataLayerId'
    );

    expect(DataLayer.findByPk).toHaveBeenCalledWith(dataLayerId, {
      include: [
        {
          model: DataSource,
          as: 'datasource',
        },
      ],
    });
    expect(toDataLayerResponse).not.toHaveBeenCalled();
  });

  it('should return mapped data layer when found', async () => {
    const dataLayerId = 'layer-123';
    const mockDataLayer = {
      id: 'layer-123',
      name: 'Test Layer',
      datasource_id: 'datasource-id',
      owner_id: 'owner-id',
      type: 'BASE',
      configuration: { key: 'value' },
      datasource: null,
    };
    const mockMappedResponse = {
      id: 'layer-123',
      name: 'Test Layer',
      dataSource: 'datasource-id',
      owner: 'owner-id',
      type: 'BASE',
      configuration: { key: 'value' },
      datasource: null,
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (toDataLayerResponse as any).mockReturnValue(mockMappedResponse);

    const result = await getDataLayerByIdService(dataLayerId);

    expect(DataLayer.findByPk).toHaveBeenCalledWith(dataLayerId, {
      include: [
        {
          model: DataSource,
          as: 'datasource',
        },
      ],
    });
    expect(toDataLayerResponse).toHaveBeenCalledWith(mockDataLayer, null);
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
          model: DataSource,
          as: 'datasource',
        },
      ],
    });
    expect(toDataLayerResponse).toHaveBeenCalledWith(mockDataLayer, null);
  });
});

describe('listDataLayersService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (listPlotsService as any).mockResolvedValue([]);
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
          model: DataSource,
          as: 'datasource',
        },
      ],
      order: [['updated_at', 'DESC']],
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
        dataValues: {
          id: 'layer-1',
          name: 'Layer 1',
          datasource_id: 'datasource-1',
          owner_id: 'owner-1',
          type: 'BASE',
          configuration: { key: 'value1' },
        },
        datasource: { id: 'datasource-1', name: 'DataSource 1' },
      },
      {
        dataValues: {
          id: 'layer-2',
          name: 'Layer 2',
          datasource_id: 'datasource-2',
          owner_id: 'owner-2',
          type: 'BASE',
          configuration: { key: 'value2' },
        },
        datasource: { id: 'datasource-2', name: 'DataSource 2' },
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
      },
      {
        id: 'layer-2',
        name: 'Layer 2',
        dataSource: 'datasource-2',
        owner: 'owner-2',
        type: 'BASE',
        configuration: { key: 'value2' },
      },
    ];

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAll as any).mockResolvedValue(mockDataLayers);
    (listPlotsService as any).mockResolvedValue([
      { id: 'plot-1' },
      { id: 'plot-2' },
    ]);
    (toDataLayerResponse as any)
      .mockReturnValueOnce(mockMappedResponses[0])
      .mockReturnValueOnce(mockMappedResponses[1]);

    const result = await listDataLayersService(filters);

    expect(buildQuery).toHaveBeenCalledWith(filters, DataLayer);
    expect(DataLayer.findAll).toHaveBeenCalledWith({
      where: mockFilter,
      include: [
        {
          model: DataSource,
          as: 'datasource',
        },
      ],
      order: [['updated_at', 'DESC']],
    });
    expect(listPlotsService).toHaveBeenCalledTimes(2);
    expect(listPlotsService).toHaveBeenNthCalledWith(1, 'layer-1', []);
    expect(listPlotsService).toHaveBeenNthCalledWith(2, 'layer-2', []);
    expect(toDataLayerResponse).toHaveBeenCalledTimes(2);
    expect(result).toEqual([
      { ...mockMappedResponses[0], plotsCount: 2 },
      { ...mockMappedResponses[1], plotsCount: 2 },
    ]);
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
        dataValues: {
          id: 'complex-layer',
          name: 'Complex Test Layer',
          type: 'BASE',
          owner_id: 'user1',
        },
        datasource: { id: 'datasource-1' },
      },
    ];
    const mockMappedResponse = {
      id: 'complex-layer',
      name: 'Complex Test Layer',
    };

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAll as any).mockResolvedValue(mockDataLayers);
    (listPlotsService as any).mockResolvedValue([]);
    (toDataLayerResponse as any).mockReturnValue(mockMappedResponse);

    const result = await listDataLayersService(complexFilters);

    expect(buildQuery).toHaveBeenCalledWith(complexFilters, DataLayer);
    expect(result).toEqual([{ ...mockMappedResponse, plotsCount: 0 }]);
  });

  it('should handle empty filters', async () => {
    const filters = null;
    const mockFilter = {};
    const mockDataLayers = [
      {
        dataValues: {
          id: 'layer-1',
          name: 'All Layers',
        },
        datasource: { id: 'datasource-1' },
      },
    ];
    const mockMappedResponse = { id: 'layer-1', name: 'All Layers' };

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAll as any).mockResolvedValue(mockDataLayers);
    (listPlotsService as any).mockResolvedValue([{ id: 'plot-1' }]);
    (toDataLayerResponse as any).mockReturnValue(mockMappedResponse);

    const result = await listDataLayersService(filters);

    expect(buildQuery).toHaveBeenCalledWith(filters, DataLayer);
    expect(DataLayer.findAll).toHaveBeenCalledWith({
      where: mockFilter,
      include: [
        {
          model: DataSource,
          as: 'datasource',
        },
      ],
      order: [['updated_at', 'DESC']],
    });
    expect(result).toEqual([{ ...mockMappedResponse, plotsCount: 1 }]);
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
          model: DataSource,
          as: 'datasource',
        },
      ],
      order: [['updated_at', 'DESC']],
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
        dataValues: {
          id: 'layer-1',
          name: 'Test Layer',
        },
        datasource: { id: 'datasource-1' },
      },
    ];
    const mapperError = new Error('Mapper failed');

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAll as any).mockResolvedValue(mockDataLayers);
    (listPlotsService as any).mockResolvedValue([]);
    (toDataLayerResponse as any).mockImplementation(() => {
      throw mapperError;
    });

    await expect(listDataLayersService(filters)).rejects.toThrow(
      'Mapper failed'
    );

    expect(DataLayer.findAll).toHaveBeenCalled();
    expect(toDataLayerResponse).toHaveBeenCalledWith(
      mockDataLayers[0],
      mockDataLayers[0].datasource
    );
  });

  it('should return paginated result when page and pageSize are provided', async () => {
    const filters = {};
    const mockFilter = {};
    const mockDataLayers = [
      {
        dataValues: { id: 'layer-1', name: 'Layer 1' },
        datasource: { id: 'datasource-1', name: 'DataSource 1' },
      },
      {
        dataValues: { id: 'layer-2', name: 'Layer 2' },
        datasource: { id: 'datasource-2', name: 'DataSource 2' },
      },
    ];
    const mockMappedResponses = [
      { id: 'layer-1', name: 'Layer 1' },
      { id: 'layer-2', name: 'Layer 2' },
    ];

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAndCountAll as any).mockResolvedValue({
      rows: mockDataLayers,
      count: 25,
    });
    (listPlotsService as any).mockResolvedValue([{ id: 'plot-1' }]);
    (toDataLayerResponse as any)
      .mockReturnValueOnce(mockMappedResponses[0])
      .mockReturnValueOnce(mockMappedResponses[1]);

    const result = await listDataLayersService(filters, 2, 10);

    expect(buildQuery).toHaveBeenCalledWith(filters, DataLayer);
    expect(DataLayer.findAndCountAll).toHaveBeenCalledWith({
      where: mockFilter,
      include: [{ model: DataSource, as: 'datasource' }],
      order: [['updated_at', 'DESC']],
      limit: 10,
      offset: 10,
    });
    expect(DataLayer.findAll).not.toHaveBeenCalled();
    expect(result).toEqual({
      dataLayers: [
        { ...mockMappedResponses[0], plotsCount: 1 },
        { ...mockMappedResponses[1], plotsCount: 1 },
      ],
      total: 25,
      page: 2,
      pageSize: 10,
    });
  });

  it('should return empty paginated result when no data layers found with pagination', async () => {
    const filters = {};
    const mockFilter = {};

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAndCountAll as any).mockResolvedValue({
      rows: [],
      count: 0,
    });

    const result = await listDataLayersService(filters, 1, 10);

    expect(DataLayer.findAndCountAll).toHaveBeenCalledWith({
      where: mockFilter,
      include: [{ model: DataSource, as: 'datasource' }],
      order: [['updated_at', 'DESC']],
      limit: 10,
      offset: 0,
    });
    expect(result).toEqual({ dataLayers: [], total: 0, page: 1, pageSize: 10 });
    expect(listPlotsService).not.toHaveBeenCalled();
  });

  it('should calculate correct offset for page > 1', async () => {
    const filters = {};
    const mockFilter = {};

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAndCountAll as any).mockResolvedValue({
      rows: [],
      count: 0,
    });

    await listDataLayersService(filters, 3, 5);

    expect(DataLayer.findAndCountAll).toHaveBeenCalledWith(
      expect.objectContaining({ limit: 5, offset: 10 })
    );
  });

  it('should handle findAndCountAll error gracefully', async () => {
    const filters = {};
    const mockFilter = {};
    const dbError = new Error('Database error on findAndCountAll');

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAndCountAll as any).mockRejectedValue(dbError);

    await expect(listDataLayersService(filters, 1, 10)).rejects.toThrow(
      'Database error on findAndCountAll'
    );

    expect(DataLayer.findAll).not.toHaveBeenCalled();
  });

  it('should count plots correctly when listPlotsService returns a paginated object', async () => {
    const filters = {};
    const mockFilter = {};
    const mockDataLayer = {
      dataValues: { id: 'layer-1', name: 'Layer 1' },
      datasource: null,
    };
    const mockMappedResponse = { id: 'layer-1', name: 'Layer 1' };

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAndCountAll as any).mockResolvedValue({
      rows: [mockDataLayer],
      count: 1,
    });
    (listPlotsService as any).mockResolvedValue({
      plots: [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }],
      total: 3,
      page: 1,
      pageSize: 10,
    });
    (toDataLayerResponse as any).mockReturnValue(mockMappedResponse);

    const result = await listDataLayersService(filters, 1, 10);

    expect(result).toEqual({
      dataLayers: [{ ...mockMappedResponse, plotsCount: 3 }],
      total: 1,
      page: 1,
      pageSize: 10,
    });
  });

  it('should handle large number of data layers', async () => {
    const filters = {};
    const mockFilter = {};
    const mockDataLayers = Array.from({ length: 100 }, (_, i) => ({
      dataValues: {
        id: `layer-${i}`,
        name: `Layer ${i}`,
      },
      datasource: null,
    }));
    const mockMappedResponses = mockDataLayers.map((layer) => ({
      id: layer.dataValues.id,
      name: layer.dataValues.name,
    }));

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAll as any).mockResolvedValue(mockDataLayers);
    (listPlotsService as any).mockResolvedValue([]);
    mockMappedResponses.forEach((response) => {
      (toDataLayerResponse as any).mockReturnValueOnce(response);
    });

    const result = await listDataLayersService(filters);

    expect(toDataLayerResponse).toHaveBeenCalledTimes(100);
    expect(listPlotsService).toHaveBeenCalledTimes(100);
    expect(result).toHaveLength(100);
    expect((result as any[])[0]).toHaveProperty('plotsCount', 0);
  });

  it('should return only id and name when select parameter is true', async () => {
    const filters = {};
    const mockFilter = {};
    const mockDataLayers = [
      {
        dataValues: {
          id: 'layer-id-1',
          name: 'Layer One',
        },
      },
      {
        dataValues: {
          id: 'layer-id-2',
          name: 'Layer Two',
        },
      },
    ];

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAll as any).mockResolvedValue(mockDataLayers);

    const result = await listDataLayersService(
      filters,
      undefined,
      undefined,
      true
    );

    expect(DataLayer.findAll).toHaveBeenCalledWith({
      where: mockFilter,
      attributes: ['id', 'name'],
      include: [],
      order: [['updated_at', 'DESC']],
    });
    expect(Array.isArray(result)).toBe(true);
    if (Array.isArray(result)) {
      expect(result).toEqual([
        { id: 'layer-id-1', name: 'Layer One' },
        { id: 'layer-id-2', name: 'Layer Two' },
      ]);
    }
    expect(listPlotsService).not.toHaveBeenCalled();
    expect(toDataLayerResponse).not.toHaveBeenCalled();
  });

  it('should return paginated select response when select=true with pagination', async () => {
    const filters = {};
    const mockFilter = {};
    const mockDataLayers = [
      {
        dataValues: {
          id: 'layer-id-1',
          name: 'Layer One',
        },
      },
      {
        dataValues: {
          id: 'layer-id-2',
          name: 'Layer Two',
        },
      },
    ];

    (buildQuery as any).mockReturnValue(mockFilter);
    (DataLayer.findAndCountAll as any).mockResolvedValue({
      rows: mockDataLayers,
      count: 15,
    });

    const result = await listDataLayersService(filters, 1, 10, true);

    expect(DataLayer.findAndCountAll).toHaveBeenCalledWith({
      where: mockFilter,
      attributes: ['id', 'name'],
      include: [],
      order: [['updated_at', 'DESC']],
      limit: 10,
      offset: 0,
    });
    expect(result).toEqual({
      dataLayers: [
        { id: 'layer-id-1', name: 'Layer One' },
        { id: 'layer-id-2', name: 'Layer Two' },
      ],
      total: 15,
      page: 1,
      pageSize: 10,
    });
    expect(listPlotsService).not.toHaveBeenCalled();
    expect(toDataLayerResponse).not.toHaveBeenCalled();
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

    (analyzeDataLayerDependencies as any).mockResolvedValue(null);
    (cascadeDeleteDataLayer as any).mockResolvedValue(undefined);
  });

  it('should delete data layer successfully', async () => {
    const mockDataLayer = {
      id: 'layer-123',
      dataValues: { id: 'layer-123' },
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

    const result = await deleteDataLayerService(
      mockDataLayerId,
      mockUserId,
      mockTransaction
    );

    expect(mockDataLayer.destroy).toHaveBeenCalledWith({
      transaction: mockTransaction,
    });
    expect(deleteAssetHandler).toHaveBeenCalledWith(
      mockDataLayerId,
      mockUserId,
      mockDataLayer.dataValues,
      [{ relationName: 'datasource_id', relationType: RelationType.USES }]
    );
    expect(updateAssetWithLineage).toHaveBeenCalledWith(
      mockAssetsData.assetId,
      mockAssetsData.assetChange,
      mockAssetsData.assetLineage,
      mockTransaction
    );
    expect(result).toBe(true);
  });

  it('should throw error if dataLayerId is not provided', async () => {
    await expect(
      deleteDataLayerService('', mockUserId, mockTransaction)
    ).rejects.toThrow('dataLayerId is required');

    expect(DataLayer.findByPk).not.toHaveBeenCalled();
  });

  it('should throw error if dataLayerId is null', async () => {
    await expect(
      deleteDataLayerService(null as any, mockUserId, mockTransaction)
    ).rejects.toThrow('dataLayerId is required');

    expect(DataLayer.findByPk).not.toHaveBeenCalled();
  });

  it('should throw error if dataLayerId is undefined', async () => {
    await expect(
      deleteDataLayerService(undefined as any, mockUserId, mockTransaction)
    ).rejects.toThrow('dataLayerId is required');

    expect(DataLayer.findByPk).not.toHaveBeenCalled();
  });

  it('should handle transaction creation failure', async () => {
    const mockDataLayer = {
      id: 'layer-123',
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

    const result = await deleteDataLayerService(
      mockDataLayerId,
      mockUserId,
      mockTransaction
    );

    expect(result).toBe(true);
  });

  it('should handle data layer destroy failure and rollback', async () => {
    const mockDataLayer = {
      id: 'layer-123',
      dataValues: { id: 'layer-123' },
      destroy: vi.fn().mockRejectedValue(new Error('Destroy failed')),
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (deleteAssetHandler as any).mockResolvedValue({ assetId: 'asset-123', assetChange: {}, assetLineage: {} });

    await expect(
      deleteDataLayerService(mockDataLayerId, mockUserId, mockTransaction)
    ).rejects.toThrow('Failed to delete data layer: Destroy failed');

    expect(deleteAssetHandler).toHaveBeenCalled();
  });

  it('should handle deleteAssetHandler failure and rollback', async () => {
    const mockDataLayer = {
      id: 'layer-123',
      destroy: vi.fn().mockResolvedValue(undefined),
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (deleteAssetHandler as any).mockRejectedValue(
      new Error('Asset handler failed')
    );

    await expect(
      deleteDataLayerService(mockDataLayerId, mockUserId, mockTransaction)
    ).rejects.toThrow('Failed to delete data layer: Asset handler failed');
  });

  it('should handle updateAssetWithLineage failure and rollback', async () => {
    const mockDataLayer = {
      id: 'layer-123',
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
      deleteDataLayerService(mockDataLayerId, mockUserId, mockTransaction)
    ).rejects.toThrow(
      'Failed to delete data layer: Asset lineage update failed'
    );
  });

  it('should handle database error gracefully', async () => {
    const dbError = new Error('Database connection failed');
    (DataLayer.findByPk as any).mockRejectedValue(dbError);

    await expect(
      deleteDataLayerService(mockDataLayerId, mockUserId, mockTransaction)
    ).rejects.toThrow(
      'Failed to delete data layer: Database connection failed'
    );
  });
});

describe('buildUpdateData', () => {
  it('should build update data with all fields', () => {
    const body = {
      name: 'Test Layer',
      dataSource: 'datasource-456',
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
  });

  it('should throw error when DataLayer is not found', async () => {
    (DataLayer.findByPk as any).mockResolvedValue(null);

    await expect(
      deleteDataLayerService(mockDataLayerId, mockUserId, mockTransaction)
    ).rejects.toThrow('Failed to delete data layer: DataLayer not found');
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
  });

  it('should throw error when DataSource is not found', async () => {
    const mockDataLayer = {
      id: 'layer-123',
      name: 'Updated Layer',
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

  it('should update data layer successfully', async () => {
    const mockDataLayer = {
      id: 'layer-123',
      name: 'Test Layer',
      datasource_id: 'datasource-id',
      owner_id: 'user-123',
      type: 'BASE',
      configuration: { key: 'old-value' },
      update: vi.fn().mockResolvedValue(undefined),
    };

    const mockDataSource = {
      id: 'updated-datasource-id',
      name: 'Updated DataSource',
    };

    const mockUpdatedDataLayer = {
      id: 'layer-123',
      name: 'Updated Layer',
      datasource_id: 'updated-datasource-id',
      owner_id: 'user-123',
      type: 'BASE',
      configuration: { key: 'updated-value' },
      datasource: mockDataSource,
    };

    const mockAssetsData = {
      assetId: 'asset-123',
      assetChange: { change: 'update' },
      assetLineage: { lineage: 'data' },
      name: undefined,
    };

    (DataLayer.findOne as any).mockResolvedValue(null);
    (DataLayer.findByPk as any)
      .mockResolvedValueOnce(mockDataLayer)
      .mockResolvedValueOnce(mockUpdatedDataLayer)
      .mockResolvedValueOnce(mockUpdatedDataLayer);
    (DataSource.findByPk as any).mockResolvedValue(mockDataSource);
    (updateAssetHandler as any).mockResolvedValue(mockAssetsData);
    (updateAssetWithLineage as any).mockResolvedValue(undefined);

    const result = await updateDataLayerService(
      mockDataLayerId,
      mockBody,
      mockUserId,
      mockTransaction
    );

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(DataSource.findByPk).toHaveBeenCalledWith('updated-datasource-id');
    expect(mockDataLayer.update).toHaveBeenCalledWith(
      {
        name: 'Updated Layer',
        datasource_id: 'updated-datasource-id',
        type: 'BASE',
        configuration: { key: 'updated-value' },
      },
      { transaction: mockTransaction }
    );
    expect(updateAssetHandler).toHaveBeenCalledWith(
      mockBody,
      mockDataLayerId,
      mockUserId,
      expect.any(Object),
      [{ relationName: 'dataSource', relationType: RelationType.USES }]
    );
    expect(updateAssetWithLineage).toHaveBeenCalledWith(
      mockAssetsData.assetId,
      mockAssetsData.assetChange,
      mockAssetsData.assetLineage,
      mockTransaction,
      mockAssetsData.name
    );
    expect(mockTransaction.commit).toHaveBeenCalledOnce();
    expect(result).toBeDefined();
  });
});

describe('checkDataLayerDependenciesService', () => {
  let mockDataLayerId: string;

  beforeEach(() => {
    mockDataLayerId = 'layer-123';
    vi.clearAllMocks();
    (analyzeDataLayerDependencies as any).mockResolvedValue(null);
  });

  it('should throw error if dataLayerId is not provided', async () => {
    await expect(checkDataLayerDependenciesService('')).rejects.toThrow(
      'dataLayerId is required'
    );

    expect(DataLayer.findByPk).not.toHaveBeenCalled();
  });

  it('should throw error if dataLayerId is null', async () => {
    await expect(
      checkDataLayerDependenciesService(null as any)
    ).rejects.toThrow('dataLayerId is required');

    expect(DataLayer.findByPk).not.toHaveBeenCalled();
  });

  it('should throw error if dataLayerId is undefined', async () => {
    await expect(
      checkDataLayerDependenciesService(undefined as any)
    ).rejects.toThrow('dataLayerId is required');

    expect(DataLayer.findByPk).not.toHaveBeenCalled();
  });

  it('should throw error if data layer is not found', async () => {
    (DataLayer.findByPk as any).mockResolvedValueOnce(null);

    await expect(
      checkDataLayerDependenciesService(mockDataLayerId)
    ).rejects.toThrow('Data layer not found');

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
  });

  it('should return dependencies when data layer exists with no dependencies', async () => {
    const mockDataLayer = { id: mockDataLayerId, name: 'Test Layer' };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (analyzeDataLayerDependencies as any).mockResolvedValue({
      DataLayer: { Maps: [], Plots: [] },
    });

    const result = await checkDataLayerDependenciesService(mockDataLayerId);

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(analyzeDataLayerDependencies).toHaveBeenCalledWith(mockDataLayerId);
    expect(result).toEqual({ DataLayer: { Maps: [], Plots: [] } });
  });

  it('should return dependencies when data layer exists with maps and plots', async () => {
    const mockDataLayer = { id: mockDataLayerId, name: 'Test Layer' };
    const mockDependencies = {
      DataLayer: {
        Maps: [
          {
            id: 'map-1',
            name: 'Map 1',
            style_url: 'http://example.com/style1',
          },
        ],
        Plots: [{ id: 'plot-1', name: 'Plot 1', plot_type: 'TYPE_A' }],
      },
    };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (analyzeDataLayerDependencies as any).mockResolvedValue(mockDependencies);

    const result = await checkDataLayerDependenciesService(mockDataLayerId);

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(analyzeDataLayerDependencies).toHaveBeenCalledWith(mockDataLayerId);
    expect(result).toEqual(mockDependencies);
  });

  it('should return null dependencies when analyzeDataLayerDependencies returns null', async () => {
    const mockDataLayer = { id: mockDataLayerId, name: 'Test Layer' };

    (DataLayer.findByPk as any).mockResolvedValue(mockDataLayer);
    (analyzeDataLayerDependencies as any).mockResolvedValue(null);

    const result = await checkDataLayerDependenciesService(mockDataLayerId);

    expect(DataLayer.findByPk).toHaveBeenCalledWith(mockDataLayerId);
    expect(analyzeDataLayerDependencies).toHaveBeenCalledWith(mockDataLayerId);
    expect(result).toBeNull();
  });
});
