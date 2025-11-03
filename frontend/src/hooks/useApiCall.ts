// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useState, useCallback } from 'react';
import { FetchApiService } from '../services/api';
import { CustomError, HttpMethod } from '../services/api/IApiService';

interface UseApiCallResult<T> {
  data: T | null;
  loading: boolean;
  error: CustomError | null;
  makeCall: (resourceName: string, method: HttpMethod, options?: RequestInit) => Promise<void>;
}

function useApiCall<T>(apiService: FetchApiService): UseApiCallResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<CustomError | null>(null);

  const makeCall = useCallback(
    async (resourceName: string, method: HttpMethod, options?: RequestInit): Promise<void> => {
      setError(null);
      setLoading(true);
      try {
        const response = await apiService.request<T>(resourceName, method, options);
        setData(response);
      } catch (err) {
        let errorMessage: CustomError;
        if (err instanceof Error) {
          errorMessage = new CustomError(
            err.message,
            (err as { code?: string }).code ?? 'API_CALL_ERROR',
          );
        } else {
          errorMessage = new CustomError('An unknown error occurred', 'UNKNOWN_ERROR');
        }
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    },
    [apiService],
  );

  return { data, loading, error, makeCall };
}

export default useApiCall;
