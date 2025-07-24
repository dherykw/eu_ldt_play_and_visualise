import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createDataLayer,
  deleteDataLayer,
  getDataLayerById,
  getDataLayerByName,
  listDataLayers,
  updateDataLayer,
} from '../../../src/controllers/dataLayer.controller';
import { DataLayer } from '../../../src/models/dataLayer.model.js';
import { authProvider } from '../../../src/providers/provider-resolver';
import {
  createDataLayerService,
  deleteDataLayerService,
  getDataLayerByIdService,
  getDataLayerByNameService,
  listDataLayersService,
  updateDataLayerService,
} from '../../../src/services/dataLayer.service';
import { sanitizeResponse } from '../../../src/utils/sanitizeResponse';
import { TEST_ACCESS_TOKEN } from '../../constants.js';

vi.mock('../../../src/services/dataLayer.service', () => ({
  createDataLayerService: vi.fn(),
  deleteDataLayerService: vi.fn(),
  getDataLayerByIdService: vi.fn(),
  listDataLayersService: vi.fn(),
  updateDataLayerService: vi.fn(),
  getDataLayerByNameService: vi.fn(),
}));

vi.mock('../../../src/providers/provider-resolver', () => ({
  authProvider: {
    getUserInfo: vi.fn(),
  },
}));

vi.mock('../../../src/utils/sanitizeResponse', () => ({
  sanitizeResponse: vi.fn((data) => data),
}));

vi.mock('../../../src/models/dataLayer.model', () => ({
  DataLayer: {
    sequelize: {
      transaction: vi.fn(),
    },
  },
}));

const mockTransaction = {
  commit: vi.fn(),
  rollback: vi.fn(),
};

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
    } as any;
    (req as any).cookies = {
      access_token: TEST_ACCESS_TOKEN,
    };
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();
    vi.mocked(DataLayer.sequelize!.transaction).mockResolvedValue(
      mockTransaction as any
    );
  });

  it('should return 400 if dataLayerId is missing', async () => {
    req.params = {};

    await updateDataLayer(req as any, res as FastifyReply);

    expect(mockTransaction.rollback).toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({ error: 'dataLayerId is required' });
    expect(authProvider.getUserInfo).not.toHaveBeenCalled();
    expect(updateDataLayerService).not.toHaveBeenCalled();
  });

  it('should return 400 if body is missing', async () => {
    req.body = undefined;

    await updateDataLayer(req as any, res as FastifyReply);

    expect(mockTransaction.rollback).toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Request body is required',
    });
    expect(authProvider.getUserInfo).not.toHaveBeenCalled();
    expect(updateDataLayerService).not.toHaveBeenCalled();
  });

  it('should return 400 if body is null', async () => {
    req.body = null;

    await updateDataLayer(req as any, res as FastifyReply);

    expect(mockTransaction.rollback).toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Request body is required',
    });
    expect(authProvider.getUserInfo).not.toHaveBeenCalled();
    expect(updateDataLayerService).not.toHaveBeenCalled();
  });

  it('should return 404 if dataLayer not found', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updateDataLayerService).mockResolvedValue(null);

    await updateDataLayer(req as any, res as FastifyReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith('test-access-token');
    expect(updateDataLayerService).toHaveBeenCalledWith(
      'layer-id',
      req.body,
      'user-123',
      mockTransaction
    );
    expect(mockTransaction.rollback).toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND
    );
    expect(sendMock).toHaveBeenCalledWith({ error: 'DataLayer not found' });
  });

  it('should update data layer and return 200', async () => {
    const mockUserInfo = { sub: 'user-123' };
    const updatedLayer = {
      id: 'layer-id',
      name: 'Updated Layer',
      owner: 'owner-id',
      dataSource: { id: 'ds-id', name: 'DataSource' },
      scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
      type: 'BASE' as const,
      configuration: {},
    };
    const sanitizedLayer = {
      id: 'layer-id',
      name: 'Updated Layer',
      owner: 'owner-id',
      dataSource: { id: 'ds-id', name: 'DataSource' },
      scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
      type: 'BASE' as const,
      configuration: {},
    };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updateDataLayerService).mockResolvedValue(updatedLayer as any);
    vi.mocked(sanitizeResponse).mockReturnValue(sanitizedLayer);

    await updateDataLayer(req as any, res as FastifyReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith('test-access-token');
    expect(updateDataLayerService).toHaveBeenCalledWith(
      'layer-id',
      req.body,
      'user-123',
      mockTransaction
    );
    expect(sanitizeResponse).toHaveBeenCalledWith(updatedLayer);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(sanitizedLayer);
  });

  it('should handle errors from authProvider and return 500', async () => {
    vi.mocked(authProvider.getUserInfo).mockRejectedValue(
      new Error('Auth failed')
    );

    await updateDataLayer(req as any, res as FastifyReply);

    expect(mockTransaction.rollback).toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating data layer',
    });
    expect(updateDataLayerService).not.toHaveBeenCalled();
  });

  it('should handle errors from updateDataLayerService and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updateDataLayerService).mockRejectedValue(
      new Error('Database error')
    );

    await updateDataLayer(req as any, res as FastifyReply);

    expect(mockTransaction.rollback).toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating data layer',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updateDataLayerService).mockRejectedValue('fail-string');

    await updateDataLayer(req as any, res as FastifyReply);

    expect(mockTransaction.rollback).toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating data layer',
    });
  });

  it('should handle undefined cookies', async () => {
    (req as any).cookies = undefined;

    await updateDataLayer(req as any, res as FastifyReply);

    expect(mockTransaction.rollback).toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating data layer',
    });
    expect(updateDataLayerService).not.toHaveBeenCalled();
  });

  it('should handle errors from sanitizeResponse', async () => {
    const mockUserInfo = { sub: 'user-123' };
    const updatedLayer = {
      id: 'layer-id',
      name: 'Updated Layer',
      owner: 'owner-id',
      dataSource: { id: 'ds-id', name: 'DataSource' },
      scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
      type: 'BASE' as const,
      configuration: {},
    };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updateDataLayerService).mockResolvedValue(updatedLayer as any);
    vi.mocked(sanitizeResponse).mockImplementation(() => {
      throw new Error('Sanitization error');
    });

    await updateDataLayer(req as any, res as FastifyReply);

    expect(mockTransaction.rollback).toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating data layer',
    });
  });

  it('should handle complex body data', async () => {
    const mockUserInfo = { sub: 'user-123' };
    const complexBody = {
      name: 'Complex Updated Layer',
      owner: 'owner-id',
      dataSource: 'ds-id',
      scope: {
        type: 'REGIONAL' as const,
        municipality: 'mun-id',
        boundaries: { north: 1, south: 2, east: 3, west: 4 },
      },
      type: 'OVERLAY' as const,
      configuration: {
        style: { color: 'red', opacity: 0.8 },
        metadata: { author: 'test', version: '1.0' },
      },
    };
    req.body = complexBody;

    const updatedLayer = {
      id: 'layer-id',
      name: complexBody.name,
      owner: complexBody.owner,
      dataSource: { id: 'ds-id', name: 'DataSource' },
      scope: complexBody.scope,
      type: complexBody.type,
      configuration: complexBody.configuration,
    };
    const sanitizedLayer = { ...updatedLayer };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updateDataLayerService).mockResolvedValue(updatedLayer as any);
    vi.mocked(sanitizeResponse).mockReturnValue(sanitizedLayer);

    await updateDataLayer(req as any, res as FastifyReply);

    expect(updateDataLayerService).toHaveBeenCalledWith(
      'layer-id',
      complexBody,
      'user-123',
      mockTransaction
    );
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(sanitizedLayer);
  });

  it('should handle empty string dataLayerId', async () => {
    req.params = { dataLayerId: '' };

    await updateDataLayer(req as any, res as FastifyReply);

    expect(mockTransaction.rollback).toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({ error: 'dataLayerId is required' });
    expect(authProvider.getUserInfo).not.toHaveBeenCalled();
    expect(updateDataLayerService).not.toHaveBeenCalled();
  });
});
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
    } as any;
    (req as any).cookies = {
      access_token: TEST_ACCESS_TOKEN,
    };
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();
  });

  it('should return 400 if body is missing', async () => {
    req.body = undefined;
    await createDataLayer(req as any, res as FastifyReply);
    expect(statusMock).toHaveBeenCalledWith(400);
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Request body is required',
    });
  });

  it('should create data layer and return 201', async () => {
    const mockUserInfo = { sub: 'user-123' };
    const createdLayer = {
      id: 'layer-id',
      name: 'Layer',
      owner: 'owner-id',
      dataSource: { id: 'ds-id', name: 'DataSource' },
      scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
      type: 'BASE' as const,
      configuration: {},
    };
    const sanitizedLayer = {
      id: 'layer-id',
      name: 'Layer',
      owner: 'owner-id',
      dataSource: { id: 'ds-id', name: 'DataSource' },
      scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
      type: 'BASE' as const,
      configuration: {},
    };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(createDataLayerService).mockResolvedValue(createdLayer as any);
    vi.mocked(sanitizeResponse).mockReturnValue(sanitizedLayer);

    await createDataLayer(req as any, res as FastifyReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith('test-access-token');
    expect(createDataLayerService).toHaveBeenCalledWith(req.body, 'user-123');
    expect(sanitizeResponse).toHaveBeenCalledWith(createdLayer);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_CREATED);
    expect(sendMock).toHaveBeenCalledWith(sanitizedLayer);
  });

  it('should handle errors from authProvider and return 500', async () => {
    vi.mocked(authProvider.getUserInfo).mockRejectedValue(
      new Error('Auth failed')
    );

    await createDataLayer(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating data layer',
    });
  });

  it('should handle errors from createDataLayerService and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(createDataLayerService).mockRejectedValue(
      new Error('Service failed')
    );

    await createDataLayer(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating data layer',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(createDataLayerService).mockRejectedValue('fail-string');

    await createDataLayer(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating data layer',
    });
  });

  it('should handle missing access_token in cookies', async () => {
    (req as any).cookies = {};

    await createDataLayer(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating data layer',
    });
  });

  it('should handle undefined cookies', async () => {
    (req as any).cookies = undefined;

    await createDataLayer(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating data layer',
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
    await getDataLayerById(req as any, res as FastifyReply);
    expect(statusMock).toHaveBeenCalledWith(400);
    expect(sendMock).toHaveBeenCalledWith({ error: 'dataLayerId is required' });
  });

  it('should return 404 if dataLayer not found', async () => {
    vi.mocked(getDataLayerByIdService).mockResolvedValue(null);

    await getDataLayerById(req as any, res as FastifyReply);

    expect(getDataLayerByIdService).toHaveBeenCalledWith('layer-id');
    expect(statusMock).toHaveBeenCalledWith(400);
    expect(sendMock).toHaveBeenCalledWith({ error: 'Data layer not found' });
  });

  it('should return 201 and the dataLayer if found', async () => {
    const dataLayer = {
      id: 'layer-id',
      name: 'Layer',
      owner: 'owner-id',
      dataSource: { id: 'ds-id', name: 'DataSource' },
      scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
      type: 'BASE' as const,
      configuration: {},
    };
    vi.mocked(sanitizeResponse).mockReturnValue(dataLayer);
    vi.mocked(getDataLayerByIdService).mockResolvedValue(dataLayer as any);

    await getDataLayerById(req as any, res as FastifyReply);

    expect(getDataLayerByIdService).toHaveBeenCalledWith('layer-id');
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_CREATED);
    expect(sendMock).toHaveBeenCalledWith(dataLayer);
  });

  it('should handle errors and return 500', async () => {
    vi.mocked(getDataLayerByIdService).mockRejectedValue(new Error('fail'));

    await getDataLayerById(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(400);
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error retrieving data layer by ID',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    vi.mocked(getDataLayerByIdService).mockRejectedValue('fail-string');

    await getDataLayerById(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(400);
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error retrieving data layer by ID',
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
    const response = [
      {
        id: '1',
        name: 'Layer 1',
        owner: 'owner-id',
        dataSource: { id: 'ds-id', name: 'DataSource' },
        scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
        type: 'BASE' as const,
        configuration: {},
      },
    ];
    const sanitizedResponse = [
      {
        id: '1',
        name: 'Layer 1',
        owner: 'owner-id',
        dataSource: { id: 'ds-id', name: 'DataSource' },
        scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
        type: 'BASE' as const,
        configuration: {},
      },
    ];

    vi.mocked(listDataLayersService).mockResolvedValue(response as any);
    vi.mocked(sanitizeResponse).mockReturnValue(sanitizedResponse);

    await listDataLayers(req as any, res as FastifyReply);

    expect(listDataLayersService).toHaveBeenCalledWith([]);
    expect(sanitizeResponse).toHaveBeenCalledWith(response);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(sanitizedResponse);
  });

  it('should parse filters from query and call service', async () => {
    const filters = [{ field: 'name', value: 'Layer' }];
    req.query = { filters: JSON.stringify(filters) };
    const response = [
      {
        id: '2',
        name: 'Layer 2',
        owner: 'owner-id',
        dataSource: { id: 'ds-id', name: 'DataSource' },
        scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
        type: 'BASE' as const,
        configuration: {},
      },
    ];
    const sanitizedResponse = [
      {
        id: '2',
        name: 'Layer 2',
        owner: 'owner-id',
        dataSource: { id: 'ds-id', name: 'DataSource' },
        scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
        type: 'BASE' as const,
        configuration: {},
      },
    ];

    vi.mocked(listDataLayersService).mockResolvedValue(response as any);
    vi.mocked(sanitizeResponse).mockReturnValue(sanitizedResponse);

    await listDataLayers(req as any, res as FastifyReply);

    expect(listDataLayersService).toHaveBeenCalledWith(filters);
    expect(sanitizeResponse).toHaveBeenCalledWith(response);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(sanitizedResponse);
  });

  it('should handle empty filters string', async () => {
    req.query = { filters: '' };
    const response = [
      {
        id: '3',
        name: 'Layer 3',
        owner: 'owner-id',
        dataSource: { id: 'ds-id', name: 'DataSource' },
        scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
        type: 'BASE' as const,
        configuration: {},
      },
    ];
    const sanitizedResponse = [
      {
        id: '3',
        name: 'Layer 3',
        owner: 'owner-id',
        dataSource: { id: 'ds-id', name: 'DataSource' },
        scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
        type: 'BASE' as const,
        configuration: {},
      },
    ];

    vi.mocked(listDataLayersService).mockResolvedValue(response as any);
    vi.mocked(sanitizeResponse).mockReturnValue(sanitizedResponse);

    await listDataLayers(req as any, res as FastifyReply);

    expect(listDataLayersService).toHaveBeenCalledWith([]);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(sanitizedResponse);
  });

  it('should handle null filters', async () => {
    req.query = { filters: null };
    const response = [
      {
        id: '4',
        name: 'Layer 4',
        owner: 'owner-id',
        dataSource: { id: 'ds-id', name: 'DataSource' },
        scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
        type: 'BASE' as const,
        configuration: {},
      },
    ];
    const sanitizedResponse = [
      {
        id: '4',
        name: 'Layer 4',
        owner: 'owner-id',
        dataSource: { id: 'ds-id', name: 'DataSource' },
        scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
        type: 'BASE' as const,
        configuration: {},
      },
    ];

    vi.mocked(listDataLayersService).mockResolvedValue(response as any);
    vi.mocked(sanitizeResponse).mockReturnValue(sanitizedResponse);

    await listDataLayers(req as any, res as FastifyReply);

    expect(listDataLayersService).toHaveBeenCalledWith([]);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(sanitizedResponse);
  });

  it('should return 400 if filters is invalid JSON', async () => {
    req.query = { filters: '{invalidJson}' };

    await listDataLayers(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error retrieving data layers',
    });
    expect(listDataLayersService).not.toHaveBeenCalled();
  });

  it('should return 400 with specific error message for invalid JSON', async () => {
    req.query = { filters: '{"incomplete":' };

    await listDataLayers(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error retrieving data layers',
    });
  });

  it('should handle complex filter objects', async () => {
    const complexFilters = [
      { field: 'name', operator: 'contains', value: 'test' },
      { field: 'type', operator: 'equals', value: 'BASE' },
      { field: 'owner', operator: 'in', value: ['user1', 'user2'] },
    ];
    req.query = { filters: JSON.stringify(complexFilters) };
    const response = [
      {
        id: '5',
        name: 'Complex Layer',
        owner: 'owner-id',
        dataSource: { id: 'ds-id', name: 'DataSource' },
        scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
        type: 'BASE' as const,
        configuration: {},
      },
    ];
    const sanitizedResponse = [
      {
        id: '5',
        name: 'Complex Layer',
        owner: 'owner-id',
        dataSource: { id: 'ds-id', name: 'DataSource' },
        scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
        type: 'BASE' as const,
        configuration: {},
      },
    ];

    vi.mocked(listDataLayersService).mockResolvedValue(response as any);
    vi.mocked(sanitizeResponse).mockReturnValue(sanitizedResponse);

    await listDataLayers(req as any, res as FastifyReply);

    expect(listDataLayersService).toHaveBeenCalledWith(complexFilters);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(sanitizedResponse);
  });

  it('should handle errors from listDataLayersService and return 500', async () => {
    vi.mocked(listDataLayersService).mockRejectedValue(
      new Error('Database connection failed')
    );

    await listDataLayers(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error listing data layers',
      details: 'Database connection failed',
    });
  });

  it('should handle non-Error exceptions from service and return 500', async () => {
    vi.mocked(listDataLayersService).mockRejectedValue('fail-string');

    await listDataLayers(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error listing data layers',
      details: 'Unknown error',
    });
  });

  it('should handle errors from sanitizeResponse', async () => {
    const response = [
      {
        id: '6',
        name: 'Layer 6',
        owner: 'owner-id',
        dataSource: { id: 'ds-id', name: 'DataSource' },
        scope: { type: 'UNIVERSAL' as const, municipality: 'mun-id' },
        type: 'BASE' as const,
        configuration: {},
      },
    ];

    vi.mocked(listDataLayersService).mockResolvedValue(response as any);
    vi.mocked(sanitizeResponse).mockImplementation(() => {
      throw new Error('Sanitization error');
    });

    await listDataLayers(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error listing data layers',
      details: 'Sanitization error',
    });
  });

  it('should handle undefined query object', async () => {
    req.query = undefined;

    await listDataLayers(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error listing data layers',
      details: expect.stringContaining('Cannot read properties of undefined'),
    });
    expect(listDataLayersService).not.toHaveBeenCalled();
  });
});

describe('deleteDataLayer controller', () => {
  let req: Partial<FastifyRequest>;
  let res: Partial<FastifyReply>;
  let sendMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sendMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ send: sendMock });
    req = {
      params: { dataLayerId: 'layer-id' },
    } as any;
    (req as any).cookies = {
      access_token: TEST_ACCESS_TOKEN,
    };
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();
  });

  it('should return 400 if dataLayerId is missing', async () => {
    req.params = { dataLayerId: '' };

    await deleteDataLayer(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({ error: 'dataLayerId is required' });
    expect(authProvider.getUserInfo).not.toHaveBeenCalled();
    expect(deleteDataLayerService).not.toHaveBeenCalled();
  });

  it('should return 400 if dataLayerId is undefined', async () => {
    req.params = { dataLayerId: undefined };

    await deleteDataLayer(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({ error: 'dataLayerId is required' });
  });

  it('should return 400 if dataLayerId is null', async () => {
    req.params = { dataLayerId: null };

    await deleteDataLayer(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({ error: 'dataLayerId is required' });
  });

  it('should return 404 if data layer not found', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deleteDataLayerService).mockResolvedValue(false);

    await deleteDataLayer(req as any, res as FastifyReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith('test-access-token');
    expect(deleteDataLayerService).toHaveBeenCalledWith('layer-id', 'user-123');
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND
    );
    expect(sendMock).toHaveBeenCalledWith({ error: 'Data layer not found' });
  });

  it('should delete data layer and return 204', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deleteDataLayerService).mockResolvedValue(true);

    await deleteDataLayer(req as any, res as FastifyReply);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith('test-access-token');
    expect(deleteDataLayerService).toHaveBeenCalledWith('layer-id', 'user-123');
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT
    );
    expect(sendMock).toHaveBeenCalledWith();
  });

  it('should handle errors from authProvider and return 500', async () => {
    vi.mocked(authProvider.getUserInfo).mockRejectedValue(
      new Error('Auth failed')
    );

    await deleteDataLayer(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting data layer',
    });
    expect(deleteDataLayerService).not.toHaveBeenCalled();
  });

  it('should handle errors from deleteDataLayerService and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deleteDataLayerService).mockRejectedValue(
      new Error('Database error')
    );

    await deleteDataLayer(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting data layer',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deleteDataLayerService).mockRejectedValue('fail-string');

    await deleteDataLayer(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting data layer',
    });
  });

  it('should handle missing access_token in cookies', async () => {
    (req as any).cookies = {};

    await deleteDataLayer(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting data layer',
    });
  });

  it('should handle undefined cookies', async () => {
    (req as any).cookies = undefined;

    await deleteDataLayer(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting data layer',
    });
  });

  it('should handle spaces-only dataLayerId (truthy but potentially invalid)', async () => {
    req.params = { dataLayerId: '   ' };
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deleteDataLayerService).mockResolvedValue(true);

    await deleteDataLayer(req as any, res as FastifyReply);

    expect(deleteDataLayerService).toHaveBeenCalledWith('   ', 'user-123');
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT
    );
  });

  it('should handle undefined params object', async () => {
    req.params = undefined;

    await expect(
      deleteDataLayer(req as any, res as FastifyReply)
    ).rejects.toThrow(
      "Cannot destructure property 'dataLayerId' of 'req.params' as it is undefined."
    );

    expect(statusMock).not.toHaveBeenCalled();
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('should handle deleteDataLayerService returning false', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deleteDataLayerService).mockResolvedValue(false);

    await deleteDataLayer(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND
    );
    expect(sendMock).toHaveBeenCalledWith({ error: 'Data layer not found' });
  });

  it('should handle deleteDataLayerService returning 0 (falsy)', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deleteDataLayerService).mockResolvedValue(false);

    await deleteDataLayer(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND
    );
    expect(sendMock).toHaveBeenCalledWith({ error: 'Data layer not found' });
  });

  it('should handle deleteDataLayerService returning any truthy value', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deleteDataLayerService).mockResolvedValue(true);

    await deleteDataLayer(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT
    );
    expect(sendMock).toHaveBeenCalledWith();
  });

  it('should handle complex dataLayerId', async () => {
    const complexId = 'layer-123-abc-xyz-456';
    req.params = { dataLayerId: complexId };
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deleteDataLayerService).mockResolvedValue(true);

    await deleteDataLayer(req as any, res as FastifyReply);

    expect(deleteDataLayerService).toHaveBeenCalledWith(complexId, 'user-123');
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT
    );
  });
});

describe('getDataLayerByName controller', () => {
  let req: Partial<FastifyRequest>;
  let res: Partial<FastifyReply>;
  let sendMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sendMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ send: sendMock });
    req = { params: { name: 'test-layer' } };
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();
  });

  it('should return 400 if name is missing', async () => {
    req.params = { name: '' };

    await getDataLayerByName(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({ error: 'Name is required' });
    expect(getDataLayerByNameService).not.toHaveBeenCalled();
  });

  it('should return 400 if name is undefined', async () => {
    req.params = { name: undefined };

    await getDataLayerByName(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({ error: 'Name is required' });
    expect(getDataLayerByNameService).not.toHaveBeenCalled();
  });

  it('should return 400 if name is null', async () => {
    req.params = { name: null };

    await getDataLayerByName(req as any, res as FastifyReply);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({ error: 'Name is required' });
    expect(getDataLayerByNameService).not.toHaveBeenCalled();
  });

  it('should return 200 with data layer array if found', async () => {
    const dataLayer = {
      id: 'layer-id',
      name: 'test-layer',
      owner_id: 'owner-id',
      datasource_id: 'ds-id',
      type: 'BASE',
      configuration: {},
    };
    const sanitizedDataLayer = {
      id: 'layer-id',
      name: 'test-layer',
      datasource_id: 'ds-id',
      type: 'BASE',
      configuration: {},
    };

    vi.mocked(getDataLayerByNameService).mockResolvedValue(dataLayer);
    vi.mocked(sanitizeResponse).mockReturnValue(sanitizedDataLayer);

    await getDataLayerByName(req as any, res as FastifyReply);

    expect(getDataLayerByNameService).toHaveBeenCalledWith('test-layer');
    expect(sanitizeResponse).toHaveBeenCalledWith(dataLayer);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith([sanitizedDataLayer]);
  });

  it('should return 200 with empty array if data layer not found', async () => {
    vi.mocked(getDataLayerByNameService).mockResolvedValue(null);
    vi.mocked(sanitizeResponse).mockReturnValue(null);

    await getDataLayerByName(req as any, res as FastifyReply);

    expect(getDataLayerByNameService).toHaveBeenCalledWith('test-layer');
    expect(sanitizeResponse).toHaveBeenCalledWith(null);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith([]);
  });

  it('should handle errors from getDataLayerByNameService and return 500', async () => {
    vi.mocked(getDataLayerByNameService).mockRejectedValue(
      new Error('Database error')
    );

    await getDataLayerByName(req as any, res as FastifyReply);

    expect(getDataLayerByNameService).toHaveBeenCalledWith('test-layer');
    expect(statusMock).toHaveBeenCalledWith(400);
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error retrieving data layer by name',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    vi.mocked(getDataLayerByNameService).mockRejectedValue('fail-string');

    await getDataLayerByName(req as any, res as FastifyReply);

    expect(getDataLayerByNameService).toHaveBeenCalledWith('test-layer');
    expect(statusMock).toHaveBeenCalledWith(400);
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error retrieving data layer by name',
    });
  });
});
