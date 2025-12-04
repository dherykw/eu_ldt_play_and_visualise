// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import noSpecialCharacters from '../../../../../src/components/Forms/validations/noSpecialCharacters';

describe('noSpecialCharacters', () => {
  describe('Valid inputs', () => {
    it('should return true for strings with only letters', () => {
      expect(noSpecialCharacters('HelloWorld')).toBe(true);
      expect(noSpecialCharacters('test')).toBe(true);
    });

    it('should return true for strings with letters and numbers', () => {
      expect(noSpecialCharacters('Test123')).toBe(true);
      expect(noSpecialCharacters('abc123XYZ')).toBe(true);
    });

    it('should return true for strings with spaces', () => {
      expect(noSpecialCharacters('Hello World')).toBe(true);
      expect(noSpecialCharacters('Test 123')).toBe(true);
    });

    it('should return true for strings with hyphens', () => {
      expect(noSpecialCharacters('test-name')).toBe(true);
      expect(noSpecialCharacters('my-test-123')).toBe(true);
    });

    it('should return true for strings with underscores', () => {
      expect(noSpecialCharacters('test_name')).toBe(true);
      expect(noSpecialCharacters('my_test_123')).toBe(true);
    });

    it('should return true for strings with dots', () => {
      expect(noSpecialCharacters('test.name')).toBe(true);
      expect(noSpecialCharacters('version.1.0')).toBe(true);
    });

    it('should return true for strings with mixed allowed characters', () => {
      expect(noSpecialCharacters('Test_Name-123.v1')).toBe(true);
      expect(noSpecialCharacters('My Project 2024_v1.0')).toBe(true);
    });

    it('should return true for strings with unicode letters (accents, ñ)', () => {
      expect(noSpecialCharacters('café')).toBe(true);
      expect(noSpecialCharacters('español')).toBe(true);
      expect(noSpecialCharacters('Müller')).toBe(true);
      expect(noSpecialCharacters('niño')).toBe(true);
      expect(noSpecialCharacters('français')).toBe(true);
      expect(noSpecialCharacters('Ángel García')).toBe(true);
    });
  });

  describe('Invalid inputs (special characters)', () => {
    it('should return false for strings with hash (#)', () => {
      expect(noSpecialCharacters('test#name')).toBe(false);
      expect(noSpecialCharacters('#test')).toBe(false);
    });

    it('should return false for strings with asterisk (*)', () => {
      expect(noSpecialCharacters('test*name')).toBe(false);
      expect(noSpecialCharacters('*test')).toBe(false);
    });

    it('should return false for strings with at symbol (@)', () => {
      expect(noSpecialCharacters('test@name')).toBe(false);
      expect(noSpecialCharacters('@test')).toBe(false);
    });

    it('should return false for strings with exclamation mark (!)', () => {
      expect(noSpecialCharacters('test!name')).toBe(false);
      expect(noSpecialCharacters('test!')).toBe(false);
    });

    it('should return false for strings with dollar sign ($)', () => {
      expect(noSpecialCharacters('test$name')).toBe(false);
      expect(noSpecialCharacters('$100')).toBe(false);
    });

    it('should return false for strings with percent (%)', () => {
      expect(noSpecialCharacters('test%name')).toBe(false);
      expect(noSpecialCharacters('50%')).toBe(false);
    });

    it('should return false for strings with caret (^)', () => {
      expect(noSpecialCharacters('test^name')).toBe(false);
      expect(noSpecialCharacters('^test')).toBe(false);
    });

    it('should return false for strings with ampersand (&)', () => {
      expect(noSpecialCharacters('test&name')).toBe(false);
      expect(noSpecialCharacters('A & B')).toBe(false);
    });

    it('should return false for strings with brackets', () => {
      expect(noSpecialCharacters('test[name]')).toBe(false);
      expect(noSpecialCharacters('test{name}')).toBe(false);
      expect(noSpecialCharacters('test(name)')).toBe(false);
    });

    it('should return false for strings with quotes', () => {
      expect(noSpecialCharacters('test"name')).toBe(false);
      expect(noSpecialCharacters("test'name")).toBe(false);
    });

    it('should return false for strings with slashes', () => {
      expect(noSpecialCharacters('test/name')).toBe(false);
      expect(noSpecialCharacters(String.raw`test\name`)).toBe(false);
    });

    it('should return false for strings with other special characters', () => {
      expect(noSpecialCharacters('test<name>')).toBe(false);
      expect(noSpecialCharacters('test|name')).toBe(false);
      expect(noSpecialCharacters('test:name')).toBe(false);
      expect(noSpecialCharacters('test;name')).toBe(false);
      expect(noSpecialCharacters('test?name')).toBe(false);
    });
  });

  describe('Edge cases', () => {
    it('should return true for empty string', () => {
      expect(noSpecialCharacters('')).toBe(true);
    });

    it('should return true for null', () => {
      expect(noSpecialCharacters(null)).toBe(true);
    });

    it('should return true for undefined', () => {
      expect(noSpecialCharacters(undefined)).toBe(true);
    });

    it('should return true for strings with only numbers', () => {
      expect(noSpecialCharacters('123456')).toBe(true);
    });

    it('should return true for strings with only spaces', () => {
      expect(noSpecialCharacters('   ')).toBe(true);
    });
  });
});
