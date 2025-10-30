// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
export type IdNameType = { id: string; name: string };

function isIdNameObject(value: string | IdNameType | undefined): value is IdNameType {
  return typeof value === 'object' && value !== null && 'id' in value && 'name' in value;
}

export const getIdFromObjectOrString = (value: string | IdNameType | undefined | null): string => {
  if (!value) {
    return '';
  }
  if (isIdNameObject(value)) {
    return value.id;
  }
  return value;
};
