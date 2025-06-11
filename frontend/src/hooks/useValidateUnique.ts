/* eslint-disable operator-linebreak */
import { useState, useEffect, useCallback, useRef } from 'react';
import { IApiService } from '../services/api';
import { DataSourceModel } from '../models/datasources.model';

interface UseValidateUniqueProps {
  apiService: IApiService;
  resourceName: string;
  fieldName: string;
  initialValue?: string;
  isEditContext: boolean;
}

export const useValidateUnique = ({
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

      setIsValidating(true);
      try {
        const response = await apiService.request<DataSourceModel>(
          `${resourceName}/${fieldName}/${value}`,
          'GET',
        );
        if (response) {
          return false;
        }
        return true;
      } catch (error: unknown) {
        if (
          typeof error === 'object' &&
          error !== null &&
          'response' in error &&
          (error as { response?: { status?: number } }).response?.status === 404
        ) {
          return true;
        }
        return false;
      } finally {
        setIsValidating(false);
      }
    },
    [apiService, resourceName, fieldName, initialValue, isEditContext],
  );

  const validator = useCallback(
    (value: string) => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }

      return new Promise<boolean>((resolve) => {
        debounceTimer.current = setTimeout(async () => {
          const result = await performValidation(value);
          resolve(result);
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
