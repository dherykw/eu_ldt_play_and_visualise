// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook, act, waitFor } from '@testing-library/react';
import { IApiService } from '../../../src/services/api';
import { useValidateUnique } from '../../../src/hooks/useValidateUnique';

const mockApiService: IApiService = {
  request: jest.fn(),
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  subscribeToSse: jest.fn(),
};

describe('useValidateUnique', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  it('should return true for a unique value in create mode', async () => {
    (mockApiService.request as jest.Mock).mockResolvedValueOnce([]);

    const createModeConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      isEditContext: false,
      serverErrorMessage: 'Server error',
      connectionErrorMessage: 'Connection error',
    };
    const { result } = renderHook(() => useValidateUnique(createModeConfig));

    let validationResult: boolean;
    await act(async () => {
      const validationPromise = result.current.validator('uniqueName');
      jest.runAllTimers();
      validationResult = await validationPromise;
    });

    await waitFor(() => {
      expect(validationResult).toBe(true);
      expect(mockApiService.request).toHaveBeenCalledWith('dataSources/name/uniqueName', 'GET');
      expect(result.current.isValidating).toBe(false);
    });
  });

  it('should return false for a duplicate value in create mode', async () => {
    (mockApiService.request as jest.Mock).mockResolvedValueOnce([
      { id: '1', name: 'duplicateName' },
    ]);

    const duplicateValueConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      isEditContext: false,
      serverErrorMessage: 'Server error',
      connectionErrorMessage: 'Connection error',
    };
    const { result } = renderHook(() => useValidateUnique(duplicateValueConfig));

    let validationResult: boolean;
    await act(async () => {
      const validationPromise = result.current.validator('duplicateName');
      jest.runAllTimers();
      validationResult = await validationPromise;
    });

    await waitFor(() => {
      expect(validationResult).toBe(false);
      expect(mockApiService.request).toHaveBeenCalledWith('dataSources/name/duplicateName', 'GET');
      expect(result.current.isValidating).toBe(false);
    });
  });

  it('should return true when API returns an empty array (unique)', async () => {
    (mockApiService.request as jest.Mock).mockResolvedValueOnce([]);

    const createModeConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      isEditContext: false,
      serverErrorMessage: 'Server error',
      connectionErrorMessage: 'Connection error',
    };
    const { result } = renderHook(() => useValidateUnique(createModeConfig));

    let validationResult: boolean;
    await act(async () => {
      const validationPromise = result.current.validator('uniqueNameFromArray');
      jest.runAllTimers();
      validationResult = await validationPromise;
    });

    await waitFor(() => {
      expect(validationResult).toBe(true);
      expect(mockApiService.request).toHaveBeenCalledWith(
        'dataSources/name/uniqueNameFromArray',
        'GET',
      );
      expect(result.current.isValidating).toBe(false);
    });
  });

  it('should return false when API returns a non-empty array (duplicate)', async () => {
    (mockApiService.request as jest.Mock).mockResolvedValueOnce([
      { name: 'duplicateNameFromArray' },
    ]);

    const duplicateValueConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      isEditContext: false,
      serverErrorMessage: 'Server error',
      connectionErrorMessage: 'Connection error',
    };
    const { result } = renderHook(() => useValidateUnique(duplicateValueConfig));

    let validationResult: boolean;
    await act(async () => {
      const validationPromise = result.current.validator('duplicateNameFromArray');
      jest.runAllTimers();
      validationResult = await validationPromise;
    });

    await waitFor(() => {
      expect(validationResult).toBe(false);
      expect(mockApiService.request).toHaveBeenCalledWith(
        'dataSources/name/duplicateNameFromArray',
        'GET',
      );
      expect(result.current.isValidating).toBe(false);
    });
  });

  it('should return true for a duplicate value matching initialValue in edit mode', async () => {
    (mockApiService.request as jest.Mock).mockResolvedValueOnce([{ id: '1', name: 'initialName' }]);

    const editModeInitialValueConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      initialValue: 'initialName',
      isEditContext: true,
      serverErrorMessage: 'Server error',
      connectionErrorMessage: 'Connection error',
    };
    const { result } = renderHook(() => useValidateUnique(editModeInitialValueConfig));

    let validationResult: boolean;
    await act(async () => {
      const validationPromise = result.current.validator('initialName');
      jest.runAllTimers();
      validationResult = await validationPromise;
    });

    await waitFor(() => {
      expect(validationResult).toBe(true);
      expect(mockApiService.request).not.toHaveBeenCalled();
      expect(result.current.isValidating).toBe(false);
    });
  });

  it('should return false for a duplicate value not matching initialValue in edit mode', async () => {
    (mockApiService.request as jest.Mock).mockResolvedValueOnce([{ id: '2', name: 'anotherName' }]);

    const editModeDuplicateValueConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      initialValue: 'initialName',
      isEditContext: true,
      serverErrorMessage: 'Server error',
      connectionErrorMessage: 'Connection error',
    };
    const { result } = renderHook(() => useValidateUnique(editModeDuplicateValueConfig));

    let validationResult: boolean;
    await act(async () => {
      const validationPromise = result.current.validator('anotherName');
      jest.runAllTimers();
      validationResult = await validationPromise;
    });

    await waitFor(() => {
      expect(validationResult).toBe(false);
      expect(mockApiService.request).toHaveBeenCalledWith('dataSources/name/anotherName', 'GET');
      expect(result.current.isValidating).toBe(false);
    });
  });

  it('should debounce API calls', async () => {
    (mockApiService.request as jest.Mock).mockRejectedValue({
      response: { status: 404 },
    });

    const debounceConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      isEditContext: false,
      serverErrorMessage: 'Server error',
      connectionErrorMessage: 'Connection error',
    };
    const { result } = renderHook(() => useValidateUnique(debounceConfig));

    act(() => {
      result.current.validator('test1');
      jest.advanceTimersByTime(100);
      result.current.validator('test2');
      jest.advanceTimersByTime(100);
      result.current.validator('test3');
      jest.advanceTimersByTime(500); // This should trigger the API call
    });

    await waitFor(() => {
      expect(mockApiService.request).toHaveBeenCalledTimes(1);
      expect(mockApiService.request).toHaveBeenCalledWith('dataSources/name/test3', 'GET');
    });
  });

  it('should handle API connection error (API call throws an error)', async () => {
    (mockApiService.request as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

    const apiErrorConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      isEditContext: false,
      serverErrorMessage: 'Server error',
      connectionErrorMessage: 'Connection error',
    };
    const { result } = renderHook(() => useValidateUnique(apiErrorConfig));

    let caughtError: Error;
    await act(async () => {
      const validationPromise = result.current.validator('someName');
      jest.runAllTimers();
      try {
        await validationPromise;
      } catch (error: unknown) {
        caughtError = error as Error;
      }
    });

    await waitFor(() => {
      expect(caughtError).toEqual(new Error('Connection error'));
      expect(mockApiService.request).toHaveBeenCalledWith('dataSources/name/someName', 'GET');
      expect(result.current.isValidating).toBe(false);
    });
  });

  it('should return true if value is empty', async () => {
    const emptyValueConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      isEditContext: false,
      serverErrorMessage: 'Server error',
      connectionErrorMessage: 'Connection error',
    };
    const { result } = renderHook(() => useValidateUnique(emptyValueConfig));

    let validationResult: boolean;
    await act(async () => {
      const validationPromise = result.current.validator('');
      jest.runAllTimers();
      validationResult = await validationPromise;
    });

    await waitFor(() => {
      expect(validationResult).toBe(true);
      expect(mockApiService.request).not.toHaveBeenCalled();
      expect(result.current.isValidating).toBe(false);
    });
  });

  it('should work correctly with MunicipalitiesModel', async () => {
    interface MunicipalitiesModel {
      id: string;
      name: string;
      region: string;
    }

    (mockApiService.request as jest.Mock).mockResolvedValueOnce([]);

    const municipalitiesConfig = {
      apiService: mockApiService,
      resourceName: 'municipalities',
      fieldName: 'name',
      isEditContext: false,
      serverErrorMessage: 'Server error',
      connectionErrorMessage: 'Connection error',
    };
    const { result } = renderHook(() => {
      const hook = useValidateUnique<MunicipalitiesModel>(municipalitiesConfig);
      return hook;
    });

    let validationResult: boolean;
    await act(async () => {
      const validationPromise = result.current.validator('uniqueMunicipality');
      jest.runAllTimers();
      validationResult = await validationPromise;
    });

    await waitFor(() => {
      expect(validationResult).toBe(true);
      expect(mockApiService.request).toHaveBeenCalledWith(
        'municipalities/name/uniqueMunicipality',
        'GET',
      );
      expect(result.current.isValidating).toBe(false);
    });

    (mockApiService.request as jest.Mock).mockResolvedValueOnce([
      { id: 'muni1', name: 'duplicateMunicipality' },
    ]);

    await act(async () => {
      const validationPromise = result.current.validator('duplicateMunicipality');
      jest.runAllTimers();
      validationResult = await validationPromise;
    });

    await waitFor(() => {
      expect(validationResult).toBe(false);
      expect(mockApiService.request).toHaveBeenCalledWith(
        'municipalities/name/duplicateMunicipality',
        'GET',
      );
      expect(result.current.isValidating).toBe(false);
    });

    (mockApiService.request as jest.Mock).mockRejectedValueOnce(
      new Error('Network error for municipalities'),
    );

    let caughtErrorMunicipality: Error;
    await act(async () => {
      const validationPromise = result.current.validator('someMunicipality');
      jest.runAllTimers();
      try {
        await validationPromise;
      } catch (error: unknown) {
        caughtErrorMunicipality = error as Error;
      }
    });

    await waitFor(() => {
      expect(caughtErrorMunicipality).toEqual(new Error('Connection error'));
      expect(mockApiService.request).toHaveBeenCalledWith(
        'municipalities/name/someMunicipality',
        'GET',
      );
      expect(result.current.isValidating).toBe(false);
    });
  });

  it('should render ErrorUniqueSnackbar when there is an error', async () => {
    (mockApiService.request as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

    const ErrorUniqueSnackbarConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      isEditContext: false,
      serverErrorMessage: 'Server error',
      connectionErrorMessage: 'Connection error',
    };
    const { result } = renderHook(() => useValidateUnique(ErrorUniqueSnackbarConfig));

    await act(async () => {
      const validationPromise = result.current.validator('testValue');
      jest.runAllTimers();
      try {
        await validationPromise;
      } catch {
        // Expected error
      }
    });

    await waitFor(() => {
      const ErrorUniqueSnackbar = result.current.ErrorUniqueSnackbar;
      const snackbarElement = ErrorUniqueSnackbar();
      expect(snackbarElement).not.toBeNull();
      expect(result.current.currentErrorMessage).toBe('Connection error');
    });
  });

  it('should handle server error with code 500', async () => {
    const serverError = { code: '500', message: 'Internal Server Error' };
    (mockApiService.request as jest.Mock).mockRejectedValueOnce(serverError);

    const serverErrorConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      isEditContext: false,
      serverErrorMessage: 'Server error',
      connectionErrorMessage: 'Connection error',
    };
    const { result } = renderHook(() => useValidateUnique(serverErrorConfig));

    let caughtError: Error;
    await act(async () => {
      const validationPromise = result.current.validator('testValue');
      jest.runAllTimers();
      try {
        await validationPromise;
      } catch (error: unknown) {
        caughtError = error as Error;
      }
    });

    await waitFor(() => {
      expect(caughtError).toEqual(new Error('Server error'));
      expect(result.current.currentErrorMessage).toBe('Server error');
      expect(mockApiService.request).toHaveBeenCalledWith('dataSources/name/testValue', 'GET');
      expect(result.current.isValidating).toBe(false);
    });
  });
});
