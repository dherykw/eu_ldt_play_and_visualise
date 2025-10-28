import { FastifyReply, FastifyRequest } from 'fastify';
import { constants as HTTP_CONSTANTS } from 'node:http2';
import { ToolsService } from '../services/tools.service.js';
import { sanitizeResponse } from '../utils/sanitizeResponse.js';

const toolsService = new ToolsService();

export async function getTools(request: FastifyRequest, reply: FastifyReply) {
  const tools = await toolsService.getTools(request);
  const result = sanitizeResponse(tools);
  return reply.code(HTTP_CONSTANTS.HTTP_STATUS_OK).send(result);
}
