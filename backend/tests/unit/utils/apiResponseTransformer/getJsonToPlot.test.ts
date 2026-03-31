// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect } from 'vitest';
import { getJsonToPlot } from '../../../../src/utils/apiResponseTransformer/getJsonToPlot';

describe('getJsonToPlot', () => {
  it('should work with a valid ROW_ORIENTED_JSON', () => {
    const jsonData = [
      { id: 1, name: 'Item A', value: 10 },
      { id: 2, name: 'Item B', value: 20 },
    ];
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual(jsonData);
    expect(result.errors).toEqual([]);
    expect(result.properties).toEqual(['id', 'name', 'value']);
  });

  it('should handle nested objects', () => {
    const testData = [
      { name: 'test', value: { info: { type: 'data', value: 'test' } } },
    ];
    const result = getJsonToPlot(testData);

    expect(result.data).toEqual([
      { name: 'test', 'value.info.type': 'data', 'value.info.value': 'test' },
    ]);
    expect(result.errors).toEqual([]);
    expect(result.properties).toEqual([
      'name',
      'value.info.type',
      'value.info.value',
    ]);
  });

  it('should work with a valid COLUMNAR_JSON', () => {
    const jsonData = {
      id: ['A1', 'A2', 'A3'],
      name: ['Item A', 'Item B', 'Item C'],
      value: [10, 20, 30],
    };
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual([
      { id: 'A1', name: 'Item A', value: 10 },
      { id: 'A2', name: 'Item B', value: 20 },
      { id: 'A3', name: 'Item C', value: 30 },
    ]);
    expect(result.errors).toEqual([]);
    expect(result.properties).toEqual(['id', 'name', 'value']);
  });

  it('should handle columnar JSON with a single row', () => {
    const jsonData = {
      id: ['A1'],
      name: ['Item A'],
      value: [10],
    };
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual([{ id: 'A1', name: 'Item A', value: 10 }]);
    expect(result.errors).toEqual([]);
    expect(result.properties).toEqual(['id', 'name', 'value']);
  });

  it('should handle columnar JSON with empty arrays for all properties', () => {
    const jsonData = {
      id: [],
      name: [],
      value: [],
    };
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual([]);
    expect(result.errors).toEqual([]);
    expect(result.properties).toEqual([]);
  });

  it('should handle columnar JSON where some arrays are shorter than others', () => {
    const jsonData = {
      id: ['A1', 'A2', 'A3'],
      name: ['Item A', 'Item B'],
      value: [10],
    };
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual([
      { id: 'A1', name: 'Item A', value: 10 },
      { id: 'A2', name: 'Item B', value: undefined },
      { id: 'A3', name: undefined, value: undefined },
    ]);
    expect(result.errors).toEqual([]);
    expect(result.properties).toEqual(['id', 'name', 'value']);
  });

  it('should return an error if the input is a non-columnar object', () => {
    const jsonData = {
      key: 'value',
      count: 5,
    };
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual(jsonData);
    expect(result.errors).toEqual([
      'Invalid JSON object: Expected columnar format or an array of objects.',
    ]);
    expect(result.properties).toEqual([]);
  });

  it('should return an error if columnar data has non-array values', () => {
    const jsonData = {
      id: ['A1'],
      name: 'Item A',
    };
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual(jsonData);
    expect(result.errors).toEqual([
      'Invalid JSON object: Expected columnar format or an array of objects.',
    ]);
    expect(result.properties).toEqual([]);
  });

  it('should return an empty properties array if the input array is empty', () => {
    const jsonData: unknown[] = [];
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual(jsonData);
    expect(result.errors).toEqual([]);
    expect(result.properties).toEqual([]);
  });

  it('should return an empty properties array if the input is not an array', () => {
    const jsonData = 'not an array';
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual(null);
    expect(result.errors).toEqual([
      'Invalid JSON data: Expected an array or an object',
    ]);
    expect(result.properties).toEqual([]);
  });

  it('should return an empty properties array if the input array contains non-object elements', () => {
    const jsonData = [1, 'string', true];
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual(jsonData);
    expect(result.errors).toEqual([]);
    expect(result.properties).toEqual([]);
  });

  it('should return properties from the first object even if subsequent objects have different properties', () => {
    const jsonData = [
      { id: 1, name: 'Item A' },
      { id: 2, name: 'Item B', value: 20 },
    ];
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual(jsonData);
    expect(result.errors).toEqual([]);
    expect(result.properties).toEqual(['id', 'name']);
  });

  it('should handle an array with a single object correctly', () => {
    const jsonData = [{ key: 'value', count: 5 }];
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual(jsonData);
    expect(result.errors).toEqual([]);
    expect(result.properties).toEqual(['key', 'count']);
  });

  it('should return an empty properties array if the first element is null', () => {
    const jsonData = [null, { key: 'value' }];
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual(jsonData);
    expect(result.errors).toEqual([]);
    expect(result.properties).toEqual([]);
  });

  it('should return an empty properties array if the first element is not an object', () => {
    const jsonData = ['string', { key: 'value' }];
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual(jsonData);
    expect(result.errors).toEqual([]);
    expect(result.properties).toEqual([]);
  });

  it('should handle an array of objects with some empty objects', () => {
    const jsonData = [{}, { a: 1 }, { b: 2 }];
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual(jsonData);
    expect(result.errors).toEqual([]);
    expect(result.properties).toEqual([]);
  });

  it('should handle an array of objects where the first object has no properties', () => {
    const jsonData = [{}, { prop1: 'value1' }];
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual(jsonData);
    expect(result.errors).toEqual([]);
    expect(result.properties).toEqual([]);
  });

  it('should return an error if the input is not a valid JSON array or object', () => {
    const invalidJson = 123;
    const result = getJsonToPlot(invalidJson);

    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'Invalid JSON data: Expected an array or an object',
    ]);
    expect(result.properties).toEqual([]);
  });

  it('should return an error if the input is null', () => {
    const invalidJson = null;
    const result = getJsonToPlot(invalidJson);

    expect(result.data).toBeNull();
    expect(result.errors).toEqual([
      'Invalid JSON data: Expected an array or an object',
    ]);
    expect(result.properties).toEqual([]);
  });

  it('should return an error if the input is an empty object', () => {
    const jsonData = {};
    const result = getJsonToPlot(jsonData);

    expect(result.data).toEqual(jsonData);
    expect(result.errors).toEqual([
      'Invalid JSON object: Expected columnar format or an array of objects.',
    ]);
    expect(result.properties).toEqual([]);
  });
});
