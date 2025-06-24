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

      const response = await apiService.request<DataSourceModel[]>(
        `${resourceName}/${fieldName}/${value}`,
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
          } catch (error) {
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
