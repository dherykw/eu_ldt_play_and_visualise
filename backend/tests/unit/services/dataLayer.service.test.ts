import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { DatalayerScope } from '../../../src/models/dataLayerScope.model';
import {
  createDataLayerService,
  deleteDataLayerService,
  getDataLayerByIdService,
  listDataLayersService,
} from '../../../src/services/dataLayer.service';
import { buildQuery } from '../../../src/utils/buildQueryFilter';
import { toDataLayerResponse } from '../../../src/utils/datalayer.mapper';

vi.mock('../../../src/models/dataLayer.model');
vi.mock('../../../src/models/dataLayerScope.model');
vi.mock('../../../src/utils/datalayer.mapper');
vi.mock('../../../src/utils/buildQueryFilter');

describe('createDataLayerService', () => {
  const body = {
    name: 'Layer',
    owner: 'owner-id',
    dataSource: 'ds-id',
    scope: { type: 'UNIVERSAL', municipality: 'mun-id' },
    type: 'BASE',
    configuration: {},
  };

  beforeEach(() => {
    vi.clearAllMocks();

    const commit = vi.fn();
    const rollback = vi.fn();
    (DataLayer as any).sequelize = {
      transaction: vi.fn().mockResolvedValue({
        commit,
        rollback,
      }),
    };
  });

  it('should create scope, dataLayer and return mapped response', async () => {
    const scopeMock = { dataValues: { id: 'scope-id' } };
    const dataLayerMock = { id: 'layer-id' };
    const mappedResponse = { id: 'layer-id', scope: { id: 'scope-id' } };

    (
      DatalayerScope.create as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValue(scopeMock);
    (DataLayer.create as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      dataLayerMock
    );
    (
      toDataLayerResponse as unknown as ReturnType<typeof vi.fn>
    ).mockReturnValue(mappedResponse);

    const result = await createDataLayerService(body);

    expect(DatalayerScope.create).toHaveBeenCalledWith(
      {
        scope_type: body.scope.type,
        municipality_id: body.scope.municipality,
      },
      { transaction: expect.any(Object) }
    );
    expect(DataLayer.create).toHaveBeenCalledWith(
      {
        name: body.name,
        datasource_id: body.dataSource,
        owner_id: body.owner,
        scope_id: scopeMock.dataValues.id,
        type: body.type,
        configuration: body.configuration,
      },
      { transaction: expect.any(Object) }
    );
    expect(toDataLayerResponse).toHaveBeenCalledWith(dataLayerMock, scopeMock);
    expect(result).toEqual(mappedResponse);
  });
});

describe('getDataLayerByIdService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should throw if dataLayerId is missing', async () => {
    await expect(getDataLayerByIdService(undefined as any)).rejects.toThrow(
      'dataLayerId is required'
    );
  });

  it('should return null if dataLayer not found', async () => {
    (
      DataLayer.findByPk as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValue(null);

    const result = await getDataLayerByIdService('layer-id');
    expect(DataLayer.findByPk).toHaveBeenCalledWith('layer-id', {
      include: [{ model: DatalayerScope, as: 'scope' }],
    });
    expect(result).toBeNull();
  });

  it('should return mapped dataLayer if found', async () => {
    const scopeMock = { id: 'scope-id' };
    const dataLayerMock = { id: 'layer-id', scope: scopeMock };
    const mappedResponse = { id: 'layer-id', scope: scopeMock };

    (
      DataLayer.findByPk as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValue(dataLayerMock);
    (
      toDataLayerResponse as unknown as ReturnType<typeof vi.fn>
    ).mockReturnValue(mappedResponse);

    const result = await getDataLayerByIdService('layer-id');
    expect(DataLayer.findByPk).toHaveBeenCalledWith('layer-id', {
      include: [{ model: DatalayerScope, as: 'scope' }],
    });
    expect(toDataLayerResponse).toHaveBeenCalledWith(dataLayerMock, scopeMock);
    expect(result).toEqual(mappedResponse);
  });
});

describe('listDataLayersService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return empty array if no dataLayers found', async () => {
    (buildQuery as unknown as ReturnType<typeof vi.fn>).mockReturnValue({});
    (
      DataLayer.findAll as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValue([]);

    const result = await listDataLayersService([]);
    expect(buildQuery).toHaveBeenCalledWith([], DataLayer);
    expect(DataLayer.findAll).toHaveBeenCalledWith({
      where: {},
      include: [{ model: DatalayerScope, as: 'scope' }],
    });
    expect(result).toEqual([]);
  });

  it('should map and return dataLayers if found', async () => {
    (buildQuery as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      type: 'BASE',
    });

    const scopeMock = { id: 'scope-id' };
    const dataLayerMock = { id: 'layer-id', scope: scopeMock };
    const mapped = { id: 'layer-id', scope: scopeMock };

    (
      DataLayer.findAll as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValue([dataLayerMock]);
    (
      toDataLayerResponse as unknown as ReturnType<typeof vi.fn>
    ).mockReturnValue(mapped);

    const result = await listDataLayersService([{ type: 'BASE' }]);
    expect(buildQuery).toHaveBeenCalledWith([{ type: 'BASE' }], DataLayer);
    expect(DataLayer.findAll).toHaveBeenCalledWith({
      where: { type: 'BASE' },
      include: [{ model: DatalayerScope, as: 'scope' }],
    });
    expect(toDataLayerResponse).toHaveBeenCalledWith(dataLayerMock, scopeMock);
    expect(result).toEqual([mapped]);
  });
});

describe('deleteDataLayerService', () => {
  let transactionMock: {
    commit: ReturnType<typeof vi.fn>;
    rollback: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    transactionMock = {
      commit: vi.fn(),
      rollback: vi.fn(),
    };
    (DataLayer as any).sequelize = {
      transaction: vi.fn().mockResolvedValue(transactionMock),
    };
  });

  it('should throw error if dataLayerId is missing', async () => {
    await expect(deleteDataLayerService(undefined as any)).rejects.toThrow(
      'dataLayerId is required'
    );
    expect(DataLayer.sequelize?.transaction).not.toHaveBeenCalled();
  });

  it('should throw error if dataLayer not found', async () => {
    (
      DataLayer.findByPk as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValue(null);

    await expect(deleteDataLayerService('layer-id')).rejects.toThrow(
      'DataLayer not found'
    );
    expect(DataLayer.findByPk).toHaveBeenCalledWith('layer-id', {
      include: [{ model: DatalayerScope, as: 'scope' }],
    });
    expect(transactionMock.rollback).toHaveBeenCalled();
    expect(transactionMock.commit).not.toHaveBeenCalled();
  });

  it('should delete dataLayer and scope and return true', async () => {
    const scopeMock = { destroy: vi.fn() };
    const dataLayerMock = {
      id: 'layer-id',
      scope: scopeMock,
      destroy: vi.fn(),
    };

    (
      DataLayer.findByPk as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValue(dataLayerMock);

    const result = await deleteDataLayerService('layer-id');

    expect(DataLayer.findByPk).toHaveBeenCalledWith('layer-id', {
      include: [{ model: DatalayerScope, as: 'scope' }],
    });
    expect(dataLayerMock.destroy).toHaveBeenCalledWith({
      transaction: transactionMock,
    });
    expect(scopeMock.destroy).toHaveBeenCalledWith({
      transaction: transactionMock,
    });
    expect(transactionMock.commit).toHaveBeenCalled();
    expect(transactionMock.rollback).not.toHaveBeenCalled();
    expect(result).toBe(true);
  });

  it('should handle errors and throw with details', async () => {
    const error = new Error('Database error');
    (
      DataLayer.findByPk as unknown as ReturnType<typeof vi.fn>
    ).mockRejectedValue(error);

    await expect(deleteDataLayerService('layer-id')).rejects.toThrow(
      `Failed to delete data layer: ${error.message}`
    );
    expect(DataLayer.findByPk).toHaveBeenCalledWith('layer-id', {
      include: [{ model: DatalayerScope, as: 'scope' }],
    });
    expect(transactionMock.rollback).toHaveBeenCalled();
    expect(transactionMock.commit).not.toHaveBeenCalled();
  });
});
