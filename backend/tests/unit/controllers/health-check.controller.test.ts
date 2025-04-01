import { FastifyReply, FastifyRequest } from 'fastify';
import {
  cpuLoadCheck,
  databaseCheck,
  diskCheck,
  evaluateStatus,
  memoryLoadCheck,
} from '../../../src/services/health-check.service';
import { HealthStatus } from '../../../src/types/health-status.enum';
import { healthCheck } from '../../../src/controllers/health-check.controller';
import { constants as HTTP_CONSTANTS } from 'http2';

jest.mock('fastify', () => ({
  FastifyRequest: jest.fn(),
  FastifyReply: jest.fn(),
}));

let mockRequest: FastifyRequest;
let mockReply: FastifyReply;

jest.mock('../../../src/services/health-check.service');

describe('healthCheck', () => {
  beforeEach(() => {
    mockRequest = {
      log: {
        info: jest.fn(),
      },
    } as any;

    mockReply = {
      status: jest.fn().mockReturnThis(),
      send: jest.fn(),
    } as any;

    (databaseCheck as jest.Mock).mockResolvedValue({
      name: 'Database',
      status: HealthStatus.HEALTHY,
    });

    (diskCheck as jest.Mock).mockReturnValue({
      name: 'Disk',
      status: HealthStatus.HEALTHY,
    });

    (cpuLoadCheck as jest.Mock).mockReturnValue({
      name: 'CPU',
      status: HealthStatus.HEALTHY,
    });

    (memoryLoadCheck as jest.Mock).mockReturnValue({
      name: 'Memory',
      status: HealthStatus.HEALTHY,
    });
  });

  it('should return a HEALTHY state when all checks are healthy.', async () => {
    (evaluateStatus as jest.Mock).mockReturnValue(HealthStatus.HEALTHY);

    await healthCheck(mockRequest as FastifyRequest, mockReply as FastifyReply);

    expect(mockRequest.log.info).toHaveBeenCalledWith('Health check');
    expect(evaluateStatus).toHaveBeenCalledWith([
      { name: 'Database', status: HealthStatus.HEALTHY },
      { name: 'Disk', status: HealthStatus.HEALTHY },
      { name: 'CPU', status: HealthStatus.HEALTHY },
      { name: 'Memory', status: HealthStatus.HEALTHY },
    ]);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_OK
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      status: HealthStatus.HEALTHY,
      checks: [
        { name: 'Database', status: HealthStatus.HEALTHY },
        { name: 'Disk', status: HealthStatus.HEALTHY },
        { name: 'CPU', status: HealthStatus.HEALTHY },
        { name: 'Memory', status: HealthStatus.HEALTHY },
      ],
    });
  });

  it('should return an UNHEALTHY status if a check fails', async () => {
    (databaseCheck as jest.Mock).mockResolvedValue({
      name: 'Database',
      status: HealthStatus.UNHEALTHY,
    });
    (evaluateStatus as jest.Mock).mockReturnValue(HealthStatus.UNHEALTHY);

    await healthCheck(mockRequest as FastifyRequest, mockReply as FastifyReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_OK
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      status: HealthStatus.UNHEALTHY,
      checks: [
        { name: 'Database', status: HealthStatus.UNHEALTHY },
        { name: 'Disk', status: HealthStatus.HEALTHY },
        { name: 'CPU', status: HealthStatus.HEALTHY },
        { name: 'Memory', status: HealthStatus.HEALTHY },
      ],
    });
  });

  it('should return a DEGRADED status if a check is degraded', async () => {
    (diskCheck as jest.Mock).mockReturnValue({
      name: 'Disk',
      status: HealthStatus.DEGRADED,
    });
    (evaluateStatus as jest.Mock).mockReturnValue(HealthStatus.DEGRADED);

    await healthCheck(mockRequest as FastifyRequest, mockReply as FastifyReply);

    expect(mockReply.status).toHaveBeenCalledWith(
      HTTP_CONSTANTS.HTTP_STATUS_OK
    );
    expect(mockReply.send).toHaveBeenCalledWith({
      status: HealthStatus.DEGRADED,
      checks: [
        { name: 'Database', status: HealthStatus.HEALTHY },
        { name: 'Disk', status: HealthStatus.DEGRADED },
        { name: 'CPU', status: HealthStatus.HEALTHY },
        { name: 'Memory', status: HealthStatus.HEALTHY },
      ],
    });
  });
});
