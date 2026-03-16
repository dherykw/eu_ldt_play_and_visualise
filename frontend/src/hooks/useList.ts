// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { CustomError, GetAllParams, IApiService } from '../services/api/IApiService';
import { deepEqual } from '../utils/deepEqual';

interface UseListProps {
  trigger?: number;
  enableServerPagination?: boolean;
  initialPage?: number;
  initialPageSize?: number;
}

interface UseListResult<T> {
  data: T[];
  pagination?: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
  loading: boolean;
  error: CustomError | null;
  getAll: (innerEndpoint: string, innerParams?: GetAllParams) => Promise<void>;
  setTrigger: (newTrigger: number) => void;
  handlePageChange?: (newPage: number) => void;
  handlePageSizeChange?: (newSize: number) => void;
  currentPage?: number;
  currentPageSize?: number;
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

  const [pagination, setPagination] = useState<
    | {
        total: number;
        page: number;
        pageSize: number;
        totalPages: number;
      }
    | undefined
  >(undefined);

  const [page, setPage] = useState(props?.initialPage ?? 1);
  const [pageSize, setPageSize] = useState(props?.initialPageSize ?? 10);

  const pageRef = useRef(page);
  const pageSizeRef = useRef(pageSize);
  pageRef.current = page;
  pageSizeRef.current = pageSize;

  const previousParamsRef = useRef<GetAllParams | undefined>(params);

  const getAll = useCallback(
    async (innerEndpoint: string, innerParams?: GetAllParams) => {
      setError(null);
      setLoading(true);
      try {
        const finalParams = props?.enableServerPagination
          ? { ...innerParams, page: pageRef.current, pageSize: pageSizeRef.current }
          : innerParams;

        const response = await apiService.getAll<T>(innerEndpoint, finalParams);

        if (
          response &&
          typeof response === 'object' &&
          'data' in response &&
          'pagination' in response
        ) {
          setData(response.data);
          setPagination(response.pagination);
        } else {
          setData(response);
          setPagination(undefined);
        }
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
    [apiService, props?.enableServerPagination],
  );

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
    setTrigger(Date.now());
  }, []);

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
    setTrigger(Date.now());
  }, []);

  const previousTrigger = useRef<number>(trigger);
  useEffect(() => {
    const paramsChanged = deepEqual(previousParamsRef.current, params) === false;

    if (paramsChanged && props?.enableServerPagination) {
      setPage(1);
      pageRef.current = 1;
      previousParamsRef.current = params;
      setTrigger(Date.now());
      return;
    }

    if (trigger !== previousTrigger.current) {
      getAll(endpoint, params);
      previousTrigger.current = trigger;
    }
  }, [getAll, endpoint, params, trigger, props?.enableServerPagination]);

  if (props?.enableServerPagination) {
    return {
      data,
      pagination,
      loading,
      error,
      getAll,
      setTrigger,
      handlePageChange,
      handlePageSizeChange,
      currentPage: page,
      currentPageSize: pageSize,
    };
  }

  return { data, pagination, loading, error, getAll, setTrigger };
}

export default useList;
