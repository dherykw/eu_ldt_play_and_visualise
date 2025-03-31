export interface LogEventDetails {
  http_verb: string | undefined;
  path: string | undefined;
  details: {
    user_agent: string | undefined;
    oauth_server?: string;
    oauth_scope?: string;
  };
}

export interface LogSourceDetails {
  environment?: string;
  file?: string;
  function?: string;
}

interface LogMetrics {
  response_time_ms?: number;
}

export interface LogEntry {
  timestamp: string;
  level: 'INFO' | 'ERROR';
  tool_name?: string;
  service_name?: string;
  tool_version?: string;
  user_id?: string;
  request_id: string;
  response_status: number;
  event: LogEventDetails;
  source: LogSourceDetails;
  metrics?: LogMetrics;
  error_id?: string;
  error_message?: string;
}
