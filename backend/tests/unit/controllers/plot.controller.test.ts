// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { FastifyReply } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { Transaction } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkPlotDependencies,
  createPlot,
  deletePlot,
  exportPlotAsDataFile,
  exportPlotAsImage,
  findDataLayerByName,
  listPlotById,
  listPlots,
  updatePlot,
} from '../../../src/controllers/plot.controller';
import { DataLayer } from '../../../src/models/dataLayer.model';
import { Plot } from '../../../src/models/plot.model';
import { authProvider } from '../../../src/providers/provider-resolver';
import {
  checkPlotDependenciesService,
  createPlotService,
  deletePlotService,
  findPlotByNameService,
  listPlotByIdService,
  listPlotsService,
  updatePlotService,
} from '../../../src/services/plot.service';
import {
  exportPlotAsDataFileService,
  exportPlotAsImageService,
} from '../../../src/services/plotExport.service';
import {
  PlotBody,
  PlotListRoute,
  PlotParams,
} from '../../../src/types/plots.type';
import { sanitizeResponse } from '../../../src/utils/sanitizeResponse';
import { ACCESS_TOKEN_MOCK } from '../../constants';

vi.mock('../../../src/services/plot.service');
vi.mock('../../../src/services/plotExport.service');
vi.mock('../../../src/providers/provider-resolver');
vi.mock('../../../src/utils/sanitizeResponse');
vi.mock('../../../src/models/plot.model', () => ({
  Plot: {
    sequelize: {
      transaction: vi.fn(),
    },
    getAttributes: vi.fn(() => ({
      id: { type: { constructor: { name: 'UUID' } } },
      name: { type: { constructor: { name: 'STRING' } } },
      plotType: { type: { constructor: { name: 'STRING' } } },
      associationType: { type: { constructor: { name: 'STRING' } } },
      configuration: { type: { constructor: { name: 'JSONB' } } },
      createdBy: { type: { constructor: { name: 'STRING' } } },
      createdAt: { type: { constructor: { name: 'DATE' } } },
      updatedAt: { type: { constructor: { name: 'DATE' } } },
    })),
  },
}));
vi.mock('../../../src/models/dataLayer.model', () => ({
  DataLayer: {
    sequelize: {
      transaction: vi.fn(),
    },
  },
}));

interface MockRequest {
  body: PlotBody;
  params: PlotParams;
  query: PlotListRoute['Querystring'];
  cookies: {
    access_token?: string;
  };
  raw: {
    context: Record<string, unknown>;
  };
}

describe('createPlot controller', () => {
  let req: MockRequest;
  let res: FastifyReply;
  let sendMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sendMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ send: sendMock });
    req = {
      raw: { context: {} },
      body: {
        name: 'Test Plot',
        associationType: 'scatter',
        plotType: 'scatter',
        configuration: { x: 'column1', y: 'column2' },
      },
      params: {
        dataLayerId: 'data-layer-123',
      },
      cookies: {
        access_token: ACCESS_TOKEN_MOCK,
      },
    } as unknown as MockRequest;
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();
  });

  it('should return 400 if dataLayerId is missing', async () => {
    req.params = { plotId: 'mock-plot-id' } as PlotParams;

    await createPlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating plot',
      details: 'DataLayerId is required',
    });
  });

  it('should return 400 if dataLayerId is undefined', async () => {
    req.params = {
      dataLayerId: undefined,
      plotId: 'mock-plot-id',
    } as unknown as PlotParams;

    await createPlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating plot',
      details: 'DataLayerId is required',
    });
  });

  it('should return 400 if dataLayerId is empty string', async () => {
    req.params = { dataLayerId: '', plotId: 'mock-plot-id' } as PlotParams;

    await createPlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating plot',
      details: 'DataLayerId is required',
    });
  });

  it('should create plot and return 201', async () => {
    const mockUserInfo = { sub: 'user-123' };
    const createdPlot = {
      id: 'plot-id',
      name: 'Test Plot',
      dataLayerId: 'data-layer-123',
      userId: 'user-123',
    };
    const sanitizedPlot = {
      id: 'plot-id',
      name: 'Test Plot',
      dataLayerId: 'data-layer-123',
    };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(createPlotService).mockResolvedValue(createdPlot as any);
    vi.mocked(sanitizeResponse).mockReturnValue(sanitizedPlot);

    await createPlot(req as any, res);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(ACCESS_TOKEN_MOCK);
    expect(createPlotService).toHaveBeenCalledWith(
      req.body,
      'data-layer-123',
      'user-123'
    );
    expect(sanitizeResponse).toHaveBeenCalledWith(createdPlot);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_CREATED);
    expect(sendMock).toHaveBeenCalledWith(sanitizedPlot);
  });

  it('should handle errors from authProvider and return 500', async () => {
    vi.mocked(authProvider.getUserInfo).mockRejectedValue(
      new Error('Auth failed')
    );

    await createPlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating plot',
    });
  });

  it('should handle errors from createPlotService and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(createPlotService).mockRejectedValue(new Error('Service failed'));

    await createPlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating plot',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(createPlotService).mockRejectedValue('fail-string');

    await createPlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating plot',
    });
  });

  it('should handle missing access_token in cookies', async () => {
    req.cookies = {};

    await createPlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating plot',
    });
  });

  it('should handle undefined cookies', async () => {
    req.cookies = undefined as any;

    await createPlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating plot',
    });
  });

  it('should handle null dataLayerId', async () => {
    req.params = {
      dataLayerId: null,
      plotId: 'mock-plot-id',
    } as unknown as PlotParams;

    await createPlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating plot',
      details: 'DataLayerId is required',
    });
  });

  it('should handle missing params object', async () => {
    req.params = undefined as any;

    await createPlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating plot',
    });
  });
});

describe('listPlots controller', () => {
  let req: MockRequest;
  let res: FastifyReply;
  let sendMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sendMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ send: sendMock });
    req = {
      raw: { context: {} },
      params: {
        dataLayerId: 'data-layer-123',
      },
      query: {},
      cookies: {
        access_token: ACCESS_TOKEN_MOCK,
      },
    } as unknown as MockRequest;
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();
  });

  it('should return 400 if dataLayerId is missing', async () => {
    req.params = { plotId: 'mock-plot-id' } as PlotParams;

    await listPlots(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error fetching plots',
      details: 'DataLayerId is required',
    });
  });

  it('should return 400 if dataLayerId is undefined', async () => {
    req.params = {
      dataLayerId: undefined,
      plotId: 'mock-plot-id',
    } as unknown as PlotParams;

    await listPlots(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error fetching plots',
      details: 'DataLayerId is required',
    });
  });

  it('should return 400 if dataLayerId is empty string', async () => {
    req.params = { dataLayerId: '', plotId: 'mock-plot-id' } as PlotParams;

    await listPlots(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error fetching plots',
      details: 'DataLayerId is required',
    });
  });

  it('should return 200 with a list of plots', async () => {
    const mockPlots = [
      { id: 'plot1', name: 'Plot 1' },
      { id: 'plot2', name: 'Plot 2' },
    ];
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);
    vi.mocked(listPlotsService).mockResolvedValue(mockPlots);
    vi.mocked(sanitizeResponse).mockImplementation((data) => data);

    await listPlots(req as any, res);

    expect(listPlotsService).toHaveBeenCalledWith(
      'data-layer-123',
      [],
      undefined,
      undefined,
      false
    );
    expect(sanitizeResponse).toHaveBeenCalledWith(mockPlots);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(mockPlots);
  });

  it('should return 200 with filtered plots if filters are provided', async () => {
    const mockPlots = [{ id: 'plot1', name: 'Plot 1' }];
    const filters = [{ field: 'name', op: 'lk', value: 'Plot 1' }];
    req.query.filters = JSON.stringify(filters);
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);
    vi.mocked(listPlotsService).mockResolvedValue(mockPlots);
    vi.mocked(sanitizeResponse).mockImplementation((data) => data);

    await listPlots(req as any, res);

    expect(listPlotsService).toHaveBeenCalledWith(
      'data-layer-123',
      filters,
      undefined,
      undefined,
      false
    );
    expect(sanitizeResponse).toHaveBeenCalledWith(mockPlots);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(mockPlots);
  });

  it('should return 400 if filters format is invalid', async () => {
    req.query.filters = 'invalid-json';

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);

    await listPlots(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error fetching plots',
      details: 'Invalid filters format',
    });
  });

  it('should handle DataLayer not found error and return 400', async () => {
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);
    vi.mocked(listPlotsService).mockRejectedValue(
      new Error('DataLayer not found')
    );

    await listPlots(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error fetching plots',
      details: 'DataLayer not found',
    });
  });

  it('should handle generic errors and return 500', async () => {
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);
    vi.mocked(listPlotsService).mockRejectedValue(
      new Error('Something went wrong')
    );

    await listPlots(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error listing plots',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);
    vi.mocked(listPlotsService).mockRejectedValue('fail-string');

    await listPlots(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error listing plots',
    });
  });

  it('should return 401 if userInfo.sub is missing', async () => {
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: undefined },
    } as any);

    await listPlots(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_UNAUTHORIZED
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error listing plots',
      details: 'UserId is required',
    });
  });

  it('should return paginated plots when page and pageSize are provided', async () => {
    const mockResult = {
      plots: [
        { id: 'plot1', name: 'Plot 1' },
        { id: 'plot2', name: 'Plot 2' },
      ],
      total: 2,
      page: 1,
      pageSize: 10,
    };

    req.query = { page: '1', pageSize: '10' };
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);
    vi.mocked(listPlotsService).mockResolvedValue(mockResult as any);
    vi.mocked(sanitizeResponse).mockImplementation((data) => data);

    await listPlots(req as any, res);

    expect(listPlotsService).toHaveBeenCalledWith(
      'data-layer-123',
      [],
      1,
      10,
      false
    );
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith({
      data: mockResult.plots,
      pagination: {
        total: 2,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      },
    });
  });

  it('should return 200 with plots when select=true is provided', async () => {
    const mockPlots = [
      { id: 'plot1', name: 'Plot 1' },
      { id: 'plot2', name: 'Plot 2' },
    ];

    req.query = { select: 'true' };
    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: { sub: 'test-user-id' },
    } as any);
    vi.mocked(listPlotsService).mockResolvedValue(mockPlots);
    vi.mocked(sanitizeResponse).mockImplementation((data) => data);

    await listPlots(req as any, res);

    expect(listPlotsService).toHaveBeenCalledWith(
      'data-layer-123',
      [],
      undefined,
      undefined,
      true
    );
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(mockPlots);
  });
});

describe('findDataLayerByName controller', () => {
  let req: MockRequest;
  let res: FastifyReply;
  let sendMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sendMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ send: sendMock });
    req = {
      raw: { context: {} },
      params: {
        dataLayerId: 'data-layer-123',
        plotName: 'Test Plot',
      },
    } as unknown as MockRequest;
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();
  });

  it('should return 400 if dataLayerId is missing', async () => {
    req.params = { plotName: 'Test Plot' } as PlotParams;

    await findDataLayerByName(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error fetching plot by name',
      details: 'dataLayerId and plotName are required',
    });
  });

  it('should return 400 if plotName is missing', async () => {
    req.params = { dataLayerId: 'data-layer-123' } as PlotParams;

    await findDataLayerByName(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error fetching plot by name',
      details: 'dataLayerId and plotName are required',
    });
  });

  it('should return 200 with an empty array if plot is not found', async () => {
    vi.mocked(findPlotByNameService).mockResolvedValue(null);
    vi.mocked(sanitizeResponse).mockImplementation((data) => data);

    await findDataLayerByName(req as any, res);

    expect(findPlotByNameService).toHaveBeenCalledWith(
      'data-layer-123',
      'Test Plot'
    );
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith([]);
  });

  it('should return 200 with the sanitized plot if found', async () => {
    const mockPlot = { id: 'plot-id-789', name: 'Test Plot' };
    const sanitizedPlot = { id: 'plot-id-789', name: 'Test Plot' };
    vi.mocked(findPlotByNameService).mockResolvedValue(mockPlot as any);
    vi.mocked(sanitizeResponse).mockReturnValue(sanitizedPlot);

    await findDataLayerByName(req as any, res);

    expect(findPlotByNameService).toHaveBeenCalledWith(
      'data-layer-123',
      'Test Plot'
    );
    expect(sanitizeResponse).toHaveBeenCalledWith(mockPlot);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith([sanitizedPlot]);
  });

  it('should handle DataLayer not found error and return 400', async () => {
    vi.mocked(findPlotByNameService).mockRejectedValue(
      new Error('DataLayer not found')
    );

    await findDataLayerByName(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error fetching plot by name',
      details: 'DataLayer not found',
    });
  });

  it('should handle database errors and return 500', async () => {
    vi.mocked(findPlotByNameService).mockRejectedValue(
      new Error('Database connection error')
    );

    await findDataLayerByName(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error fetching plot by name',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    vi.mocked(findPlotByNameService).mockRejectedValue('fail-string');

    await findDataLayerByName(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error fetching plot by name',
    });
  });
});

describe('listPlotById controller', () => {
  let req: MockRequest;
  let res: FastifyReply;
  let sendMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sendMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ send: sendMock });
    req = {
      raw: { context: {} },
      params: {
        dataLayerId: 'data-layer-123',
        plotId: 'plot-id-456',
      },
    } as unknown as MockRequest;
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();
  });

  it('should return 400 if dataLayerId is missing', async () => {
    req.params = { plotId: 'plot-id-456' } as PlotParams;

    await listPlotById(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error fetching plot by Id',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should return 400 if plotId is missing', async () => {
    req.params = { dataLayerId: 'data-layer-123' } as PlotParams;

    await listPlotById(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error fetching plot by Id',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should return 200 with the plot by ID', async () => {
    const mockPlot = { id: 'plot-id-456', name: 'Specific Plot' };
    vi.mocked(listPlotByIdService).mockResolvedValue(mockPlot as any);
    vi.mocked(sanitizeResponse).mockImplementation((data) => data);

    await listPlotById(req as any, res);

    expect(listPlotByIdService).toHaveBeenCalledWith(
      'data-layer-123',
      'plot-id-456'
    );
    expect(sanitizeResponse).toHaveBeenCalledWith(mockPlot);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(mockPlot);
  });

  it('should handle Plot not found error and return 400', async () => {
    vi.mocked(listPlotByIdService).mockRejectedValue(
      new Error('Plot not found')
    );

    await listPlotById(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error fetching plot by Id',
      details: 'Plot not found',
    });
  });

  it('should handle DataLayer not found error and return 400', async () => {
    vi.mocked(listPlotByIdService).mockRejectedValue(
      new Error('DataLayer not found')
    );

    await listPlotById(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error fetching plot by Id',
      details: 'DataLayer not found',
    });
  });

  it('should handle generic errors and return 500', async () => {
    vi.mocked(listPlotByIdService).mockRejectedValue(
      new Error('Something went wrong')
    );

    await listPlotById(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error fetching plot by Id',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    vi.mocked(listPlotByIdService).mockRejectedValue('fail-string');

    await listPlotById(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error fetching plot by Id',
    });
  });
});
describe('updatePlot controller', () => {
  let req: MockRequest;
  let res: FastifyReply;
  let sendMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;
  let transactionMock: Transaction;

  beforeEach(() => {
    sendMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ send: sendMock });
    transactionMock = {
      commit: vi.fn(),
      rollback: vi.fn(),
      afterCommit: vi.fn(),
      LOCK: {} as any,
    } as unknown as Transaction;
    req = {
      raw: { context: {} },
      body: {
        name: 'Updated Plot',
        associationType: 'bar',
        plotType: 'bar',
        configuration: { x: 'columnA', y: 'columnB' },
      },
      params: {
        dataLayerId: 'data-layer-123',
        plotId: 'plot-id-456',
      },
      cookies: {
        access_token: ACCESS_TOKEN_MOCK,
      },
    } as unknown as MockRequest;
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();
    vi.mocked((Plot.sequelize as any).transaction).mockResolvedValue(
      transactionMock
    );
  });

  it('should return 400 if dataLayerId is missing', async () => {
    req.params = { plotId: 'plot-id-456' } as PlotParams;

    await updatePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating plot',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should return 400 if plotId is missing', async () => {
    req.params = { dataLayerId: 'data-layer-123' } as PlotParams;

    await updatePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating plot',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should return 200 with the updated plot', async () => {
    const mockUserInfo = { sub: 'user-123' };
    const updatedPlot = {
      id: 'plot-id-456',
      name: 'Updated Plot',
      dataLayerId: 'data-layer-123',
      userId: 'user-123',
    };
    const sanitizedPlot = {
      id: 'plot-id-456',
      name: 'Updated Plot',
      dataLayerId: 'data-layer-123',
    };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updatePlotService).mockResolvedValue(updatedPlot as any);
    vi.mocked(sanitizeResponse).mockReturnValue(sanitizedPlot);

    await updatePlot(req as any, res);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(ACCESS_TOKEN_MOCK);
    expect(updatePlotService).toHaveBeenCalledWith(
      req.body,
      'data-layer-123',
      'user-123',
      'plot-id-456'
    );
    expect(sanitizeResponse).toHaveBeenCalledWith(updatedPlot);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(sanitizedPlot);
  });

  it('should handle errors from authProvider and return 500', async () => {
    vi.mocked(authProvider.getUserInfo).mockRejectedValue(
      new Error('Auth failed')
    );

    await updatePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating plot',
    });
  });

  it('should handle DataLayer not found error from updatePlotService and return 400', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updatePlotService).mockRejectedValue(
      new Error('DataLayer not found')
    );

    await updatePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating plot',
      details: 'Plot or DataLayer not found',
    });
  });

  it('should handle Plot not found error from updatePlotService and return 400', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updatePlotService).mockRejectedValue(new Error('Plot not found'));

    await updatePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating plot',
      details: 'Plot or DataLayer not found',
    });
  });

  it('should handle generic errors from updatePlotService and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updatePlotService).mockRejectedValue(new Error('Service failed'));

    await updatePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating plot',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updatePlotService).mockRejectedValue('fail-string');

    await updatePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating plot',
    });
  });

  it('should handle missing access_token in cookies', async () => {
    req.cookies = {};

    await updatePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating plot',
    });
  });

  it('should handle undefined cookies', async () => {
    req.cookies = undefined as any;

    await updatePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating plot',
    });
  });

  it('should handle null dataLayerId', async () => {
    req.params = {
      dataLayerId: null,
      plotId: 'mock-plot-id',
    } as unknown as PlotParams;

    await updatePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating plot',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should handle missing params object', async () => {
    req.params = undefined as any;

    await updatePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating plot',
    });
  });
});

describe('deletePlot controller', () => {
  let req: MockRequest;
  let res: FastifyReply;
  let sendMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;
  let mockTransaction: any;

  beforeEach(() => {
    mockTransaction = {
      commit: vi.fn(),
      rollback: vi.fn(),
    };
    sendMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ send: sendMock });
    req = {
      raw: { context: {} },
      params: {
        dataLayerId: 'data-layer-123',
        plotId: 'plot-id-456',
      },
      cookies: {
        access_token: ACCESS_TOKEN_MOCK,
      },
    } as unknown as MockRequest;
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();

    (DataLayer.sequelize as any) = {
      transaction: vi.fn().mockResolvedValue(mockTransaction),
    };
  });

  it('should return 400 if dataLayerId is missing', async () => {
    req.params = { plotId: 'plot-id-456' } as PlotParams;

    await deletePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting plot',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should return 400 if plotId is missing', async () => {
    req.params = { dataLayerId: 'data-layer-123' } as PlotParams;

    await deletePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting plot',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should return 204 if plot is deleted successfully', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deletePlotService).mockResolvedValue(true);

    await deletePlot(req as any, res);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(ACCESS_TOKEN_MOCK);
    expect(deletePlotService).toHaveBeenCalledWith(
      'data-layer-123',
      'plot-id-456',
      'user-123',
      mockTransaction
    );
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT
    );
    expect(sendMock).toHaveBeenCalledWith();
  });

  it('should handle errors from authProvider and return 500', async () => {
    vi.mocked(authProvider.getUserInfo).mockRejectedValue(
      new Error('Auth failed')
    );

    await deletePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting plot',
    });
  });

  it('should handle DataLayer not found error from deletePlotService and return 400', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deletePlotService).mockRejectedValue(
      new Error('DataLayer not found')
    );

    await deletePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting plot',
      details: 'Plot or DataLayer not found',
    });
  });

  it('should handle Plot not found error from deletePlotService and return 400', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deletePlotService).mockRejectedValue(new Error('Plot not found'));

    await deletePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting plot',
      details: 'Plot or DataLayer not found',
    });
  });

  it('should handle generic errors from deletePlotService and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deletePlotService).mockRejectedValue(new Error('Service failed'));

    await deletePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting plot',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deletePlotService).mockRejectedValue('fail-string');

    await deletePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting plot',
    });
  });

  it('should handle missing access_token in cookies', async () => {
    req.cookies = {};

    await deletePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting plot',
    });
  });

  it('should handle undefined cookies', async () => {
    req.cookies = undefined as any;

    await deletePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting plot',
    });
  });

  it('should handle null dataLayerId', async () => {
    req.params = {
      dataLayerId: null,
      plotId: 'mock-plot-id',
    } as unknown as PlotParams;

    await deletePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting plot',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should handle missing params object', async () => {
    req.params = undefined as any;

    await deletePlot(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting plot',
    });
  });
});

describe('exportPlotAsDataFile', () => {
  let req: any;
  let res: FastifyReply;
  let statusMock: ReturnType<typeof vi.fn>;
  let sendMock: ReturnType<typeof vi.fn>;
  let headerMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    statusMock = vi.fn().mockReturnThis();
    sendMock = vi.fn();
    headerMock = vi.fn().mockReturnThis();

    req = {
      raw: { context: {} },
      params: {
        dataLayerId: 'mock-data-layer-id',
        plotId: 'mock-plot-id',
      },
      query: {
        format: 'json',
      },
      log: {
        error: vi.fn(),
      },
    };

    res = {
      status: statusMock,
      send: sendMock,
      header: headerMock,
    } as unknown as FastifyReply;
  });

  it('should export plot data successfully in JSON format', async () => {
    const mockExportData = {
      data: '{"test": "data"}',
      mimeType: 'application/json; charset=utf-8',
      fileName: 'plot-test-data.json',
    };

    vi.mocked(exportPlotAsDataFileService).mockResolvedValue(mockExportData);

    await exportPlotAsDataFile(req, res);

    expect(exportPlotAsDataFileService).toHaveBeenCalledWith(
      'mock-data-layer-id',
      'mock-plot-id',
      'json'
    );
    expect(headerMock).toHaveBeenCalledWith(
      'Content-Type',
      'application/json; charset=utf-8'
    );
    expect(headerMock).toHaveBeenCalledWith(
      'Content-Disposition',
      'attachment; filename="plot-test-data.json"; filename*=UTF-8\'\'plot-test-data.json'
    );
    expect(headerMock).toHaveBeenCalledWith('Cache-Control', 'no-cache');
    expect(headerMock).toHaveBeenCalledWith(
      'X-Content-Type-Options',
      'nosniff'
    );
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(sanitizeResponse('{"test": "data"}'));
  });

  it('should export plot data successfully in CSV format', async () => {
    req.query.format = 'csv';

    const mockExportData = {
      data: 'column1,column2\nvalue1,value2',
      mimeType: 'text/csv; charset=utf-8',
      fileName: 'plot-test-data.csv',
    };

    vi.mocked(exportPlotAsDataFileService).mockResolvedValue(mockExportData);

    await exportPlotAsDataFile(req, res);

    expect(exportPlotAsDataFileService).toHaveBeenCalledWith(
      'mock-data-layer-id',
      'mock-plot-id',
      'csv'
    );
    expect(headerMock).toHaveBeenCalledWith(
      'Content-Type',
      'text/csv; charset=utf-8'
    );
    expect(headerMock).toHaveBeenCalledWith(
      'Content-Disposition',
      'attachment; filename="plot-test-data.csv"; filename*=UTF-8\'\'plot-test-data.csv'
    );
    expect(headerMock).toHaveBeenCalledWith('Cache-Control', 'no-cache');
    expect(headerMock).toHaveBeenCalledWith(
      'X-Content-Type-Options',
      'nosniff'
    );
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(
      sanitizeResponse('column1,column2\nvalue1,value2')
    );
  });

  it('should export plot data successfully in XML format', async () => {
    req.query.format = 'xml';

    const mockExportData = {
      data: '<root><item>test</item></root>',
      mimeType: 'application/xml; charset=utf-8',
      fileName: 'plot-test-data.xml',
    };

    vi.mocked(exportPlotAsDataFileService).mockResolvedValue(mockExportData);

    await exportPlotAsDataFile(req, res);

    expect(exportPlotAsDataFileService).toHaveBeenCalledWith(
      'mock-data-layer-id',
      'mock-plot-id',
      'xml'
    );
    expect(headerMock).toHaveBeenCalledWith(
      'Content-Type',
      'application/xml; charset=utf-8'
    );
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
  });

  it('should handle uppercase format by normalizing to lowercase', async () => {
    req.query.format = 'JSON';

    const mockExportData = {
      data: '{"test": "data"}',
      mimeType: 'application/json; charset=utf-8',
      fileName: 'plot-test-data.json',
    };

    vi.mocked(exportPlotAsDataFileService).mockResolvedValue(mockExportData);

    await exportPlotAsDataFile(req, res);

    expect(exportPlotAsDataFileService).toHaveBeenCalledWith(
      'mock-data-layer-id',
      'mock-plot-id',
      'json'
    );
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
  });

  it('should return 400 for invalid format', async () => {
    req.query.format = 'invalid-format';

    await exportPlotAsDataFile(req, res);

    expect(exportPlotAsDataFileService).not.toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Invalid format',
      details: expect.stringContaining('invalid-format'),
    });
  });

  it('should return 404 when plot is not found', async () => {
    vi.mocked(exportPlotAsDataFileService).mockRejectedValue(
      new Error('Plot not found')
    );

    await exportPlotAsDataFile(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND
    );
    expect(sendMock).toHaveBeenCalledWith(
      sanitizeResponse({
        error: 'Not Found',
        details: 'Plot not found',
      })
    );
  });

  it('should return 404 when DataLayer is not found', async () => {
    vi.mocked(exportPlotAsDataFileService).mockRejectedValue(
      new Error('DataLayer not found')
    );

    await exportPlotAsDataFile(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND
    );
    expect(sendMock).toHaveBeenCalledWith(
      sanitizeResponse({
        error: 'Not Found',
        details: 'DataLayer not found',
      })
    );
  });

  it('should return 500 for unknown errors', async () => {
    vi.mocked(exportPlotAsDataFileService).mockRejectedValue(
      new Error('Database connection error')
    );

    await exportPlotAsDataFile(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error exporting plot data',
    });
  });

  it('should handle non-Error exceptions', async () => {
    vi.mocked(exportPlotAsDataFileService).mockRejectedValue(
      'String error message'
    );

    await exportPlotAsDataFile(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error exporting plot data',
    });
  });

  // Removed test: "should log errors" - controller now uses serializeErrorForLogging
  // it('should log errors', async () => {
  //   const error = new Error('Test error');
  //   vi.mocked(exportPlotAsDataFileService).mockRejectedValue(error);
  //
  //   await exportPlotAsDataFile(req, res);
  //
  //   expect(req.log.error).toHaveBeenCalledWith(error);
  // });
});

describe('exportPlotAsImage', () => {
  let req: any;
  let res: FastifyReply;
  let statusMock: ReturnType<typeof vi.fn>;
  let sendMock: ReturnType<typeof vi.fn>;
  let headerMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    statusMock = vi.fn().mockReturnThis();
    sendMock = vi.fn();
    headerMock = vi.fn().mockReturnThis();

    req = {
      raw: { context: {} },
      params: {
        dataLayerId: 'mock-data-layer-id',
        plotId: 'mock-plot-id',
      },
      query: {
        format: 'png',
      },
      log: {
        error: vi.fn(),
      },
    };

    res = {
      status: statusMock,
      send: sendMock,
      header: headerMock,
    } as unknown as FastifyReply;
  });

  it('should export plot as PNG image successfully', async () => {
    const mockImageBuffer = Buffer.from('mock-png-image-data');
    vi.mocked(exportPlotAsImageService).mockResolvedValue(mockImageBuffer);

    await exportPlotAsImage(req, res);

    expect(exportPlotAsImageService).toHaveBeenCalledWith(
      'mock-data-layer-id',
      'mock-plot-id',
      'png',
      undefined,
      undefined
    );
    expect(headerMock).toHaveBeenCalledWith('Content-Type', 'image/png');
    expect(headerMock).toHaveBeenCalledWith(
      'Content-Disposition',
      'attachment; filename="plot_mock-plot-id.png"'
    );
    expect(headerMock).toHaveBeenCalledWith('Cache-Control', 'no-cache');
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(mockImageBuffer);
  });

  it('should export plot as JPEG image successfully', async () => {
    req.query.format = 'jpeg';
    const mockImageBuffer = Buffer.from('mock-jpeg-image-data');
    vi.mocked(exportPlotAsImageService).mockResolvedValue(mockImageBuffer);

    await exportPlotAsImage(req, res);

    expect(exportPlotAsImageService).toHaveBeenCalledWith(
      'mock-data-layer-id',
      'mock-plot-id',
      'jpeg',
      undefined,
      undefined
    );
    expect(headerMock).toHaveBeenCalledWith('Content-Type', 'image/jpeg');
    expect(headerMock).toHaveBeenCalledWith(
      'Content-Disposition',
      'attachment; filename="plot_mock-plot-id.jpg"'
    );
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(mockImageBuffer);
  });

  it('should export plot as SVG image successfully', async () => {
    req.query.format = 'svg';
    const mockImageBuffer = Buffer.from('<svg>mock-svg-content</svg>');
    vi.mocked(exportPlotAsImageService).mockResolvedValue(mockImageBuffer);

    await exportPlotAsImage(req, res);

    expect(exportPlotAsImageService).toHaveBeenCalledWith(
      'mock-data-layer-id',
      'mock-plot-id',
      'svg',
      undefined,
      undefined
    );
    expect(headerMock).toHaveBeenCalledWith('Content-Type', 'image/svg+xml');
    expect(headerMock).toHaveBeenCalledWith(
      'Content-Disposition',
      'attachment; filename="plot_mock-plot-id.svg"'
    );
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(mockImageBuffer);
  });

  it('should handle uppercase format by normalizing to lowercase', async () => {
    req.query.format = 'PNG';
    const mockImageBuffer = Buffer.from('mock-image-data');
    vi.mocked(exportPlotAsImageService).mockResolvedValue(mockImageBuffer);

    await exportPlotAsImage(req, res);

    expect(exportPlotAsImageService).toHaveBeenCalledWith(
      'mock-data-layer-id',
      'mock-plot-id',
      'png',
      undefined,
      undefined
    );
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
  });

  it('should return 400 if dataLayerId is missing', async () => {
    req.params = { plotId: 'mock-plot-id' };

    await exportPlotAsImage(req, res);

    expect(exportPlotAsImageService).not.toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error exporting plot as image',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should return 400 if plotId is missing', async () => {
    req.params = { dataLayerId: 'mock-data-layer-id' };

    await exportPlotAsImage(req, res);

    expect(exportPlotAsImageService).not.toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error exporting plot as image',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should return 400 for invalid image format', async () => {
    req.query.format = 'invalid-format';

    await exportPlotAsImage(req, res);

    expect(exportPlotAsImageService).not.toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Invalid format',
      details: expect.stringContaining('invalid-format'),
    });
  });

  it('should return 400 for unsupported image format like PDF', async () => {
    req.query.format = 'pdf';

    await exportPlotAsImage(req, res);

    expect(exportPlotAsImageService).not.toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Invalid format',
      details: expect.stringContaining('pdf'),
    });
  });

  it('should return 500 when exportPlotAsImageService throws error', async () => {
    const error = new Error('Failed to generate chart image');
    vi.mocked(exportPlotAsImageService).mockRejectedValue(error);

    await exportPlotAsImage(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error exporting plot as image',
    });
  });

  // Removed test: "should log errors when export fails" - controller now uses serializeErrorForLogging
  // it('should log errors when export fails', async () => {
  //   const error = new Error('Rendering error');
  //   vi.mocked(exportPlotAsImageService).mockRejectedValue(error);
  //
  //   await exportPlotAsImage(req, res);
  //
  //   expect(req.log.error).toHaveBeenCalledWith(error);
  // });

  it('should handle service errors gracefully', async () => {
    vi.mocked(exportPlotAsImageService).mockRejectedValue(
      new Error('Plot not found')
    );

    await exportPlotAsImage(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error exporting plot as image',
    });
  });

  it('should handle non-Error exceptions', async () => {
    vi.mocked(exportPlotAsImageService).mockRejectedValue(
      'String error message'
    );

    await exportPlotAsImage(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error exporting plot as image',
    });
  });

  it('should pass width and height parameters when provided', async () => {
    req.query = { format: 'png', width: 1024, height: 768 };
    const mockImageBuffer = Buffer.from('mock-image-data');
    vi.mocked(exportPlotAsImageService).mockResolvedValue(mockImageBuffer);

    await exportPlotAsImage(req, res);

    expect(exportPlotAsImageService).toHaveBeenCalledWith(
      'mock-data-layer-id',
      'mock-plot-id',
      'png',
      1024,
      768
    );
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
  });

  it('should handle only width parameter', async () => {
    req.query = { format: 'png', width: 1920 };
    const mockImageBuffer = Buffer.from('mock-image-data');
    vi.mocked(exportPlotAsImageService).mockResolvedValue(mockImageBuffer);

    await exportPlotAsImage(req, res);

    expect(exportPlotAsImageService).toHaveBeenCalledWith(
      'mock-data-layer-id',
      'mock-plot-id',
      'png',
      1920,
      undefined
    );
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
  });

  it('should handle only height parameter', async () => {
    req.query = { format: 'png', height: 1080 };
    const mockImageBuffer = Buffer.from('mock-image-data');
    vi.mocked(exportPlotAsImageService).mockResolvedValue(mockImageBuffer);

    await exportPlotAsImage(req, res);

    expect(exportPlotAsImageService).toHaveBeenCalledWith(
      'mock-data-layer-id',
      'mock-plot-id',
      'png',
      undefined,
      1080
    );
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
  });
});

describe('checkPlotDependencies controller', () => {
  let req: MockRequest;
  let res: FastifyReply;
  let sendMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    sendMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ send: sendMock });
    req = {
      raw: { context: {} },
      params: {
        dataLayerId: 'mock-data-layer-id',
        plotId: 'mock-plot-id',
      },
    } as unknown as MockRequest;
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();
  });

  it('should return 400 if dataLayerId is missing', async () => {
    req.params = { plotId: 'mock-plot-id' } as PlotParams;

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error checking plot dependencies',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should return 400 if plotId is missing', async () => {
    req.params = { dataLayerId: 'mock-data-layer-id' } as PlotParams;

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error checking plot dependencies',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should return 400 if both dataLayerId and plotId are missing', async () => {
    req.params = {} as PlotParams;

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error checking plot dependencies',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should return 400 if dataLayerId is empty string', async () => {
    req.params = {
      dataLayerId: '',
      plotId: 'mock-plot-id',
    } as PlotParams;

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error checking plot dependencies',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should return 400 if plotId is empty string', async () => {
    req.params = {
      dataLayerId: 'mock-data-layer-id',
      plotId: '',
    } as PlotParams;

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error checking plot dependencies',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should return 400 if both dataLayerId and plotId are empty strings', async () => {
    req.params = {
      dataLayerId: '',
      plotId: '',
    } as PlotParams;

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error checking plot dependencies',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should return hasDependencies true when plot has maps', async () => {
    const mockDependencies = {
      Plot: {
        Maps: [
          {
            id: 'map-1',
            name: 'Map 1',
          },
        ],
      },
    };

    vi.mocked(checkPlotDependenciesService).mockResolvedValue(
      mockDependencies as any
    );

    await checkPlotDependencies(req as any, res);

    expect(checkPlotDependenciesService).toHaveBeenCalledWith(
      'mock-data-layer-id',
      'mock-plot-id'
    );
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith({
      hasDependencies: true,
      dependencies: mockDependencies,
    });
  });

  it('should return hasDependencies false when plot has no maps', async () => {
    const mockDependencies = {
      Plot: {
        Maps: [],
      },
    };

    vi.mocked(checkPlotDependenciesService).mockResolvedValue(
      mockDependencies as any
    );

    await checkPlotDependencies(req as any, res);

    expect(checkPlotDependenciesService).toHaveBeenCalledWith(
      'mock-data-layer-id',
      'mock-plot-id'
    );
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith({
      hasDependencies: false,
      dependencies: null,
    });
  });

  it('should return hasDependencies false when dependencies are null', async () => {
    vi.mocked(checkPlotDependenciesService).mockResolvedValue(null);

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith({
      hasDependencies: false,
      dependencies: null,
    });
  });

  it('should return hasDependencies false when Plot.Maps is undefined', async () => {
    const mockDependencies = {
      Plot: {},
    };

    vi.mocked(checkPlotDependenciesService).mockResolvedValue(
      mockDependencies as any
    );

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith({
      hasDependencies: false,
      dependencies: null,
    });
  });

  it('should handle Plot not found error and return 404', async () => {
    vi.mocked(checkPlotDependenciesService).mockRejectedValue(
      new Error('Plot not found')
    );

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error checking Plot dependencies',
      details: 'Plot or DataLayer not found',
    });
  });

  it('should handle DataLayer not found error and return 404', async () => {
    vi.mocked(checkPlotDependenciesService).mockRejectedValue(
      new Error('DataLayer not found')
    );

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error checking Plot dependencies',
      details: 'Plot or DataLayer not found',
    });
  });

  it('should handle validation error and return 400', async () => {
    vi.mocked(checkPlotDependenciesService).mockRejectedValue(
      new Error('Invalid plotId is required')
    );

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error checking Plot dependencies',
      details: 'Id is required',
    });
  });

  it('should handle unknown errors and return 500', async () => {
    vi.mocked(checkPlotDependenciesService).mockRejectedValue(
      new Error('Unknown database error')
    );

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error checking plot dependencies',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    vi.mocked(checkPlotDependenciesService).mockRejectedValue(
      'String error message'
    );

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error checking plot dependencies',
    });
  });

  it('should return hasDependencies true with multiple maps', async () => {
    const mockDependencies = {
      Plot: {
        Maps: [
          {
            id: 'map-1',
            name: 'Map 1',
          },
          {
            id: 'map-2',
            name: 'Map 2',
          },
          {
            id: 'map-3',
            name: 'Map 3',
          },
        ],
      },
    };

    vi.mocked(checkPlotDependenciesService).mockResolvedValue(
      mockDependencies as any
    );

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith({
      hasDependencies: true,
      dependencies: mockDependencies,
    });
  });

  it('should handle null dataLayerId and return 400', async () => {
    req.params = {
      dataLayerId: null,
      plotId: 'mock-plot-id',
    } as unknown as PlotParams;

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error checking plot dependencies',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should handle null plotId and return 400', async () => {
    req.params = {
      dataLayerId: 'mock-data-layer-id',
      plotId: null,
    } as unknown as PlotParams;

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error checking plot dependencies',
      details: 'dataLayerId and plotId are required',
    });
  });

  it('should handle undefined params and return error', async () => {
    req.params = undefined as any;

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error checking plot dependencies',
    });
  });

  it('should handle missing params object gracefully', async () => {
    req = { raw: { context: {} } } as unknown as MockRequest;

    await checkPlotDependencies(req as any, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error checking plot dependencies',
    });
  });
});
