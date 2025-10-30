// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {
  getIdFromObjectOrString,
  IdNameType,
} from '../../../../../src/components/Forms/utils/formUtils';

describe('getIdFromObjectOrString', () => {
  it('should return an empty string if the value is null', () => {
    expect(getIdFromObjectOrString(null)).toBe('');
  });

  it('should return an empty string if the value is undefined', () => {
    expect(getIdFromObjectOrString(undefined)).toBe('');
  });

  it('should return the id property if the value is a valid IdNameType object', () => {
    const obj: IdNameType = { id: '123', name: 'Test Name' };
    expect(getIdFromObjectOrString(obj)).toBe('123');
  });

  it('should return the string value if the value is a string', () => {
    const str = 'testString';
    expect(getIdFromObjectOrString(str)).toBe('testString');
  });

  it('should return the id property if the value is an object with id and name and extra properties', () => {
    const obj = { id: '456', name: 'Another Name', extra: 'property' };
    expect(getIdFromObjectOrString(obj)).toBe('456');
  });

  it('should return the original value if it is an object that does not conform to IdNameType and is not a string', () => {
    const obj = { someKey: 'someValue' };
    expect(getIdFromObjectOrString(obj as unknown as string)).toBe(obj as unknown as string);
  });

  it('should return an empty string for an empty string input', () => {
    expect(getIdFromObjectOrString('')).toBe('');
  });
});
