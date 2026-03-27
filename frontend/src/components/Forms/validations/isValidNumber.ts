// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
export function isValidNumber(
  value: unknown,
  decimalPlaces: number,
  allowNegatives: boolean,
): boolean {
  if (value == null || value === '') return true;

  if (!isValidTypeAndFormat(value, allowNegatives)) return false;

  const numValue = Number(value);

  if (!Number.isFinite(numValue)) return false;
  if (!allowNegatives && numValue < 0) return false;

  return hasValidDecimalPlaces(numValue, decimalPlaces);
}

function isValidTypeAndFormat(value: unknown, allowNegatives: boolean): boolean {
  if (typeof value === 'number') return !String(value).toLowerCase().includes('e');
  if (typeof value === 'string') return isValidStringNumber(value, allowNegatives);
  return false;
}

function isValidStringNumber(value: string, allowNegatives: boolean): boolean {
  if (value !== value.trim()) return false;
  if (value.toLowerCase().includes('e')) return false;
  const pattern = getNumberPattern(allowNegatives);
  return pattern.test(value);
}

function getNumberPattern(allowNegatives: boolean): RegExp {
  return allowNegatives ? /^[+-]?\d+(\.\d+)?$/ : /^\+?\d+(\.\d+)?$/;
}

function hasValidDecimalPlaces(numValue: number, decimalPlaces: number): boolean {
  const numString = String(numValue);
  const decimalIndex = numString.indexOf('.');

  if (decimalIndex === -1) return true;

  return numString.length - decimalIndex - 1 <= decimalPlaces;
}
