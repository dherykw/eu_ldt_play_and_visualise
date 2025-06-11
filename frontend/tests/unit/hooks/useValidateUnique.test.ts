import { renderHook, act, waitFor } from '@testing-library/react';
import { IApiService } from '../../../src/services/api';
import { useValidateUnique } from '../../../src/hooks/useValidateUnique';

// Mock the IApiService
const mockApiService: IApiService = {
  request: jest.fn(),
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

describe('useValidateUnique', () => {
  // Increase timeout for async tests
  jest.setTimeout(10000);

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers(); // Use fake timers for debouncing
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers(); // Restore real timers
  });

  it('should return true for a unique value in create mode', async () => {
    // Simulate API returning an empty array for unique name
    (mockApiService.request as jest.Mock).mockResolvedValueOnce([]);

    const createModeConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      isEditContext: false,
    };
    const { result } = renderHook(() => useValidateUnique(createModeConfig));

    let validationResult: boolean | undefined;
    await act(async () => {
      const validationPromise = result.current.validator('uniqueName');
      jest.runAllTimers(); // Advance timers for debounce
      validationResult = await validationPromise;
    });

    await waitFor(() => {
      expect(validationResult).toBe(true);
      expect(mockApiService.request).toHaveBeenCalledWith('dataSources/name/uniqueName', 'GET');
      expect(result.current.isValidating).toBe(false);
    });
  });

  it('should return false for a duplicate value in create mode', async () => {
    // Simulate existing record
    (mockApiService.request as jest.Mock).mockResolvedValueOnce({
      name: 'duplicateName',
    });

    const duplicateValueConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      isEditContext: false,
    };
    const { result } = renderHook(() => useValidateUnique(duplicateValueConfig));

    let validationResult: boolean | undefined;
    await act(async () => {
      const validationPromise = result.current.validator('duplicateName');
      jest.runAllTimers(); // Advance timers for debounce
      validationResult = await validationPromise;
    });

    await waitFor(() => {
      expect(validationResult).toBe(false);
      expect(mockApiService.request).toHaveBeenCalledWith('dataSources/name/duplicateName', 'GET');
      expect(result.current.isValidating).toBe(false);
    });
  });

  it('should return true when API returns an empty array (unique)', async () => {
    // Simulate API returning an empty array for unique name
    (mockApiService.request as jest.Mock).mockResolvedValueOnce([]);

    const createModeConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      isEditContext: false,
    };
    const { result } = renderHook(() => useValidateUnique(createModeConfig));

    let validationResult: boolean | undefined;
    await act(async () => {
      const validationPromise = result.current.validator('uniqueNameFromArray');
      jest.runAllTimers(); // Advance timers for debounce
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
    // Simulate API returning a non-empty array for duplicate name
    (mockApiService.request as jest.Mock).mockResolvedValueOnce([
      { name: 'duplicateNameFromArray' },
    ]);

    const duplicateValueConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      isEditContext: false,
    };
    const { result } = renderHook(() => useValidateUnique(duplicateValueConfig));

    let validationResult: boolean | undefined;
    await act(async () => {
      const validationPromise = result.current.validator('duplicateNameFromArray');
      jest.runAllTimers(); // Advance timers for debounce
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
    // Simulate existing record
    (mockApiService.request as jest.Mock).mockResolvedValueOnce({
      name: 'initialName',
    });

    const editModeInitialValueConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      initialValue: 'initialName',
      isEditContext: true,
    };
    const { result } = renderHook(() => useValidateUnique(editModeInitialValueConfig));

    let validationResult: boolean | undefined;
    await act(async () => {
      const validationPromise = result.current.validator('initialName');
      jest.runAllTimers(); // Advance timers for debounce
      validationResult = await validationPromise;
    });

    await waitFor(() => {
      expect(validationResult).toBe(true);
      // No API call expected if value matches initialValue in edit context
      expect(mockApiService.request).not.toHaveBeenCalled();
      expect(result.current.isValidating).toBe(false);
    });
  });

  it('should return false for a duplicate value not matching initialValue in edit mode', async () => {
    // Simulate existing record
    (mockApiService.request as jest.Mock).mockResolvedValueOnce({
      name: 'anotherName',
    });

    const editModeDuplicateValueConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      initialValue: 'initialName',
      isEditContext: true,
    };
    const { result } = renderHook(() => useValidateUnique(editModeDuplicateValueConfig));

    let validationResult: boolean | undefined;
    await act(async () => {
      const validationPromise = result.current.validator('anotherName');
      jest.runAllTimers(); // Advance timers for debounce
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

  it('should handle API call failures gracefully', async () => {
    // Simulate network error
    (mockApiService.request as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

    const apiFailureConfig = {
      apiService: mockApiService,
      resourceName: 'dataSources',
      fieldName: 'name',
      isEditContext: false,
    };
    const { result } = renderHook(() => useValidateUnique(apiFailureConfig));

    let validationResult: boolean | undefined;
    await act(async () => {
      const validationPromise = result.current.validator('someName');
      jest.runAllTimers();
      validationResult = await validationPromise;
    });

    await waitFor(() => {
      expect(validationResult).toBe(false);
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
    };
    const { result } = renderHook(() => useValidateUnique(emptyValueConfig));

    let validationResult: boolean | undefined;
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
});
