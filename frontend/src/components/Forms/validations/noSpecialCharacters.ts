// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
function noSpecialCharacters(value: string | null | undefined): boolean {
  if (value === null || value === undefined || value === '') {
    return true;
  }

  const validPattern = /^[\p{L}\p{N}\s._-]+$/u;

  return validPattern.test(String(value));
}

export default noSpecialCharacters;
