// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 */
import { describe, expect, test } from 'vitest';
import { Op } from 'sequelize';
import { buildQuery } from '../../../src/utils/buildQueryFilter';

const mockModel = {
  getAttributes: () => ({
    name: { type: { constructor: { name: 'STRING' } } },
    age: { type: { constructor: { name: 'INTEGER' } } },
    active: { type: { constructor: { name: 'BOOLEAN' } } },
    createdAt: { type: { constructor: { name: 'DATE' } } },
    price: { type: { constructor: { name: 'FLOAT' } } },
    unknownField: undefined,
  }),
};

describe('buildQuery', () => {
  test('should handle eq operator with string field', () => {
    const filters = [{ field: 'name', op: 'eq', value: 'John' }];
    const result = buildQuery(filters, mockModel as any);
    expect(result).toEqual({ name: { [Op.eq]: 'John' } });
  });

  test('should handle INTEGER conversion', () => {
    const filters = [{ field: 'age', op: 'gt', value: '30' }];
    const result = buildQuery(filters, mockModel as any);
    expect(result).toEqual({ age: { [Op.gt]: 30 } });
  });

  test('should handle BOOLEAN conversion', () => {
    const filters = [{ field: 'active', op: 'eq', value: 'true' }];
    const result = buildQuery(filters, mockModel as any);
    expect(result).toEqual({ active: { [Op.eq]: true } });
  });

  test('should handle DATE conversion', () => {
    const filters = [
      { field: 'createdAt', op: 'eq', value: '2024-01-01T00:00:00Z' },
    ];
    const result = buildQuery(filters, mockModel as any);
    expect(result.createdAt[Op.eq]).toBeInstanceOf(Date);
    expect(result.createdAt[Op.eq].toISOString()).toEqual(
      '2024-01-01T00:00:00.000Z'
    );
  });

  test('should handle FLOAT conversion', () => {
    const filters = [{ field: 'price', op: 'lte', value: '99.99' }];
    const result = buildQuery(filters, mockModel as any);
    expect(result).toEqual({ price: { [Op.lte]: 99.99 } });
  });

  test('should handle like operator with wildcard', () => {
    const filters = [{ field: 'name', op: 'lk', value: 'John' }];
    const result = buildQuery(filters, mockModel as any);
    expect(result).toEqual({ name: { [Op.iLike]: '%John%' } });
  });

  test('should return original value for unknown type', () => {
    const filters = [{ field: 'unknownField', op: 'eq', value: 'x' }];
    const result = buildQuery(filters, mockModel as any);
    expect(result).toEqual({ unknownField: { [Op.eq]: 'x' } });
  });

  test('should skip unknown operators', () => {
    const filters = [{ field: 'name', op: 'unknownOp', value: 'x' }];
    const result = buildQuery(filters, mockModel as any);
    expect(result).toEqual({});
  });

  test('should correctly build multiple filters', () => {
    const filters = [
      { field: 'name', op: 'eq', value: 'Alice' },
      { field: 'age', op: 'gte', value: '18' },
    ];
    const result = buildQuery(filters, mockModel as any);
    expect(result).toEqual({
      name: { [Op.eq]: 'Alice' },
      age: { [Op.gte]: 18 },
    });
  });

  test('should combine multiple operators for the same field', () => {
    const filters = [
      { field: 'createdAt', op: 'gte', value: '2025-12-17T00:00:00.000Z' },
      { field: 'createdAt', op: 'lte', value: '2025-12-24T23:59:59.999Z' },
    ];

    const result = buildQuery(filters, mockModel as any);

    expect(result.createdAt).toBeDefined();
    expect(result.createdAt[Op.gte]).toBeDefined();
    expect(result.createdAt[Op.lte]).toBeDefined();
    expect(result.createdAt[Op.gte]).toBeInstanceOf(Date);
    expect(result.createdAt[Op.lte]).toBeInstanceOf(Date);
    expect(result.createdAt[Op.gte].toISOString()).toEqual(
      '2025-12-17T00:00:00.000Z'
    );
    expect(result.createdAt[Op.lte].toISOString()).toEqual(
      '2025-12-24T23:59:59.999Z'
    );
  });
});
