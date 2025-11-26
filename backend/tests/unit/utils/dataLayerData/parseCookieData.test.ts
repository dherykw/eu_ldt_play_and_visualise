// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, expect, it } from 'vitest';
import { parseCookieData } from '../../../../src/utils/dataLayerData/parseCookieData';

describe('parseCookieData', () => {
  it('should parse a single cookie correctly', () => {
    const cookieString = 'key1=value1';
    const result = parseCookieData(cookieString);
    expect(result).toEqual({ key1: 'value1' });
  });

  it('should parse multiple cookies correctly', () => {
    const cookieString = 'key1=value1; key2=value2';
    const result = parseCookieData(cookieString);
    expect(result).toEqual({ key1: 'value1', key2: 'value2' });
  });

  it('should handle cookies with extra spaces around keys and values', () => {
    const cookieString = '  key1 = value1  ;   key2  =  value2   ';
    const result = parseCookieData(cookieString);
    expect(result).toEqual({ key1: 'value1', key2: 'value2' });
  });

  it('should return null for an empty cookie string', () => {
    const cookieString = '';
    const result = parseCookieData(cookieString);
    expect(result).toBeNull();
  });

  it('should return null for a cookie string with only spaces', () => {
    const cookieString = '   ';
    const result = parseCookieData(cookieString);
    expect(result).toBeNull();
  });

  it('should ignore malformed cookies and parse valid ones', () => {
    const cookieString = 'key1=value1; malformed-cookie; key2=value2';
    const result = parseCookieData(cookieString);
    expect(result).toEqual({ key1: 'value1', key2: 'value2' });
  });

  it('should ignore cookies with missing values', () => {
    const cookieString = 'key1=value1; key2=; key3=value3';
    const result = parseCookieData(cookieString);
    expect(result).toEqual({ key1: 'value1', key3: 'value3' });
  });

  it('should ignore cookies with missing keys', () => {
    const cookieString = 'key1=value1; =value2; key3=value3';
    const result = parseCookieData(cookieString);
    expect(result).toEqual({ key1: 'value1', key3: 'value3' });
  });

  it('should return null if all cookies are malformed', () => {
    const cookieString = 'malformed-cookie; another-malformed-cookie';
    const result = parseCookieData(cookieString);
    expect(result).toBeNull();
  });

  it('should handle special characters in cookie values', () => {
    const cookieString =
      'key1=value-with-dashes_and_underscores; key2=value/with/slashes';
    const result = parseCookieData(cookieString);
    expect(result).toEqual({
      key1: 'value-with-dashes_and_underscores',
      key2: 'value/with/slashes',
    });
  });

  it('should handle cookies with no value (just key)', () => {
    const cookieString = 'key1=value1; key2; key3=value3';
    const result = parseCookieData(cookieString);
    expect(result).toEqual({ key1: 'value1', key3: 'value3' });
  });

  it('should return null if the input is not a string', () => {
    const cookieString = null as any;
    const result = parseCookieData(cookieString);
    expect(result).toBeNull();
  });

  it('should return null if the input is undefined', () => {
    const cookieString = undefined as any;
    const result = parseCookieData(cookieString);
    expect(result).toBeNull();
  });
});
