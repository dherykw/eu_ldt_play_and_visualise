import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { Transaction } from 'sequelize';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createPlot,
  deletePlot,
  findDataLayerByName,
  listPlotById,
  listPlots,
  updatePlot,
} from '../../../src/controllers/plot.controller';
import { Plot } from '../../../src/models/plot.model';
import { authProvider } from '../../../src/providers/provider-resolver';
import {
  createPlotService,
  deletePlotService,
  findPlotByNameService,
  listPlotByIdService,
  listPlotsService,
  updatePlotService,
} from '../../../src/services/plot.service';
import {
  PlotBody,
  PlotListRoute,
  PlotParams,
} from '../../../src/types/plots.type';
import { sanitizeResponse } from '../../../src/utils/sanitizeResponse';
import { ACCESS_TOKEN_MOCK } from '../../constants';

vi.mock('../../../src/services/plot.service');
vi.mock('../../../src/providers/provider-resolver');
vi.mock('../../../src/utils/sanitizeResponse');
vi.mock('../../../src/models/plot.model', () => ({
  Plot: {
    sequelize: {
      transaction: vi.fn(),
    },
  },
}));

interface MockRequest extends FastifyRequest {
  body: PlotBody;
  params: PlotParams;
  query: PlotListRoute['Querystring'];
  cookies: {
    access_token?: string;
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

    await createPlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId is required',
    });
  });

  it('should return 400 if dataLayerId is undefined', async () => {
    req.params = {
      dataLayerId: undefined,
      plotId: 'mock-plot-id',
    } as unknown as PlotParams;

    await createPlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId is required',
    });
  });

  it('should return 400 if dataLayerId is empty string', async () => {
    req.params = { dataLayerId: '', plotId: 'mock-plot-id' } as PlotParams;

    await createPlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId is required',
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
    vi.mocked(createPlotService).mockResolvedValue(createdPlot);
    vi.mocked(sanitizeResponse).mockReturnValue(sanitizedPlot);

    await createPlot(req, res);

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

    await createPlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating plot',
      details: 'Auth failed',
    });
  });

  it('should handle errors from createPlotService and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(createPlotService).mockRejectedValue(new Error('Service failed'));

    await createPlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating plot',
      details: 'Service failed',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(createPlotService).mockRejectedValue('fail-string');

    await createPlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error creating plot',
      details: 'Unknown error',
    });
  });

  it('should handle missing access_token in cookies', async () => {
    req.cookies = {};

    await createPlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Error creating plot',
        details: expect.any(String),
      })
    );
  });

  it('should handle undefined cookies', async () => {
    req.cookies = undefined as any;

    await createPlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Error creating plot',
        details: expect.any(String),
      })
    );
  });

  it('should handle null dataLayerId', async () => {
    req.params = {
      dataLayerId: null,
      plotId: 'mock-plot-id',
    } as unknown as PlotParams;

    await createPlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId is required',
    });
  });

  it('should handle missing params object', async () => {
    req.params = undefined as any;

    await createPlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Error creating plot',
        details: expect.any(String),
      })
    );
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
      params: {
        dataLayerId: 'data-layer-123',
      },
      query: {},
    } as unknown as MockRequest;
    res = { status: statusMock } as unknown as FastifyReply;
    vi.clearAllMocks();
  });

  it('should return 400 if dataLayerId is missing', async () => {
    req.params = { plotId: 'mock-plot-id' } as PlotParams;

    await listPlots(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId is required',
    });
  });

  it('should return 400 if dataLayerId is undefined', async () => {
    req.params = {
      dataLayerId: undefined,
      plotId: 'mock-plot-id',
    } as unknown as PlotParams;

    await listPlots(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId is required',
    });
  });

  it('should return 400 if dataLayerId is empty string', async () => {
    req.params = { dataLayerId: '', plotId: 'mock-plot-id' } as PlotParams;

    await listPlots(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId is required',
    });
  });

  it('should return 200 with a list of plots', async () => {
    const mockPlots = [
      { id: 'plot1', name: 'Plot 1' },
      { id: 'plot2', name: 'Plot 2' },
    ];
    vi.mocked(listPlotsService).mockResolvedValue(mockPlots);
    vi.mocked(sanitizeResponse).mockImplementation((data) => data);

    await listPlots(req, res);

    expect(listPlotsService).toHaveBeenCalledWith('data-layer-123', []);
    expect(sanitizeResponse).toHaveBeenCalledWith(mockPlots);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(mockPlots);
  });

  it('should return 200 with filtered plots if filters are provided', async () => {
    const mockPlots = [{ id: 'plot1', name: 'Plot 1' }];
    req.query.filters = JSON.stringify([{ field: 'name', value: 'Plot 1' }]);
    vi.mocked(listPlotsService).mockResolvedValue(mockPlots);
    vi.mocked(sanitizeResponse).mockImplementation((data) => data);

    await listPlots(req, res);

    expect(listPlotsService).toHaveBeenCalledWith('data-layer-123', [
      { field: 'name', value: 'Plot 1' },
    ]);
    expect(sanitizeResponse).toHaveBeenCalledWith(mockPlots);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(mockPlots);
  });

  it('should return 400 if filters format is invalid', async () => {
    req.query.filters = 'invalid-json';

    await listPlots(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Invalid filters format',
        details: expect.any(String),
      })
    );
  });

  it('should handle DataLayer not found error and return 400', async () => {
    vi.mocked(listPlotsService).mockRejectedValue(
      new Error('DataLayer not found')
    );

    await listPlots(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Bad Request',
      details: 'DataLayer not found',
    });
  });

  it('should handle generic errors and return 500', async () => {
    vi.mocked(listPlotsService).mockRejectedValue(
      new Error('Something went wrong')
    );

    await listPlots(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error listing plots',
      details: 'Something went wrong',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    vi.mocked(listPlotsService).mockRejectedValue('fail-string');

    await listPlots(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error listing plots',
      details: 'Unknown error',
    });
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

    await findDataLayerByName(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId and plotName are required',
    });
  });

  it('should return 400 if plotName is missing', async () => {
    req.params = { dataLayerId: 'data-layer-123' } as PlotParams;

    await findDataLayerByName(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId and plotName are required',
    });
  });

  it('should return 200 with an empty array if plot is not found', async () => {
    vi.mocked(findPlotByNameService).mockResolvedValue(null);
    vi.mocked(sanitizeResponse).mockImplementation((data) => data);

    await findDataLayerByName(req, res);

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
    vi.mocked(findPlotByNameService).mockResolvedValue(mockPlot);
    vi.mocked(sanitizeResponse).mockReturnValue(sanitizedPlot);

    await findDataLayerByName(req, res);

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

    await findDataLayerByName(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Bad Request',
      details: 'DataLayer not found',
    });
  });

  it('should handle generic errors and return 500', async () => {
    vi.mocked(findPlotByNameService).mockRejectedValue(
      new Error('Something went wrong')
    );

    await findDataLayerByName(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error finding plot by name',
      details: 'Something went wrong',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    vi.mocked(findPlotByNameService).mockRejectedValue('fail-string');

    await findDataLayerByName(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error finding plot by name',
      details: 'Unknown error',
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

    await listPlotById(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId and plotId are required',
    });
  });

  it('should return 400 if plotId is missing', async () => {
    req.params = { dataLayerId: 'data-layer-123' } as PlotParams;

    await listPlotById(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId and plotId are required',
    });
  });

  it('should return 200 with the plot by ID', async () => {
    const mockPlot = { id: 'plot-id-456', name: 'Specific Plot' };
    vi.mocked(listPlotByIdService).mockResolvedValue(mockPlot);
    vi.mocked(sanitizeResponse).mockImplementation((data) => data);

    await listPlotById(req, res);

    expect(listPlotByIdService).toHaveBeenCalledWith(
      'data-layer-123',
      'plot-id-456'
    );
    expect(sanitizeResponse).toHaveBeenCalledWith(mockPlot);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(mockPlot);
  });

  it('should handle Plot not found error and return 404', async () => {
    vi.mocked(listPlotByIdService).mockRejectedValue(
      new Error('Plot not found')
    );

    await listPlotById(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NOT_FOUND
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Plot not found',
      details: 'Plot not found',
    });
  });

  it('should handle DataLayer not found error and return 400', async () => {
    vi.mocked(listPlotByIdService).mockRejectedValue(
      new Error('DataLayer not found')
    );

    await listPlotById(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Bad Request',
      details: 'DataLayer not found',
    });
  });

  it('should handle generic errors and return 500', async () => {
    vi.mocked(listPlotByIdService).mockRejectedValue(
      new Error('Something went wrong')
    );

    await listPlotById(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error retrieving plot',
      details: 'Something went wrong',
    });
  });

  it('should handle non-Error exceptions and return 500', async () => {
    vi.mocked(listPlotByIdService).mockRejectedValue('fail-string');

    await listPlotById(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error retrieving plot',
      details: 'Unknown error',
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

    await updatePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId and plotId are required',
    });
    expect(transactionMock.rollback).toHaveBeenCalled();
  });

  it('should return 400 if plotId is missing', async () => {
    req.params = { dataLayerId: 'data-layer-123' } as PlotParams;

    await updatePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId and plotId are required',
    });
    expect(transactionMock.rollback).toHaveBeenCalled();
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
    vi.mocked(updatePlotService).mockResolvedValue(updatedPlot);
    vi.mocked(sanitizeResponse).mockReturnValue(sanitizedPlot);

    await updatePlot(req, res);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(ACCESS_TOKEN_MOCK);
    expect(updatePlotService).toHaveBeenCalledWith(
      req.body,
      'data-layer-123',
      'user-123',
      'plot-id-456',
      transactionMock
    );
    expect(sanitizeResponse).toHaveBeenCalledWith(updatedPlot);
    expect(statusMock).toHaveBeenCalledWith(HTTP_CONSTANTS.HTTP_STATUS_OK);
    expect(sendMock).toHaveBeenCalledWith(sanitizedPlot);
    expect(transactionMock.commit).toHaveBeenCalled();
    expect(transactionMock.rollback).not.toHaveBeenCalled();
  });

  it('should handle errors from authProvider and return 500', async () => {
    vi.mocked(authProvider.getUserInfo).mockRejectedValue(
      new Error('Auth failed')
    );

    await updatePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating plot',
      details: 'Auth failed',
    });
    expect(transactionMock.rollback).toHaveBeenCalled();
  });

  it('should handle DataLayer not found error from updatePlotService and return 400', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updatePlotService).mockRejectedValue(
      new Error('DataLayer not found')
    );

    await updatePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Bad Request',
      details: 'DataLayer not found',
    });
    expect(transactionMock.rollback).toHaveBeenCalled();
  });

  it('should handle Plot not found error from updatePlotService and return 400', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updatePlotService).mockRejectedValue(new Error('Plot not found'));

    await updatePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Bad Request',
      details: 'Plot not found',
    });
    expect(transactionMock.rollback).toHaveBeenCalled();
  });

  it('should handle generic errors from updatePlotService and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updatePlotService).mockRejectedValue(new Error('Service failed'));

    await updatePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating plot',
      details: 'Service failed',
    });
    expect(transactionMock.rollback).toHaveBeenCalled();
  });

  it('should handle non-Error exceptions and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(updatePlotService).mockRejectedValue('fail-string');

    await updatePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error updating plot',
      details: 'Unknown error',
    });
    expect(transactionMock.rollback).toHaveBeenCalled();
  });

  it('should handle missing access_token in cookies', async () => {
    req.cookies = {};

    await updatePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Error updating plot',
        details: expect.any(String),
      })
    );
    expect(transactionMock.rollback).toHaveBeenCalled();
  });

  it('should handle undefined cookies', async () => {
    req.cookies = undefined as any;

    await updatePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Error updating plot',
        details: expect.any(String),
      })
    );
    expect(transactionMock.rollback).toHaveBeenCalled();
  });

  it('should handle null dataLayerId', async () => {
    req.params = {
      dataLayerId: null,
      plotId: 'mock-plot-id',
    } as unknown as PlotParams;

    await updatePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId and plotId are required',
    });
    expect(transactionMock.rollback).toHaveBeenCalled();
  });

  it('should handle missing params object', async () => {
    req.params = undefined as any;

    await updatePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Error updating plot',
        details: expect.any(String),
      })
    );
    expect(transactionMock.rollback).toHaveBeenCalled();
  });
});

describe('deletePlot controller', () => {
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

    await deletePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId and plotId are required',
    });
    expect(transactionMock.rollback).not.toHaveBeenCalled();
  });

  it('should return 400 if plotId is missing', async () => {
    req.params = { dataLayerId: 'data-layer-123' } as PlotParams;

    await deletePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId and plotId are required',
    });
    expect(transactionMock.rollback).not.toHaveBeenCalled();
  });

  it('should return 204 if plot is deleted successfully', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deletePlotService).mockResolvedValue(undefined);

    await deletePlot(req, res);

    expect(authProvider.getUserInfo).toHaveBeenCalledWith(ACCESS_TOKEN_MOCK);
    expect(deletePlotService).toHaveBeenCalledWith(
      'data-layer-123',
      'plot-id-456',
      'user-123',
      transactionMock
    );
    expect(transactionMock.commit).toHaveBeenCalled();
    expect(transactionMock.rollback).not.toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_NO_CONTENT
    );
    expect(sendMock).toHaveBeenCalledWith();
  });

  it('should handle errors from authProvider and return 500', async () => {
    vi.mocked(authProvider.getUserInfo).mockRejectedValue(
      new Error('Auth failed')
    );

    await deletePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting plot',
      details: 'Auth failed',
    });
    expect(transactionMock.rollback).toHaveBeenCalled();
  });

  it('should handle DataLayer not found error from deletePlotService and return 400', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deletePlotService).mockRejectedValue(
      new Error('DataLayer not found')
    );

    await deletePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Bad Request',
      details: 'DataLayer not found',
    });
    expect(transactionMock.rollback).toHaveBeenCalled();
  });

  it('should handle Plot not found error from deletePlotService and return 400', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deletePlotService).mockRejectedValue(new Error('Plot not found'));

    await deletePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Bad Request',
      details: 'Plot not found',
    });
    expect(transactionMock.rollback).toHaveBeenCalled();
  });

  it('should handle generic errors from deletePlotService and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deletePlotService).mockRejectedValue(new Error('Service failed'));

    await deletePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting plot',
      details: 'Service failed',
    });
    expect(transactionMock.rollback).toHaveBeenCalled();
  });

  it('should handle non-Error exceptions and return 500', async () => {
    const mockUserInfo = { sub: 'user-123' };

    vi.mocked(authProvider.getUserInfo).mockResolvedValue({
      userInfo: mockUserInfo,
    });
    vi.mocked(deletePlotService).mockRejectedValue('fail-string');

    await deletePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'Error deleting plot',
      details: 'Unknown error',
    });
    expect(transactionMock.rollback).toHaveBeenCalled();
  });

  it('should handle missing access_token in cookies', async () => {
    req.cookies = {};

    await deletePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Error deleting plot',
        details: expect.any(String),
      })
    );
    expect(transactionMock.rollback).toHaveBeenCalled();
  });

  it('should handle undefined cookies', async () => {
    req.cookies = undefined as any;

    await deletePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Error deleting plot',
        details: expect.any(String),
      })
    );
    expect(transactionMock.rollback).toHaveBeenCalled();
  });

  it('should handle null dataLayerId', async () => {
    req.params = {
      dataLayerId: null,
      plotId: 'mock-plot-id',
    } as unknown as PlotParams;

    await deletePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_BAD_REQUEST
    );
    expect(sendMock).toHaveBeenCalledWith({
      error: 'dataLayerId and plotId are required',
    });
    expect(transactionMock.rollback).not.toHaveBeenCalled();
  });

  it('should handle missing params object', async () => {
    req.params = undefined as any;

    await deletePlot(req, res);

    expect(statusMock).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR
    );
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Error deleting plot',
        details: expect.any(String),
      })
    );
    expect(transactionMock.rollback).toHaveBeenCalled();
  });
});
