// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook } from '@testing-library/react';
import { ApiServiceContext, useApiService } from '../../../src/context/ApiServiceContext';
import { IApiService } from '../../../src/services/api/IApiService';

const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

describe('useApiService', () => {
  it('should return the ApiService context when used within a provider', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <ApiServiceContext.Provider value={mockApiService}>{children}</ApiServiceContext.Provider>
    );

    const { result } = renderHook(() => useApiService(), { wrapper });
    expect(result.current).toBe(mockApiService);
  });

  it('should throw an error when not used within a provider', () => {
    expect(() => renderHook(() => useApiService())).toThrow(
      'useApiService must be used within an ApiServiceProvider',
    );
  });
});
