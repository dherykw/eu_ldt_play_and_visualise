// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Diego Urseira
 */
import { Model, ModelStatic, Op } from 'sequelize';
import { FilterParams } from '../types/filter.type';
import { validate as isValidUUID } from 'uuid';

function getOperatorMap(op: string): symbol | undefined {
  const operatorMap: Record<string, symbol> = {
    eq: Op.eq,
    ne: Op.ne,
    gt: Op.gt,
    gte: Op.gte,
    lt: Op.lt,
    lte: Op.lte,
    between: Op.between,
    notbetween: Op.notBetween,
    in: Op.in,
    notIn: Op.notIn,
    lk: Op.iLike,
    notlk: Op.notILike,
    ilk: Op.iLike,
    notilk: Op.notILike,
    startswith: Op.startsWith,
    endswith: Op.endsWith,
    substring: Op.substring,
    is: Op.is,
    not: Op.not,
    and: Op.and,
    or: Op.or,
    regexp: Op.regexp,
    notregexp: Op.notRegexp,
    iregexp: Op.iRegexp,
    notiregexp: Op.notIRegexp,
    col: Op.col,
    contains: Op.contains,
    contained: Op.contained,
    overlap: Op.overlap,
    any: Op.any,
    all: Op.all,
    values: Op.values,
  };

  return operatorMap[op];
}

function convertValueToExpectedType(
  field: string,
  value: any,
  model: ModelStatic<Model>
): any {
  const attributes = model.getAttributes() as Record<string, any>;
  const attr = attributes[field];
  if (!attr) return value;

  const type = attr.type.constructor.name;

  switch (type) {
    case 'INTEGER':
    case 'BIGINT':
    case 'FLOAT':
    case 'REAL':
    case 'DOUBLE':
    case 'DECIMAL':
      return Number(value);
    case 'BOOLEAN':
      return value === 'true';
    case 'DATE':
    case 'DATEONLY':
      return new Date(value);
    default:
      return value;
  }
}

export function buildQuery(filters: FilterParams[], model: ModelStatic<Model>) {
  const where: Record<string, any> = {};

  filters.forEach((filter) => {
    const { field, op, value } = filter;
    const sequelizeOp = getOperatorMap(op);

    const rawValue = ['lk', 'notlk', 'ilk', 'notilk'].includes(op)
      ? `%${value}%`
      : value;

    const formattedValue = convertValueToExpectedType(field, rawValue, model);

    if (sequelizeOp) {
      if (where[field]) {
        where[field] = { ...where[field], [sequelizeOp]: formattedValue };
      } else {
        where[field] = { [sequelizeOp]: formattedValue };
      }
    }
  });

  return where;
}

export const FILTERS_ERROR_MESSAGE = 'Invalid filters format';

function isValidFilterStructure(filter: any): boolean {
  return (
    typeof filter === 'object' &&
    filter !== null &&
    'field' in filter &&
    'op' in filter &&
    'value' in filter
  );
}

function isValueValidForType(value: any, type: string): boolean {
  switch (type) {
    case 'UUID':
      return typeof value === 'string' && isValidUUID(value);

    case 'INTEGER':
    case 'BIGINT':
      return !isNaN(Number(value)) && Number.isInteger(Number(value));

    case 'FLOAT':
    case 'REAL':
    case 'DOUBLE':
    case 'DECIMAL':
      return !isNaN(Number(value));

    case 'BOOLEAN':
      return (
        value === 'true' ||
        value === 'false' ||
        value === true ||
        value === false
      );

    case 'DATE':
    case 'DATEONLY':
      return !isNaN(Date.parse(value));

    case 'STRING':
    case 'TEXT':
    case 'CHAR':
    case 'VARCHAR':
      return typeof value === 'string';

    default:
      return false;
  }
}

export function getFilters(
  filtersQuery: string | undefined,
  model: ModelStatic<Model>
): FilterParams[] {
  if (!filtersQuery) {
    return [];
  }

  try {
    const parsed = JSON.parse(filtersQuery);
    if (!Array.isArray(parsed)) {
      throw new Error(FILTERS_ERROR_MESSAGE);
    }

    const attributes = model.getAttributes() as Record<string, any>;

    for (const filter of parsed) {
      const attr = attributes[filter.field];

      if (
        !isValidFilterStructure(filter) ||
        !attr ||
        !isValueValidForType(filter.value, attr.type.constructor.name)
      ) {
        throw new Error(FILTERS_ERROR_MESSAGE);
      }
    }

    return parsed;
  } catch {
    throw new Error(FILTERS_ERROR_MESSAGE);
  }
}
