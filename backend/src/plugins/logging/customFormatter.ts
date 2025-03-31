import { IncomingMessage, ServerResponse } from 'http';
import { TokenIndexer } from 'morgan';
import { v4 as uuidv4 } from 'uuid';
import {
  LogEntry,
  LogEventDetails,
  LogSourceDetails,
} from '../../types/logger.types';

const allowedSeverityLogLevels = process.env.LOG_LEVEL
  ? process.env.LOG_LEVEL.split(',').map((level) => level.trim().toUpperCase())
  : ['ALL'];

const filterLogBySeverityLevel = (level: string): boolean => {
  return (
    allowedSeverityLogLevels.includes('ALL') ||
    allowedSeverityLogLevels.includes(level)
  );
};

export const generateLogEntry = (
  tokens: TokenIndexer,
  req: IncomingMessage & {
    user?: any;
    id?: string;
    file?: string;
    function?: string;
    oauth?: any;
  },
  res: ServerResponse
) => {
  const requestId = uuidv4();

  const level = res.statusCode >= 400 ? 'ERROR' : 'INFO';

  const logEvent: LogEventDetails = {
    http_verb: tokens.method(req, res),
    path: tokens.url(req, res),
    details: {
      user_agent: tokens['user-agent'](req, res),
      oauth_server: req.oauth?.server,
      oauth_scope: req.oauth?.scope,
    },
  };

  const logSource: LogSourceDetails = {
    environment: '',
    file: '',
    function: '',
  };

  const baseLogEntry: LogEntry = {
    timestamp: new Date().toISOString(),
    level: level,
    tool_name: process.env.TOOL_NAME,
    service_name: process.env.SERVICE_NAME,
    tool_version: process.env.TOOL_VERSION,
    user_id: req.user?.id,
    request_id: requestId,
    response_status: res.statusCode,
    event: logEvent,
    source: logSource,
  };

  if (!filterLogBySeverityLevel(level)) {
    return;
  }

  if (res.statusCode >= 400) {
    return (
      JSON.stringify(
        {
          ...baseLogEntry,
          level: 'ERROR',
          message: res.statusMessage ?? 'Unknown Error',
        },
        null,
        2 // JSON format
      ) + '\n'
    );
  }

  return JSON.stringify(baseLogEntry, null, 2) + '\n';
};
