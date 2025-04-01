import { FastifyReply, FastifyRequest } from 'fastify';
import {
  cpuLoadCheck,
  databaseCheck,
  diskCheck,
  evaluateStatus,
  memoryLoadCheck,
} from '../services/health-check.service.ts';
import { constants as HTTP_CONSTANTS } from 'http2';
import { HealthResult } from '../types/health-result.model.ts';

export async function healthCheck(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<HealthResult> {
  request.log.info('Health check');

  const checks = await Promise.all([
    databaseCheck(),
    diskCheck(),
    cpuLoadCheck(),
    memoryLoadCheck(),
  ]);

  return reply.status(HTTP_CONSTANTS.HTTP_STATUS_OK).send({
    status: evaluateStatus(checks),
    checks,
  });
}
