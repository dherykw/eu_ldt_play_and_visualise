// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { IApiService, CustomError, GetAllParams } from '../services/api/IApiService';

interface UseListProps {
  trigger?: number;
}

interface UseListResult<T> {
  data: T[];
  loading: boolean;
  error: CustomError | null;
  getAll: (innerEndpoint: string, innerParams?: GetAllParams) => Promise<void>;
  setTrigger: (newTrigger: number) => void;
}

function useList<T>(
  apiService: IApiService,
  endpoint: string,
  params?: GetAllParams,
  props?: UseListProps,
): UseListResult<T> {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<CustomError | null>(null);
  const [trigger, setTrigger] = useState<number>(props?.trigger ?? 0);

  const getAll = useCallback(
    async (innerEndpoint: string, innerParams?: GetAllParams) => {
      setError(null);
      setLoading(true);
      try {
        const response = await apiService.getAll<T>(innerEndpoint, innerParams);
        setData(response);
      } catch (err) {
        let errorMessage: CustomError;
        if (err instanceof CustomError) {
          errorMessage = err;
        } else if (err instanceof Error) {
          errorMessage = new CustomError(
            err.message,
            (err as { code?: string }).code ?? 'FETCH_ERROR',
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

  const previousTrigger = useRef<number>(trigger);
  useEffect(() => {
    if (trigger !== previousTrigger.current) {
      getAll(endpoint, params);
      previousTrigger.current = trigger;
    }
  }, [getAll, endpoint, params, trigger]);

  return { data, loading, error, getAll, setTrigger };
}

export default useList;
