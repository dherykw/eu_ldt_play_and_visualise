// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { IFilter, IFilterOperator } from '../config/interfaces';
import { useApiService } from '../context/ApiServiceContext';

interface UseServerAutocompleteOptions {
  resourceName: string;
  filterField?: string;
  pageSize?: number;
  additionalFilters?: IFilter[];
  debounceMs?: number;
}

interface UseServerAutocompleteReturn<T> {
  options: T[];
  loading: boolean;
  error: string | null;
  search: (query: string) => void;
  reset: () => void;
}

function useServerAutocomplete<T>({
  resourceName,
  filterField = 'name',
  pageSize = 10,
  additionalFilters = [],
  debounceMs = 300,
}: UseServerAutocompleteOptions): UseServerAutocompleteReturn<T> {
  const apiService = useApiService();
  const [options, setOptions] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const stableAdditionalFilters = useMemo(
    () => additionalFilters,
    [JSON.stringify(additionalFilters)],
  );

  const reset = useCallback(() => {
    setOptions([]);
    setError(null);
    setLoading(false);
  }, []);

  const fetchData = useCallback(
    async (searchQuery: string) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      const filters: IFilter[] = [...stableAdditionalFilters];

      if (searchQuery !== '') {
        filters.push({
          field: filterField,
          op: IFilterOperator.LK,
          value: searchQuery,
        });
      }

      setLoading(true);
      setError(null);

      try {
        const response = await apiService.getAll<T>(resourceName, {
          filters,
          page: 1,
          pageSize,
          select: true,
        });

        if (controller.signal.aborted) {
          return;
        }

        if (response && typeof response === 'object' && 'data' in response) {
          setOptions(response.data ?? []);
        } else {
          setOptions(response ?? []);
        }
      } catch (err) {
        if (controller.signal.aborted) {
          return;
        }
        setError(String(err));
        setOptions([]);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [apiService, resourceName, filterField, pageSize, stableAdditionalFilters],
  );

  const search = useCallback(
    (query: string) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(() => {
        void fetchData(query);
      }, debounceMs);
    },
    [fetchData, debounceMs],
  );

  useEffect(() => {
    void fetchData('');
  }, [fetchData]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  return { options, loading, error, search, reset };
}

export default useServerAutocomplete;
