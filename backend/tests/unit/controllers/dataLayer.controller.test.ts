import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createDataLayer,
  deleteDataLayer,
  getDataLayerById,
  listDataLayers,
  updateDataLayer,
} from '../../../src/controllers/dataLayer.controller';
import {
  createDataLayerService,
  deleteDataLayerService,
  getDataLayerByIdService,
  listDataLayersService,
  updateDataLayerService,
} from '../../../src/services/dataLayer.service';

vi.mock('../../../src/services/dataLayer.service', () => ({
  createDataLayerService: vi.fn(),
  deleteDataLayerService: vi.fn(),
  getDataLayerByIdService: vi.fn(),
  listDataLayersService: vi.fn(),
  updateDataLayerService: vi.fn(),
}));

describe('createDataLayer controller', () => {
  let req: Partial<FastifyRequest>;
  let res: Partial<FastifyReply>;
  let sendMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sendMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ send: sendMock });
    req = {
      body: {
        name: 'Layer',
        owner: 'owner-id',
        dataSource: 'ds-id',
        scope: { type: 'UNIVERSAL', municipality: 'mun-id' },
        type: 'BASE',
        configuration: {},
      },
    };
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();
  });

  it('should return 400 if body is missing', async () => {
    req.body = undefined;
    await createDataLayer(req as FastifyRequest, res as FastifyReply);
    expect(statusMock).toHaveBeenCalledWith(400);
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Request body is required',
    });
  });

  it('should create data layer and return 201', async () => {
    const createdLayer = { id: 'layer-id' };
    (
      createDataLayerService as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValue(createdLayer);

    await createDataLayer(req as FastifyRequest, res as FastifyReply);

    expect(createDataLayerService).toHaveBeenCalledWith(req.body);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_CREATED);
    expect(sendMock).toHaveBeenCalledWith(createdLayer);
  });

  it('should handle errors and return 500', async () => {
    (
      createDataLayerService as unknown as ReturnType<typeof vi.fn>
    ).mockRejectedValue(new Error('fail'));

    await createDataLayer(req as FastifyRequest, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating data layer',
      details: 'fail',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    (
      createDataLayerService as unknown as ReturnType<typeof vi.fn>
    ).mockRejectedValue('fail-string');

    await createDataLayer(req as FastifyRequest, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating data layer',
      details: 'Unknown error',
    });
  });
});

describe('getDataLayerById controller', () => {
  let req: Partial<FastifyRequest>;
  let res: Partial<FastifyReply>;
  let sendMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sendMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ send: sendMock });
    req = { params: { dataLayerId: 'layer-id' } };
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();
  });

  it('should return 400 if dataLayerId is missing', async () => {
    req.params = {};
    await getDataLayerById(req as FastifyRequest, res as FastifyReply);
    expect(statusMock).toHaveBeenCalledWith(400);
    expect(sendMock).toHaveBeenCalledWith({ error: 'dataLayerId is required' });
  });

  it('should return 404 if dataLayer not found', async () => {
    (
      getDataLayerByIdService as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValue(null);

    await getDataLayerById(req as FastifyRequest, res as FastifyReply);

    expect(getDataLayerByIdService).toHaveBeenCalledWith('layer-id');
    expect(statusMock).toHaveBeenCalledWith(404);
    expect(sendMock).toHaveBeenCalledWith({ error: 'Data layer not found' });
  });

  it('should return 201 and the dataLayer if found', async () => {
    const dataLayer = { id: 'layer-id', name: 'Layer' };
    (
      getDataLayerByIdService as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValue(dataLayer);

    await getDataLayerById(req as FastifyRequest, res as FastifyReply);

    expect(getDataLayerByIdService).toHaveBeenCalledWith('layer-id');
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_CREATED);
    expect(sendMock).toHaveBeenCalledWith(dataLayer);
  });

  it('should handle errors and return 500', async () => {
    (
      getDataLayerByIdService as unknown as ReturnType<typeof vi.fn>
    ).mockRejectedValue(new Error('fail'));

    await getDataLayerById(req as FastifyRequest, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error retrieving data layer',
      details: 'fail',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    (
      getDataLayerByIdService as unknown as ReturnType<typeof vi.fn>
    ).mockRejectedValue('fail-string');

    await getDataLayerById(req as FastifyRequest, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error retrieving data layer',
      details: 'Unknown error',
    });
  });
});

describe('listDataLayers controller', () => {
  let req: Partial<FastifyRequest>;
  let res: Partial<FastifyReply>;
  let sendMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sendMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ send: sendMock });
    req = { query: {} };
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();
  });

  it('should call service with empty filters and return 200', async () => {
    const response = [{ id: '1' }];
    (
      listDataLayersService as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValue(response);

    await listDataLayers(req as FastifyRequest, res as FastifyReply);

    expect(listDataLayersService).toHaveBeenCalledWith([]);
    expect(statusMock).toHaveBeenCalledWith(200);
    expect(sendMock).toHaveBeenCalledWith(response);
  });

  it('should parse filters from query and call service', async () => {
    const filters = [{ field: 'name', value: 'Layer' }];
    req.query = { filters: JSON.stringify(filters) };
    const response = [{ id: '2' }];
    (
      listDataLayersService as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValue(response);

    await listDataLayers(req as FastifyRequest, res as FastifyReply);

    expect(listDataLayersService).toHaveBeenCalledWith(filters);
    expect(statusMock).toHaveBeenCalledWith(200);
    expect(sendMock).toHaveBeenCalledWith(response);
  });

  it('should return 400 if filters is invalid JSON', async () => {
    req.query = { filters: '{invalidJson}' };

    await listDataLayers(req as FastifyRequest, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(400);
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({ error: 'Invalid filters format' })
    );
  });

  it('should handle errors and return 500', async () => {
    (
      listDataLayersService as unknown as ReturnType<typeof vi.fn>
    ).mockRejectedValue(new Error('fail'));

    await listDataLayers(req as FastifyRequest, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(500);
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error listing data layers',
      details: 'fail',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    (
      listDataLayersService as unknown as ReturnType<typeof vi.fn>
    ).mockRejectedValue('fail-string');

    await listDataLayers(req as FastifyRequest, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(500);
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error listing data layers',
      details: 'Unknown error',
    });
  });
});

describe('updateDataLayer controller', () => {
  let req: Partial<FastifyRequest>;
  let res: Partial<FastifyReply>;
  let sendMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sendMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ send: sendMock });
    req = {
      params: { dataLayerId: 'layer-id' },
      body: {
        name: 'Updated Layer',
        owner: 'owner-id',
        dataSource: 'ds-id',
        scope: { type: 'UNIVERSAL', municipality: 'mun-id' },
        type: 'BASE',
        configuration: {},
      },
    };
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();
  });

  it('should return 400 if dataLayerId is missing', async () => {
    req.params = {};
    await updateDataLayer(req as FastifyRequest, res as FastifyReply);
    expect(statusMock).toHaveBeenCalledWith(400);
    expect(sendMock).toHaveBeenCalledWith({ error: 'dataLayerId is required' });
  });

  it('should return 400 if body is missing', async () => {
    req.body = undefined;
    await updateDataLayer(req as FastifyRequest, res as FastifyReply);
    expect(statusMock).toHaveBeenCalledWith(400);
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Request body is required',
    });
  });

  it('should return 404 if dataLayer not found', async () => {
    (
      updateDataLayerService as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValue(null);

    await updateDataLayer(req as FastifyRequest, res as FastifyReply);

    expect(updateDataLayerService).toHaveBeenCalledWith('layer-id', req.body);
    expect(statusMock).toHaveBeenCalledWith(404);
    expect(sendMock).toHaveBeenCalledWith({ error: 'DataLayer not found' });
  });

  it('should update data layer and return 200', async () => {
    const updatedLayer = { id: 'layer-id', name: 'Updated Layer' };
    (
      updateDataLayerService as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValue(updatedLayer);

    await updateDataLayer(req as FastifyRequest, res as FastifyReply);

    expect(updateDataLayerService).toHaveBeenCalledWith('layer-id', req.body);
    expect(statusMock).toHaveBeenCalledWith(200);
    expect(sendMock).toHaveBeenCalledWith(updatedLayer);
  });

  it('should handle errors and return 500', async () => {
    (
      updateDataLayerService as unknown as ReturnType<typeof vi.fn>
    ).mockRejectedValue(new Error('fail'));

    await updateDataLayer(req as FastifyRequest, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating data layer',
      details: 'fail',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    (
      updateDataLayerService as unknown as ReturnType<typeof vi.fn>
    ).mockRejectedValue('fail-string');

    await updateDataLayer(req as FastifyRequest, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating data layer',
      details: 'Unknown error',
    });
  });
});

describe('deleteDataLayer controller', () => {
  let req: Partial<FastifyRequest<{ Params: { dataLayerId: string } }>>;
  let res: Partial<FastifyReply>;
  let sendMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sendMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ send: sendMock });
    req = { params: { dataLayerId: 'layer-id' } };
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();
  });

  it('should return 400 if dataLayerId is missing', async () => {
    req.params = {};
    await deleteDataLayer(req as FastifyRequest, res as FastifyReply);
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({ error: 'dataLayerId is required' });
  });

  it('should return 404 if dataLayer not found', async () => {
    (
      deleteDataLayerService as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValue(null);
    await deleteDataLayer(req as FastifyRequest, res as FastifyReply);
    expect(deleteDataLayerService).toHaveBeenCalledWith('layer-id');
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND
    );
    expect(sendMock).toHaveBeenCalledWith({ error: 'Data layer not found' });
  });

  it('should delete data layer and return 204', async () => {
    (
      deleteDataLayerService as unknown as ReturnType<typeof vi.fn>
    ).mockResolvedValue(true);
    await deleteDataLayer(req as FastifyRequest, res as FastifyReply);
    expect(deleteDataLayerService).toHaveBeenCalledWith('layer-id');
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT
    );
    expect(sendMock).toHaveBeenCalledWith();
  });

  it('should handle errors and return 500', async () => {
    (
      deleteDataLayerService as unknown as ReturnType<typeof vi.fn>
    ).mockRejectedValue(new Error('fail'));
    await deleteDataLayer(req as FastifyRequest, res as FastifyReply);
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting data layer',
      details: 'fail',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    (
      deleteDataLayerService as unknown as ReturnType<typeof vi.fn>
    ).mockRejectedValue('fail-string');
    await deleteDataLayer(req as FastifyRequest, res as FastifyReply);
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting data layer',
      details: 'Unknown error',
    });
  });
});
