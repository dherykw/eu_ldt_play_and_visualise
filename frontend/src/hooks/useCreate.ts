import { useState, useCallback } from 'react';
import { FetchApiService } from '../services/api';
import { CustomError } from '../services/api/IApiService';

interface UseCreateResult<T, R> {
  data: R | null;
  loading: boolean;
  error: CustomError | null;
  create: (payload: T) => Promise<void>;
}

function useCreate<T, R>(apiService: FetchApiService, endpoint: string): UseCreateResult<T, R> {
  const [data, setData] = useState<R | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<CustomError | null>(null);

  const create = useCallback(
    async (payload: T): Promise<void> => {
      setError(null);
      setLoading(true);
      try {
        const response = await apiService.create<T, R>(endpoint, payload);
        setData(response);
      } catch (err) {
        let errorMessage: CustomError;
        if (err instanceof Error) {
          errorMessage = new CustomError(
            err.message,
            (err as { code?: string }).code || 'CREATE_ERROR',
          );
        } else {
          errorMessage = new CustomError('An unknown error occurred', 'UNKNOWN_ERROR');
        }
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    },
    [apiService, endpoint],
  );

  return { data, loading, error, create };
}

export default useCreate;
