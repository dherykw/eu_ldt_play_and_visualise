// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { createUniqueNameValidator } from '../../../../../src/components/Forms/validations/useUniqueNameValidator';

describe('createUniqueNameValidator', () => {
  const mockValidator = jest.fn();
  const errorMessage = 'Name already exists';
  const apiErrorMessage = 'API error occurred';

  beforeEach(() => {
    mockValidator.mockClear();
  });

  it('should return true when validator returns true', async () => {
    mockValidator.mockResolvedValue(true);
    const validator = createUniqueNameValidator(mockValidator, errorMessage, () => apiErrorMessage);

    const result = await validator('unique-name');

    expect(result).toBe(true);
    expect(mockValidator).toHaveBeenCalledWith('unique-name');
  });

  it('should return error message when validator returns false', async () => {
    mockValidator.mockResolvedValue(false);
    const validator = createUniqueNameValidator(mockValidator, errorMessage, () => apiErrorMessage);

    const result = await validator('duplicate-name');

    expect(result).toBe(errorMessage);
    expect(mockValidator).toHaveBeenCalledWith('duplicate-name');
  });

  it('should return API error message when validator throws an error', async () => {
    mockValidator.mockRejectedValue(new Error('Network error'));
    const validator = createUniqueNameValidator(mockValidator, errorMessage, () => apiErrorMessage);

    const result = await validator('test-name');

    expect(result).toBe('Network error');
    expect(mockValidator).toHaveBeenCalledWith('test-name');
  });

  it('should handle multiple calls with different values', async () => {
    mockValidator.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    const validator = createUniqueNameValidator(mockValidator, errorMessage, () => apiErrorMessage);

    const result1 = await validator('unique-name');
    const result2 = await validator('duplicate-name');

    expect(result1).toBe(true);
    expect(result2).toBe(errorMessage);
    expect(mockValidator).toHaveBeenCalledTimes(2);
  });

  it('should handle validator rejection without specific error', async () => {
    mockValidator.mockRejectedValue('Unknown error');
    const validator = createUniqueNameValidator(mockValidator, errorMessage, () => apiErrorMessage);

    const result = await validator('test-name');

    expect(result).toBe(apiErrorMessage);
  });
});
