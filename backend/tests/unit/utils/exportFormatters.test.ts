// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { describe, expect, it } from 'vitest';
import {
  convertToCSV,
  convertToJSON,
  convertToXML,
} from '../../../src/utils/exportFormatters';

describe('exportFormatters', () => {
  describe('convertToJSON', () => {
    it('should convert array of objects to formatted JSON string', () => {
      const data = [
        { id: 1, name: 'John', age: 30 },
        { id: 2, name: 'Jane', age: 25 },
      ];

      const result = convertToJSON(data);
      const parsed = JSON.parse(result);

      expect(parsed).toEqual(data);
      expect(result).toContain('\n');
    });

    it('should handle empty array', () => {
      const data: Record<string, unknown>[] = [];
      const result = convertToJSON(data);

      expect(result).toBe('[]');
    });

    it('should handle objects with nested structures', () => {
      const data = [
        {
          id: 1,
          nested: { level1: { level2: 'value' } },
          array: [1, 2, 3],
        },
      ];

      const result = convertToJSON(data);
      const parsed = JSON.parse(result);

      expect(parsed).toEqual(data);
    });

    it('should handle objects with null and undefined values', () => {
      const data = [{ id: 1, name: 'John', value: null, other: undefined }];

      const result = convertToJSON(data);
      const parsed = JSON.parse(result);

      expect(parsed[0].value).toBeNull();
      expect(parsed[0]).not.toHaveProperty('other');
    });

    it('should handle special characters in strings', () => {
      const data = [{ text: 'Hello "World"\nNew line\tTab' }];

      const result = convertToJSON(data);
      const parsed = JSON.parse(result);

      expect(parsed[0].text).toBe('Hello "World"\nNew line\tTab');
    });
  });

  describe('convertToCSV', () => {
    it('should convert array of objects to CSV format', () => {
      const data = [
        { id: 1, name: 'John', age: 30 },
        { id: 2, name: 'Jane', age: 25 },
      ];

      const result = convertToCSV(data);

      expect(result).toBe('id,name,age\n1,John,30\n2,Jane,25');
    });

    it('should return empty string for empty array', () => {
      const data: Record<string, unknown>[] = [];
      const result = convertToCSV(data);

      expect(result).toBe('');
    });

    it('should handle values with commas by wrapping in quotes', () => {
      const data = [{ name: 'Doe, John', age: 30 }];

      const result = convertToCSV(data);

      expect(result).toBe('name,age\n"Doe, John",30');
    });

    it('should handle values with quotes by escaping them', () => {
      const data = [{ text: 'He said "Hello"' }];

      const result = convertToCSV(data);

      expect(result).toBe('text\n"He said ""Hello"""');
    });

    it('should handle values with newlines', () => {
      const data = [{ text: 'Line 1\nLine 2' }];

      const result = convertToCSV(data);

      expect(result).toBe('text\n"Line 1\nLine 2"');
    });

    it('should handle null values as empty strings', () => {
      const data = [{ id: 1, name: null, age: 30 }];

      const result = convertToCSV(data);

      expect(result).toBe('id,name,age\n1,,30');
    });

    it('should handle undefined values as empty strings', () => {
      const data = [{ id: 1, name: undefined, age: 30 }];

      const result = convertToCSV(data);

      expect(result).toBe('id,name,age\n1,,30');
    });

    it('should handle boolean values', () => {
      const data = [{ id: 1, active: true, verified: false }];

      const result = convertToCSV(data);

      expect(result).toBe('id,active,verified\n1,true,false');
    });

    it('should handle numeric values', () => {
      const data = [{ id: 1, price: 99.99, quantity: 0 }];

      const result = convertToCSV(data);

      expect(result).toBe('id,price,quantity\n1,99.99,0');
    });

    it('should handle objects by converting to JSON string', () => {
      const data = [{ id: 1, config: { key: 'value' } }];

      const result = convertToCSV(data);

      expect(result).toBe('id,config\n1,"{""key"":""value""}"');
    });

    it('should handle arrays by converting to JSON string', () => {
      const data = [{ id: 1, tags: ['tag1', 'tag2'] }];

      const result = convertToCSV(data);

      expect(result).toBe('id,tags\n1,"[""tag1"",""tag2""]"');
    });

    it('should handle Date objects by converting to ISO string', () => {
      const date = new Date('2024-01-15T10:30:00.000Z');
      const data = [{ id: 1, createdAt: date }];

      const result = convertToCSV(data);

      expect(result).toContain('2024-01-15T10:30:00.000Z');
    });

    it('should prevent CSV Injection with formula starting with =', () => {
      const data = [{ formula: '=SUM(A1:A10)' }];

      const result = convertToCSV(data);

      expect(result).toBe("formula\n'=SUM(A1:A10)");
    });

    it('should prevent CSV Injection with formula starting with +', () => {
      const data = [{ formula: '+1+1' }];

      const result = convertToCSV(data);

      expect(result).toBe("formula\n'+1+1");
    });

    it('should prevent CSV Injection with formula starting with -', () => {
      const data = [{ formula: '-1-1' }];

      const result = convertToCSV(data);

      expect(result).toBe("formula\n'-1-1");
    });

    it('should prevent CSV Injection with formula starting with @', () => {
      const data = [{ formula: '@SUM(1,2)' }];

      const result = convertToCSV(data);

      expect(result).toBe('formula\n"\'@SUM(1,2)"');
    });

    it('should maintain column order from first object', () => {
      const data = [
        { name: 'John', age: 30, city: 'NYC' },
        { age: 25, city: 'LA', name: 'Jane' },
      ];

      const result = convertToCSV(data);
      const lines = result.split('\n');

      expect(lines[0]).toBe('name,age,city');
      expect(lines[1]).toBe('John,30,NYC');
      expect(lines[2]).toBe('Jane,25,LA');
    });

    it('should handle empty string values', () => {
      const data = [{ id: 1, name: '', age: 30 }];

      const result = convertToCSV(data);

      expect(result).toBe('id,name,age\n1,,30');
    });
  });

  describe('convertToXML', () => {
    it('should convert array of objects to XML format', () => {
      const data = [
        { id: 1, name: 'John', age: 30 },
        { id: 2, name: 'Jane', age: 25 },
      ];

      const result = convertToXML(data);

      expect(result).toContain('<?xml version="1.0" encoding="UTF-8"?>');
      expect(result).toContain('<plotData>');
      expect(result).toContain('<item>');
      expect(result).toContain('<id>1</id>');
      expect(result).toContain('<name>John</name>');
      expect(result).toContain('<age>30</age>');
      expect(result).toContain('<id>2</id>');
      expect(result).toContain('<name>Jane</name>');
      expect(result).toContain('<age>25</age>');
      expect(result).toContain('</item>');
      expect(result).toContain('</plotData>');
    });

    it('should handle empty array', () => {
      const data: Record<string, unknown>[] = [];
      const result = convertToXML(data);

      expect(result).toContain('<?xml version="1.0" encoding="UTF-8"?>');
      expect(result).toContain('<plotData/>');
    });

    it('should handle null values as empty elements', () => {
      const data = [{ id: 1, name: null }];

      const result = convertToXML(data);

      expect(result).toContain('<id>1</id>');
      expect(result).toMatch(/<name(\s*\/)?>(<\/name>)?/);
    });

    it('should handle undefined values as empty elements', () => {
      const data = [{ id: 1, name: undefined }];

      const result = convertToXML(data);

      expect(result).toContain('<id>1</id>');
      expect(result).toMatch(/<name(\s*\/)?>(<\/name>)?/);
    });

    it('should handle boolean values', () => {
      const data = [{ id: 1, active: true, verified: false }];

      const result = convertToXML(data);

      expect(result).toContain('<active>true</active>');
      expect(result).toContain('<verified>false</verified>');
    });

    it('should handle numeric values', () => {
      const data = [{ id: 1, price: 99.99, quantity: 0 }];

      const result = convertToXML(data);

      expect(result).toContain('<id>1</id>');
      expect(result).toContain('<price>99.99</price>');
      expect(result).toContain('<quantity>0</quantity>');
    });

    it('should handle special characters in values', () => {
      const data = [{ text: 'Hello <World> & "Friends"' }];

      const result = convertToXML(data);

      expect(result).toContain('<text>');
      expect(result).toContain('</text>');
      expect(result).not.toContain('Hello <World>');
    });

    it('should handle objects by converting to JSON string', () => {
      const data = [{ id: 1, config: { key: 'value' } }];

      const result = convertToXML(data);

      expect(result).toContain('<id>1</id>');
      expect(result).toContain('<config>');
      expect(result).toContain('{"key":"value"}');
    });

    it('should handle arrays with readable format', () => {
      const data = [{ id: 1, tags: ['tag1', 'tag2', 'tag3'] }];

      const result = convertToXML(data);

      expect(result).toContain('<id>1</id>');
      expect(result).toContain('<tags>tag1, tag2, tag3</tags>');
    });

    it('should handle nested arrays with readable format', () => {
      const data = [
        {
          id: 1,
          matrix: [
            [1, 2],
            [3, 4],
          ],
        },
      ];

      const result = convertToXML(data);

      expect(result).toContain('<id>1</id>');
      expect(result).toContain('<matrix>');
      expect(result).toContain('1, 2, 3, 4');
    });

    it('should handle Date objects by converting to ISO string', () => {
      const date = new Date('2024-01-15T10:30:00.000Z');
      const data = [{ id: 1, createdAt: date }];

      const result = convertToXML(data);

      expect(result).toContain('<id>1</id>');
      expect(result).toContain(
        '<createdAt>2024-01-15T10:30:00.000Z</createdAt>'
      );
    });

    it('should create well-formed XML with proper structure', () => {
      const data = [{ id: 1, name: 'John' }];

      const result = convertToXML(data);
      const lines = result.split('\n').filter((line) => line.trim());

      expect(lines[0]).toContain('<?xml');
      expect(lines[1]).toContain('<plotData>');
      expect(lines[lines.length - 1]).toContain('</plotData>');
    });

    it('should handle multiple items correctly', () => {
      const data = [
        { id: 1, name: 'John' },
        { id: 2, name: 'Jane' },
        { id: 3, name: 'Bob' },
      ];

      const result = convertToXML(data);

      const itemCount = (result.match(/<item>/g) ?? []).length;
      expect(itemCount).toBe(3);
    });

    it('should handle empty string values', () => {
      const data = [{ id: 1, name: '' }];

      const result = convertToXML(data);

      expect(result).toContain('<id>1</id>');
      expect(result).toMatch(/<name(\s*\/)?>(<\/name>)?/);
    });
  });
});
