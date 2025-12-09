// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
export function createUniqueNameValidator(
  validator: (value: string) => Promise<boolean>,
  errorMessage: string,
  apiErrorMessage: string,
): (value: string) => Promise<string | boolean> {
  return async (value: string): Promise<string | boolean> => {
    try {
      const isUnique = await validator(value);
      return isUnique || errorMessage;
    } catch {
      return apiErrorMessage;
    }
  };
}
