import { useState, useEffect, useCallback } from 'react';
import { FetchApiService } from '../services/api';
import { GetAllParams } from '../services/api/IApiService';

interface UseListResult<T> {
  data: T[];
  loading: boolean;
  error: unknown;
  getAll: (innerEndpoint: string, innerParams?: GetAllParams) => Promise<void>;
}

function useList<T>(
  apiService: FetchApiService,
  endpoint: string,
  params?: GetAllParams,
): UseListResult<T> {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const getAll = useCallback(
    async (innerEndpoint: string, innerParams?: GetAllParams) => {
      setLoading(true);
      try {
        const response = await apiService.getAll<T>(innerEndpoint, innerParams);
        setData(response.data);
        setLoading(false);
      } catch (err) {
        setError(err);
        setLoading(false);
      }
    },
    [apiService],
  );

  useEffect(() => {
    getAll(endpoint, params);
  }, [getAll, endpoint, params]);

  return { data, loading, error, getAll };
}

export default useList;
