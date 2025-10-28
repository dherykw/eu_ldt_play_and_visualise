import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import {
  cpuLoadCheck,
  databaseCheck,
  diskCheck,
  evaluateStatus,
  memoryLoadCheck,
} from '../services/health-check.service.js';
import { HealthResult } from '../types/health-result.model.js';

export async function healthCheck(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<HealthResult> {
  try {
    request.log.info('Health check');

    const [databaseResult, diskResult] = await Promise.all([
      databaseCheck(),
      diskCheck(),
    ]);

    const cpuLoadResult = cpuLoadCheck();
    const memoryLoadResult = memoryLoadCheck();

    const checks = [
      databaseResult,
      diskResult,
      cpuLoadResult,
      memoryLoadResult,
    ];

    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
      status: evaluateStatus(checks),
      checks,
    });
  } catch (e) {
    request.log.error(e);
    return reply.status(HTTP_CONSTANTS.HTTP_STATUS_INTERNAL_SERVER_ERROR).send({
      error: 'Internal Server Error',
      message: 'Unexpected error during health check',
    });
  }
}
