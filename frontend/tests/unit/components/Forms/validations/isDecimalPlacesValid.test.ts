// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import isDecimalPlacesValid from '../../../../../src/components/Forms/validations/isDecimalPlacesValid';

describe('isDecimalPlacesValid', () => {
  it('should return true for integers', () => {
    expect(isDecimalPlacesValid(123, 6)).toBe(true);
  });

  it('should return true for numbers with fewer decimal places than the limit', () => {
    expect(isDecimalPlacesValid(12.34, 6)).toBe(true);
    expect(isDecimalPlacesValid(12.34567, 6)).toBe(true);
  });

  it('should return true for numbers with exactly the limit of decimal places', () => {
    expect(isDecimalPlacesValid(12.345678, 6)).toBe(true);
  });

  it('should return false for numbers with more decimal places than the limit', () => {
    expect(isDecimalPlacesValid(12.3456789, 6)).toBe(false);
    expect(isDecimalPlacesValid(0.1234567, 6)).toBe(false);
  });

  it('should return true for negative numbers with valid decimal places', () => {
    expect(isDecimalPlacesValid(-12.345678, 6)).toBe(true);
  });

  it('should return false for negative numbers with invalid decimal places', () => {
    expect(isDecimalPlacesValid(-12.3456789, 6)).toBe(false);
  });

  it('should return true for zero', () => {
    expect(isDecimalPlacesValid(0, 6)).toBe(true);
  });

  it('should return true for string representations of integers', () => {
    expect(isDecimalPlacesValid('123', 6)).toBe(true);
  });

  it('should return true for string representations of numbers with valid decimal places', () => {
    expect(isDecimalPlacesValid('12.345', 6)).toBe(true);
    expect(isDecimalPlacesValid('-12.345678', 6)).toBe(true);
  });

  it('should return false for string representations of numbers with invalid decimal places', () => {
    expect(isDecimalPlacesValid('12.3456789', 6)).toBe(false);
    expect(isDecimalPlacesValid('-0.1234567', 6)).toBe(false);
  });

  it('should return true for empty string', () => {
    expect(isDecimalPlacesValid('', 6)).toBe(true);
  });

  it('should return true for null', () => {
    expect(isDecimalPlacesValid(null, 6)).toBe(true);
  });

  it('should return true for undefined', () => {
    expect(isDecimalPlacesValid(undefined, 6)).toBe(true);
  });

  it('should return true for non-numeric strings', () => {
    expect(isDecimalPlacesValid('abc', 6)).toBe(true);
  });

  it('should handle different decimal place limits correctly', () => {
    expect(isDecimalPlacesValid(1.23, 2)).toBe(true);
    expect(isDecimalPlacesValid(1.234, 2)).toBe(false);
    expect(isDecimalPlacesValid(1.2345, 4)).toBe(true);
  });

  it('should return true for numbers that are exactly integers when decimalPlaces is 0', () => {
    expect(isDecimalPlacesValid(123, 0)).toBe(true);
  });

  it('should return false for numbers with any decimal places when decimalPlaces is 0', () => {
    expect(isDecimalPlacesValid(123.1, 0)).toBe(false);
  });
});
