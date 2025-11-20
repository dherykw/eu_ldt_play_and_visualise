// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { describe, expect, it } from 'vitest';
import {
  sanitizeResponse,
  sanitizeXmlResponse,
} from '../../../src/utils/sanitizeResponse';

describe('sanitizeResponse', () => {
  it('should sanitize HTML strings by removing all tags and attributes', () => {
    const htmlString = '<p>Hello <script>alert("xss")</script>World</p>';
    const expected = 'Hello World';
    expect(sanitizeResponse(htmlString)).toBe(expected);
  });

  it('should return an array without changes if it contains safe data', () => {
    const safeArray = [
      {
        id: '028ed210-c25d-4ec0-9716-99dae7a21b0c',
        name: 'Prueba',
        type: 'DataSource',
        owner: '81584738-f909-42e4-9edb-c94e01c32eea',
        created_at: '2025-06-26T06:13:03.782Z',
        last_modified: '2025-06-26T07:33:37.983Z',
        deleted: false,
      },
    ];
    expect(sanitizeResponse(safeArray)).toEqual(safeArray);
  });

  it('should return an nested array without changes if it contains safe data', () => {
    const safeArray = [
      {
        id: '13694eaa-4362-47e0-a324-00c9ba75fc9a',
        name: 'prueba',
        region: 'prueb',
        geographicalBoundary: {
          minLatitude: 1,
          minLongitude: 1,
          maxLatitude: 2,
          maxLongitude: 2,
        },
        dataSources: [
          {
            id: '1bfe6d4c-33e7-4aed-9fdd-e55a5c869d9b',
            name: 'DatSource',
            municipality_datasource: {
              municipality_id: '13694eaa-4362-47e0-a324-00c9ba75fc9a',
              datasource_id: '1bfe6d4c-33e7-4aed-9fdd-e55a5c869d9b',
            },
          },
        ],
      },
    ];
    expect(sanitizeResponse(safeArray)).toEqual(safeArray);
  });

  it('should recursively sanitize strings within an array', () => {
    const arrayWithHtml = ['<p>test</p>', '<span>another</span>'];
    const expected = ['test', 'another'];
    expect(sanitizeResponse(arrayWithHtml)).toEqual(expected);
  });

  it('should recursively sanitize strings within a nested object', () => {
    const nestedObject = {
      a: '<b>bold</b>',
      b: {
        c: '<i>italic</i>',
        d: ['<p>array item</p>'],
      },
    };
    const expected = {
      a: 'bold',
      b: {
        c: 'italic',
        d: ['array item'],
      },
    };
    expect(sanitizeResponse(nestedObject)).toEqual(expected);
  });

  it('should return primitive types as is', () => {
    expect(sanitizeResponse(123)).toBe(123);
    expect(sanitizeResponse(true)).toBe(true);
    expect(sanitizeResponse(null)).toBe(null);
    expect(sanitizeResponse(undefined)).toBe(undefined);
  });

  it('should handle empty strings', () => {
    expect(sanitizeResponse('')).toBe('');
  });

  it('should handle empty arrays', () => {
    expect(sanitizeResponse([])).toEqual([]);
  });

  it('should handle empty objects', () => {
    expect(sanitizeResponse({})).toEqual({});
  });

  it('should not modify strings without HTML', () => {
    const plainString = 'This is a plain string.';
    expect(sanitizeResponse(plainString)).toBe(plainString);
  });
});

describe('sanitizeXmlResponse', () => {
  it('should return the XML string as-is when input is a string', () => {
    const xmlString = '<root><item>test</item></root>';
    expect(sanitizeXmlResponse(xmlString)).toBe(xmlString);
  });

  it('should preserve XML tags and attributes', () => {
    const xmlString =
      '<?xml version="1.0"?><data><element attr="value">Content</element></data>';
    expect(sanitizeXmlResponse(xmlString)).toBe(xmlString);
  });

  it('should return empty string when input is not a string', () => {
    expect(sanitizeXmlResponse(123)).toBe('');
    expect(sanitizeXmlResponse(true)).toBe('');
    expect(sanitizeXmlResponse(null)).toBe('');
    expect(sanitizeXmlResponse(undefined)).toBe('');
  });

  it('should return empty string when input is an object', () => {
    const obj = { key: 'value' };
    expect(sanitizeXmlResponse(obj)).toBe('');
  });

  it('should return empty string when input is an array', () => {
    const arr = ['item1', 'item2'];
    expect(sanitizeXmlResponse(arr)).toBe('');
  });

  it('should handle empty string', () => {
    expect(sanitizeXmlResponse('')).toBe('');
  });

  it('should preserve XML with special characters', () => {
    const xmlString = '<root><item>&lt;escaped&gt;</item></root>';
    expect(sanitizeXmlResponse(xmlString)).toBe(xmlString);
  });

  it('should preserve complex XML structures', () => {
    const xmlString = `<?xml version="1.0" encoding="UTF-8"?>
<plotData>
  <item>
    <name>Test</name>
    <value>123</value>
  </item>
</plotData>`;
    expect(sanitizeXmlResponse(xmlString)).toBe(xmlString);
  });
});
