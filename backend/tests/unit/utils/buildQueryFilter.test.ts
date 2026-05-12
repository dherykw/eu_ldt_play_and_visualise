// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Diego Urseira
 */
import { describe, expect, test, vi } from 'vitest';
import { Model, ModelStatic, Op } from 'sequelize';
import {
  buildQuery,
  getFilters,
  buildScopedFilters,
  FILTERS_ERROR_MESSAGE,
} from '../../../src/utils/buildQueryFilter';
import { MapScope } from '../../../src/types/map.types';
import { FilterParams } from '../../../src/types/filter.type';
import { Roles } from '../../../src/types/roles.enum.js';
import { Map } from '../../../src/models/map.model.js';
import { Report } from '../../../src/models/report.model.js';

vi.mock('../../../src/models/map.model', () => ({
  Map: {
    getAttributes: () => ({
      id: { type: { constructor: { name: 'UUID' } } },
      name: { type: { constructor: { name: 'STRING' } } },
      owner_id: { type: { constructor: { name: 'UUID' } } },
      scope_type: { type: { constructor: { name: 'STRING' } } },
      description: { type: { constructor: { name: 'STRING' } } },
      style_url: { type: { constructor: { name: 'STRING' } } },
      map_image: { type: { constructor: { name: 'STRING' } } },
      created_at: { type: { constructor: { name: 'DATE' } } },
      updated_at: { type: { constructor: { name: 'DATE' } } },
    }),
  },
}));

vi.mock('../../../src/models/report.model', () => ({
  Report: {
    getAttributes: () => ({
      id: { type: { constructor: { name: 'UUID' } } },
      name: { type: { constructor: { name: 'STRING' } } },
      owner_id: { type: { constructor: { name: 'UUID' } } },
      scope: { type: { constructor: { name: 'STRING' } } },
      description: { type: { constructor: { name: 'STRING' } } },
      created_at: { type: { constructor: { name: 'DATE' } } },
      updated_at: { type: { constructor: { name: 'DATE' } } },
    }),
  },
}));

const mockModel = {
  getAttributes: () => ({
    name: { type: { constructor: { name: 'STRING' } } },
    age: { type: { constructor: { name: 'INTEGER' } } },
    active: { type: { constructor: { name: 'BOOLEAN' } } },
    createdAt: { type: { constructor: { name: 'DATE' } } },
    price: { type: { constructor: { name: 'FLOAT' } } },
    entity_id: { type: { constructor: { name: 'UUID' } } },
    status: { type: { constructor: { name: 'ENUM' } } },
    metadata: { type: { constructor: { name: 'JSONB' } } },
    unknownField: undefined,
  }),
} as unknown as ModelStatic<Model>;

const TEST_USER_ID = 'user-123';
const USER_PERMISSIONS = [`resource_access.tool1.roles.${Roles.USER}`];
const TECHNICIAN_PERMISSIONS = [`resource_access.tool1.roles.${Roles.TECHNICIAN}`];
const ADMIN_PERMISSIONS = [`resource_access.tool1.roles.${Roles.ADMIN}`];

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

describe('getFilters', () => {
  test('should return empty array when filtersQuery is undefined', () => {
    const result = getFilters(undefined, mockModel);
    expect(result).toEqual([]);
  });

  test('should parse valid JSON filters with valid fields', () => {
    const filters = [
      { field: 'name', op: 'eq', value: 'John' },
      { field: 'age', op: 'gt', value: '30' },
    ];
    const filtersQuery = JSON.stringify(filters);
    const result = getFilters(filtersQuery, mockModel);
    expect(result).toEqual(filters);
  });

  test('should throw error when filter contains unknown field', () => {
    const filters = [{ field: 'unknown_field', op: 'lk', value: 'val' }];
    const filtersQuery = JSON.stringify(filters);
    expect(() => getFilters(filtersQuery, mockModel)).toThrow(
      FILTERS_ERROR_MESSAGE
    );
  });

  test('should throw error when using lk operator on UUID field', () => {
    const filters = [{ field: 'entity_id', op: 'lk', value: 'val' }];
    const filtersQuery = JSON.stringify(filters);
    expect(() => getFilters(filtersQuery, mockModel)).toThrow(
      FILTERS_ERROR_MESSAGE
    );
  });

  test('should throw error when filters is not an array', () => {
    const filters = { field: 'unknown_field', op: 'lk', value: 'val' };
    const filtersQuery = JSON.stringify(filters);
    expect(() => getFilters(filtersQuery, mockModel)).toThrow(
      FILTERS_ERROR_MESSAGE
    );
  });

  test('should throw error when filter has invalid format', () => {
    const filters = { test: 'unknown_field', value: 'val' };
    const filtersQuery = JSON.stringify(filters);
    expect(() => getFilters(filtersQuery, mockModel)).toThrow(
      FILTERS_ERROR_MESSAGE
    );
  });

  test('should throw error when filter has invalid operator', () => {
    const filters = [{ field: 'name', op: 'invalid_op', value: 'test' }];
    const filtersQuery = JSON.stringify(filters);
    expect(() => getFilters(filtersQuery, mockModel)).toThrow(
      FILTERS_ERROR_MESSAGE
    );
  });

  test('should throw error when filtersQuery is invalid JSON', () => {
    const filtersQuery = '"name","op":"lk","value":"val"}]';
    expect(() => getFilters(filtersQuery, mockModel)).toThrow(
      FILTERS_ERROR_MESSAGE
    );
  });

  test('should throw error when FLOAT field receives invalid number value', () => {
    const filters = [{ field: 'price', op: 'eq', value: 'invalid' }];
    const filtersQuery = JSON.stringify(filters);
    expect(() => getFilters(filtersQuery, mockModel)).toThrow(
      FILTERS_ERROR_MESSAGE
    );
  });

  test('should throw error when BOOLEAN field receives invalid boolean value', () => {
    const filters = [{ field: 'active', op: 'eq', value: 'not-a-boolean' }];
    const filtersQuery = JSON.stringify(filters);
    expect(() => getFilters(filtersQuery, mockModel)).toThrow(
      FILTERS_ERROR_MESSAGE
    );
  });

  test('should throw error when DATE field receives invalid date value', () => {
    const filters = [{ field: 'createdAt', op: 'eq', value: 'invalid-date' }];
    const filtersQuery = JSON.stringify(filters);
    expect(() => getFilters(filtersQuery, mockModel)).toThrow(
      FILTERS_ERROR_MESSAGE
    );
  });

  test('should throw error for unsupported field type', () => {
    const filters = [{ field: 'metadata', op: 'eq', value: 'test' }];
    const filtersQuery = JSON.stringify(filters);
    expect(() => getFilters(filtersQuery, mockModel)).toThrow(
      FILTERS_ERROR_MESSAGE
    );
  });

  test('should accept valid ENUM field with string value', () => {
    const filters = [{ field: 'status', op: 'eq', value: 'ACTIVE' }];
    const filtersQuery = JSON.stringify(filters);
    const result = getFilters(filtersQuery, mockModel);
    expect(result).toEqual(filters);
  });

  test('should accept ENUM field with like operator', () => {
    const filters = [{ field: 'status', op: 'lk', value: 'ACT' }];
    const filtersQuery = JSON.stringify(filters);
    const result = getFilters(filtersQuery, mockModel);
    expect(result).toEqual(filters);
  });

  test('should accept nested fields for related models', () => {
    const filters = [
      {
        field: 'sourceConfiguration.source_type_id',
        op: 'eq',
        value: 'EU_LDT_DATA_PLATFORM',
      },
      {
        field: 'securityConfiguration.security_type_id',
        op: 'eq',
        value: 'EU_LDT_IDENTITY_MANAGEMENT',
      },
    ];
    const filtersQuery = JSON.stringify(filters);
    const result = getFilters(filtersQuery, mockModel);
    expect(result).toEqual(filters);
  });
});

describe('buildScopedFilters', () => {
  test('should work with anonymous user without filters', () => {
    const filters: FilterParams[] = [];

    const result = buildScopedFilters(Map as any, filters, TEST_USER_ID, [], [], 'scope_type');

    expect(result).toStrictEqual({ scope_type: MapScope.PUBLIC });
  });

  test('should work with anonymous user and filters', () => {
    const filters = [{ field: 'name', op: 'eq', value: 'Test Map' }];

    const result = buildScopedFilters(Map as any, filters, TEST_USER_ID, [], [], 'scope_type');

    expect(result).toStrictEqual({
      [Op.and]: [
        { name: { [Op.eq]: 'Test Map' } },
        { scope_type: MapScope.PUBLIC },
      ],
    });
  });

  test('should work with authenticated User without filters', () => {
    const filters: FilterParams[] = [];
    const result = buildScopedFilters(Map as any, filters, TEST_USER_ID, [Roles.USER], USER_PERMISSIONS, 'scope_type');

    expect(result).toStrictEqual({ scope_type: MapScope.PUBLIC });
  });

  test('should work with authenticated User with filters', () => {
    const filters = [{ field: 'name', op: 'eq', value: 'Test Map' }];
    const result = buildScopedFilters(Map as any, filters, TEST_USER_ID, [Roles.USER], USER_PERMISSIONS, 'scope_type');

    expect(result).toStrictEqual({
      [Op.and]: [
        { name: { [Op.eq]: 'Test Map' } },
        { scope_type: MapScope.PUBLIC },
      ],
    });
  });

  test('should work with authenticated Technician without filters', () => {
    const filters: FilterParams[] = [];
    const result = buildScopedFilters(Map as any, filters, TEST_USER_ID, [Roles.TECHNICIAN], TECHNICIAN_PERMISSIONS, 'scope_type');

    expect(result).toStrictEqual({
      [Op.or]: [
        { owner_id: TEST_USER_ID },
        { scope_type: MapScope.PUBLIC },
        { scope_type: MapScope.PRIVATE },
        {
          [Op.and]: [
            { scope_type: MapScope.RESTRICTED },
            {
              [Op.or]: [
                { restricted_read: { [Op.overlap]: TECHNICIAN_PERMISSIONS } },
                { restricted_write: { [Op.overlap]: TECHNICIAN_PERMISSIONS } },
              ],
            },
          ],
        },
      ],
    });
  });

  test('should work with authenticated Technician with filters', () => {
    const filters = [{ field: 'name', op: 'eq', value: 'Test Map' }];
    const result = buildScopedFilters(Map as any, filters, TEST_USER_ID, [Roles.TECHNICIAN], TECHNICIAN_PERMISSIONS, 'scope_type');

    expect(result).toStrictEqual({
      [Op.and]: [
        { name: { [Op.eq]: 'Test Map' } },
        {
          [Op.or]: [
            { owner_id: TEST_USER_ID },
            { scope_type: MapScope.PUBLIC },
            { scope_type: MapScope.PRIVATE },
            {
              [Op.and]: [
                { scope_type: MapScope.RESTRICTED },
                {
                  [Op.or]: [
                    { restricted_read: { [Op.overlap]: TECHNICIAN_PERMISSIONS } },
                    { restricted_write: { [Op.overlap]: TECHNICIAN_PERMISSIONS } },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
  });

  test('should work with authenticated Admin without filters', () => {
    const filters: FilterParams[] = [];
    const result = buildScopedFilters(Map as any, filters, TEST_USER_ID, [Roles.ADMIN], ADMIN_PERMISSIONS, 'scope_type');

    expect(result).toStrictEqual({});
  });

  test('should work with authenticated Admin with filters', () => {
    const filters = [{ field: 'name', op: 'eq', value: 'Test Map' }];
    const result = buildScopedFilters(Map as any, filters, TEST_USER_ID, [Roles.ADMIN], ADMIN_PERMISSIONS, 'scope_type');

    expect(result).toStrictEqual({
      [Op.and]: [
        { name: { [Op.eq]: 'Test Map' } },
      ],
    });
  });

  test('should work with anonymous user for Reports with filters', () => {
    const filters = [{ field: 'name', op: 'eq', value: 'Test Map' }];

    const result = buildScopedFilters(Report as any, filters, undefined, [], [], 'scope');

    expect(result).toStrictEqual({
      [Op.and]: [
        { name: { [Op.eq]: 'Test Map' } },
        { scope: MapScope.PUBLIC },
      ],
    });
  });

  test('should work with anonymous user for Reports without filters', () => {
    const filters: FilterParams[] = [];

    const result = buildScopedFilters(Report as any, filters, undefined, [], [], 'scope');

    expect(result).toStrictEqual({ scope: MapScope.PUBLIC });
  });

});
