// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Anthony Leon
 */
import { FastifyReply, FastifyRequest } from 'fastify';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { healthCheck } from '../../../src/controllers/health-check.controller';
import * as healthCheckService from '../../../src/services/health-check.service';
import { HealthStatus } from '../../../src/types/health-status.enum';

import {
  cpuLoadCheckMockData,
  databaseCheckMockData,
  diskCheckMockData,
  memoryLoadCheckMockData,
} from '../../health-check-data.mock';

vi.mock('../../../src/utils/errorUtils.js', () => ({
  serializeErrorForLogging: vi.fn(),
}));

const mockRequest = (): Partial<FastifyRequest> => {
  return {
    log: {
      info: vi.fn(),
      child: vi.fn().mockReturnThis(),
      level: 'info',
      fatal: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
      debug: vi.fn(),
      trace: vi.fn(),
      silent: vi.fn().mockReturnValue(false),
      msgPrefix: '',
    },
    raw: {
      context: {},
    } as any,
  };
};

const mockReply = (): Partial<FastifyReply> => {
  return {
    status: vi.fn().mockReturnThis(),
    send: vi.fn(),
  };
};

beforeEach(() => {
  vi.clearAllMocks();

  vi.spyOn(healthCheckService, 'databaseCheck').mockResolvedValue(
    databaseCheckMockData
  );
  vi.spyOn(healthCheckService, 'diskCheck').mockResolvedValue(
    diskCheckMockData
  );
  vi.spyOn(healthCheckService, 'cpuLoadCheck').mockReturnValue(
    cpuLoadCheckMockData
  );
  vi.spyOn(healthCheckService, 'memoryLoadCheck').mockReturnValue(
    memoryLoadCheckMockData
  );
});

describe('healthCheckController', () => {
  test('should return a HEALTHY state when all checks are healthy', async () => {
    const request = mockRequest();
    const reply = mockReply();

    await healthCheck(request as FastifyRequest, reply as FastifyReply);

    expect(reply.send).toHaveBeenCalledWith({
      status: HealthStatus.HEALTHY,
      checks: [
        databaseCheckMockData,
        diskCheckMockData,
        cpuLoadCheckMockData,
        memoryLoadCheckMockData,
      ],
    });
  });

  test('should return a UNHEALTHY state when any check is unhealthy', async () => {
    const toEvaluate = {
      ...memoryLoadCheckMockData,
      status: HealthStatus.UNHEALTHY,
    };

    vi.spyOn(healthCheckService, 'memoryLoadCheck').mockReturnValue(toEvaluate);

    const request = mockRequest();
    const reply = mockReply();

    await healthCheck(request as FastifyRequest, reply as FastifyReply);

    expect(reply.send).toHaveBeenCalledWith({
      status: HealthStatus.UNHEALTHY,
      checks: [
        databaseCheckMockData,
        diskCheckMockData,
        cpuLoadCheckMockData,
        toEvaluate,
      ],
    });
  });

  test('should return a DEGRADED state when any check is degraded', async () => {
    const toEvaluate = {
      ...memoryLoadCheckMockData,
      status: HealthStatus.DEGRADED,
    };

    vi.spyOn(healthCheckService, 'memoryLoadCheck').mockReturnValue(toEvaluate);

    const request = mockRequest();
    const reply = mockReply();

    await healthCheck(request as FastifyRequest, reply as FastifyReply);

    expect(reply.send).toHaveBeenCalledWith({
      status: HealthStatus.DEGRADED,
      checks: [
        databaseCheckMockData,
        diskCheckMockData,
        cpuLoadCheckMockData,
        toEvaluate,
      ],
    });
  });

  test('should return status 500 when any check fails', async () => {
    vi.spyOn(healthCheckService, 'databaseCheck').mockRejectedValue(
      new Error('Failed')
    );

    const request = mockRequest();
    const reply = mockReply();

    await healthCheck(request as FastifyRequest, reply as FastifyReply);

    expect(reply.status).toHaveBeenCalledWith(500);

    expect(reply.send).toHaveBeenCalledWith({
      error: 'Unexpected error during health check',
    });
  });
});
