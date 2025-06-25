export interface NetError extends Error {
  code?: string;
  address?: string;
  port?: number;
}

export interface AggregateError extends Error {
  code?: string;
  errors?: NetError[];
}
