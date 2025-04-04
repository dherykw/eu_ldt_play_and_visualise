import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'http2';
import {
  cpuLoadCheck,
  databaseCheck,
  diskCheck,
  evaluateStatus,
  memoryLoadCheck,
} from '../services/health-check.service';
import { HealthResult } from '../types/health-result.model';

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
