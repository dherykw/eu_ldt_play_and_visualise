// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
function isDecimalPlacesValid(
  value: string | number | null | undefined,
  decimalPlaces: number,
): boolean {
  if (value === null || value === undefined || value === '') {
    return true; // Allow empty values, as 'required' rule handles this
  }

  const numValue = Number(value);

  if (Number.isNaN(numValue)) {
    return true; // Allow non-numeric values to be handled by 'type="number"' or other rules
  }

  const stringValue = String(numValue);
  const decimalPart = stringValue.split('.')[1];

  if (decimalPart === undefined) {
    return true; // No decimal part, so it's valid
  }

  return decimalPart.length <= decimalPlaces;
}

export default isDecimalPlacesValid;
