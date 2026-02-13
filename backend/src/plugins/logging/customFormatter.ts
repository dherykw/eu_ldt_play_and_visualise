// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Victor J. Ruiperez
 *   Luis Aviles
 */
import { TokenIndexer } from 'morgan';
import { IncomingMessage, ServerResponse } from 'node:http';
import { v4 as uuidv4 } from 'uuid';
import {
  LogEntry,
  LogEventDetails,
  LogLevel,
  LogSourceDetails,
} from '../../types/logger.types.js';
import { extractUserIdFromToken } from '../../utils/tokenDecoder.js';

const allowedSeverityLogLevels = process.env.LOG_LEVEL
  ? process.env.LOG_LEVEL.split(',').map((level) => level.trim().toUpperCase())
  : ['ALL'];

const filterLogBySeverityLevel = (level: string): boolean => {
  return (
    allowedSeverityLogLevels.includes('ALL') ||
    allowedSeverityLogLevels.includes(level)
  );
};

const getLogLevel = (statusCode: number): LogLevel => {
  if (statusCode >= 500) return LogLevel.ERROR;
  if (statusCode >= 400) return LogLevel.WARN;
  return LogLevel.INFO;
};

export const generateLogEntry = (
  tokens: TokenIndexer,
  req: IncomingMessage & {
    user?: any;
    id?: string;
    file?: string;
    function?: string;
    oauth?: any;
    cookies?: any;
    context?: Record<string, string>;
  },
  res: ServerResponse
) => {
  const requestId = uuidv4();

  const userId = extractUserIdFromToken(
    req.headers?.authorization,
    req.headers?.cookie
  );

  const level = getLogLevel(res.statusCode);

  const logEvent: LogEventDetails = {
    http_verb: tokens.method(req, res),
    path: tokens.url(req, res),
    details: {
      user_agent: tokens['user-agent'](req, res),
      oauth_server: req.oauth?.server,
      oauth_scope: req.oauth?.scope,
    },
  };

  const sourceDetails: LogSourceDetails = {
    environment: process.env.ENVIRONMENT,
    file: req.context?.file,
    function: req.context?.function,
  };

  const baseLogEntry: LogEntry = {
    timestamp: new Date().toISOString(),
    level,
    tool_name: process.env.APP_NAME,
    service_name: process.env.SERVICE_NAME,
    tool_version: process.env.APP_VERSION,
    user_id: userId ?? req.user?.id,
    request_id: requestId,
    response_status: res.statusCode,
    event: logEvent,
    source: sourceDetails,
  };

  if (!filterLogBySeverityLevel(level)) {
    return '';
  }

  const cleanLogEntry = Object.fromEntries(
    Object.entries(baseLogEntry).filter(([_, value]) => value !== undefined)
  );

  if (res.statusCode >= 400) {
    return `${JSON.stringify({
      ...cleanLogEntry,
      error_id: `ERR${res.statusCode}`,
      error_message: req.context?.errorMessage ?? 'Unknown Error',
    })}\n`;
  }

  return `${JSON.stringify(cleanLogEntry)}\n`;
};
