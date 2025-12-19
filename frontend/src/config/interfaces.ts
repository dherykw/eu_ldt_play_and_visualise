// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
export interface Crumb {
  label: string;
  path?: string;
}

export enum IFilterOperator {
  LK = 'lk', // Like (for string partial matches)
  EQ = 'eq', // Equals (for exact matches)
  NE = 'ne', // Not Equals (for exact non-matches)
  GTE = 'gte', // Greater or Equal (>=)
  LTE = 'lte', // Less or Equal (<=)
}

export interface IFilter {
  field: string;
  op: IFilterOperator;
  value: string | number | boolean | (string | number | boolean)[];
}
