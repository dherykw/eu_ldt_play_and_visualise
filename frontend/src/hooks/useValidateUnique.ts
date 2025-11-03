// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { IApiService } from '../services/api';

interface UseValidateUniqueProps {
  apiService: IApiService;
  resourceName: string;
  fieldName: string;
  initialValue?: string;
  isEditContext: boolean;
}

export const useValidateUnique = <T extends { id: string | number }>({
  apiService,
  resourceName,
  fieldName,
  initialValue,
  isEditContext,
}: UseValidateUniqueProps) => {
  const [isValidating, setIsValidating] = useState(false);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  const performValidation = useCallback(
    async (value: string) => {
      if (!value) {
        return true;
      }

      if (isEditContext && value === initialValue) {
        return true;
      }

      const response = await apiService.request<T[]>(
        `${resourceName}/${fieldName}/${encodeURIComponent(value)}`,
        'GET',
      );
      // If the response is an empty array, the value is unique
      if (Array.isArray(response) && response.length === 0) {
        return true;
      }
      // If the response is a non-empty array, the value is not unique
      return false;
    },
    [apiService, resourceName, fieldName, initialValue, isEditContext],
  );

  const validator = useCallback(
    (value: string) => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }

      return new Promise<boolean>((resolve, reject) => {
        debounceTimer.current = setTimeout(async () => {
          setIsValidating(true);
          try {
            const result = await performValidation(value);
            resolve(result);
          } catch {
            reject(new Error('API_CONNECTION_ERROR'));
          } finally {
            setIsValidating(false);
          }
        }, 500);
      });
    },
    [performValidation],
  );

  useEffect(
    () => () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    },
    [],
  );

  return { validator, isValidating };
};

export default useValidateUnique;
