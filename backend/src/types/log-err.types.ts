// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
export interface NetError extends Error {
  code?: string;
  address?: string;
  port?: number;
}

export interface AggregateError extends Error {
  code?: string;
  errors?: NetError[];
}
