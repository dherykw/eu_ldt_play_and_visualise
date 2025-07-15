import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPlot } from '../../../src/controllers/plot.controller';
import { authProvider } from '../../../src/providers/provider-resolver';
import { createPlotService } from '../../../src/services/plot.service';
import { PlotBody, PlotParams } from '../../../src/types/plots.type';
import { sanitizeResponse } from '../../../src/utils/sanitizeResponse';
import { ACCESS_TOKEN_MOCK } from '../../constants';

vi.mock('../../../src/services/plot.service');
vi.mock('../../../src/providers/provider-resolver');
vi.mock('../../../src/utils/sanitizeResponse');

interface MockRequest extends FastifyRequest {
  body: PlotBody;
  params: PlotParams;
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
