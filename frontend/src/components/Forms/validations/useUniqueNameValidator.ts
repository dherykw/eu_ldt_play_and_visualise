// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
export function createUniqueNameValidator(
  validator: (value: string) => Promise<boolean>,
  errorMessage: string,
  getApiErrorMessage: () => string,
): (value: string) => Promise<string | boolean> {
  return async (value: string): Promise<string | boolean> => {
    try {
      const isUnique = await validator(value);
      return isUnique || errorMessage;
    } catch (error) {
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return getApiErrorMessage();
    }
  };
}
