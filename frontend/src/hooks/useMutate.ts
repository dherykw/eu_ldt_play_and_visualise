// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useState, useCallback } from 'react';
import { IApiService, CustomError } from '../services/api/IApiService';

interface UseMutateResult<T, R> {
  data: R | null;
  loading: boolean;
  error: CustomError | null;
  create: (payload: T) => Promise<void>;
  update: (id: string, payload: T) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

function useMutate<T, R>(apiService: IApiService, endpoint: string): UseMutateResult<T, R> {
  const [data, setData] = useState<R | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<CustomError | null>(null);

  const executeMutation = useCallback(
    async <Args extends unknown[], ResponseType>(
      mutationFn: (...args: Args) => Promise<ResponseType>,
      ...args: Args
    ): Promise<void> => {
      setError(null);
      setLoading(true);
      try {
        const response = await mutationFn(...args);
        // Only set data if the response is not void (e.g., for create/update)
        if (response === undefined) {
          setData(null); // For delete operations, set data to null
        } else {
          setData(response as R); // Cast to R, as T and R are the generic types for the hook
        }
      } catch (err) {
        let errorMessage: CustomError;
        if (err instanceof CustomError) {
          errorMessage = err;
        } else if (err instanceof Error) {
          errorMessage = new CustomError(
            err.message,
            (err as { code?: string }).code ?? 'MUTATION_ERROR',
          );
        } else {
          errorMessage = new CustomError('An unknown error occurred', 'UNKNOWN_ERROR');
        }
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const create = useCallback(
    async (payload: T): Promise<void> => {
      await executeMutation(apiService.create.bind(apiService), endpoint, payload);
    },
    [apiService, endpoint, executeMutation],
  );

  const update = useCallback(
    async (id: string, payload: T): Promise<void> => {
      await executeMutation(apiService.update.bind(apiService), endpoint, id, payload);
    },
    [apiService, endpoint, executeMutation],
  );

  const remove = useCallback(
    async (id: string): Promise<void> => {
      await executeMutation(apiService.delete.bind(apiService), endpoint, id);
    },
    [apiService, endpoint, executeMutation],
  );

  return { data, loading, error, create, update, remove };
}

export default useMutate;
