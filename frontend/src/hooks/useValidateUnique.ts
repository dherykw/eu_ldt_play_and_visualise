// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import PVSnackbar from '../components/PVSnackbar/PVSnackbar';
import { IApiService } from '../services/api';

interface UseValidateUniqueProps {
  apiService: IApiService;
  resourceName: string;
  fieldName: string;
  initialValue?: string;
  isEditContext: boolean;
  serverErrorMessage: string;
  connectionErrorMessage: string;
}

export const useValidateUnique = <T extends { id: string | number }>({
  apiService,
  resourceName,
  fieldName,
  initialValue,
  isEditContext,
  serverErrorMessage,
  connectionErrorMessage,
}: UseValidateUniqueProps) => {
  const [isValidating, setIsValidating] = useState(false);
  const [lastError, setLastError] = useState<unknown>(null);
  const [showErrorSnackbar, setShowErrorSnackbar] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);
  const lastValidatedValue = useRef<string | null>(null);
  const lastValidatedResult = useRef<boolean | null>(null);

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
      if (lastValidatedValue.current === value && lastValidatedResult.current !== null) {
        return Promise.resolve(lastValidatedResult.current);
      }

      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }

      return new Promise<boolean>((resolve, reject) => {
        debounceTimer.current = setTimeout(async () => {
          setIsValidating(true);
          setLastError(null);
          try {
            const result = await performValidation(value);
            lastValidatedValue.current = value;
            lastValidatedResult.current = result;
            resolve(result);
          } catch (error) {
            const isServerError =
              error && typeof error === 'object' && 'code' in error && error.code === '500';
            const errorMsg = isServerError ? serverErrorMessage : connectionErrorMessage;
            setErrorMessage(errorMsg);
            setLastError(error);
            const apiError = new Error(errorMsg);
            (apiError as Error & { originalError: unknown }).originalError = error;
            reject(apiError);
          } finally {
            setIsValidating(false);
          }
        }, 500);
      });
    },
    [performValidation, serverErrorMessage, connectionErrorMessage],
  );

  useEffect(() => {
    lastValidatedValue.current = null;
    lastValidatedResult.current = null;
  }, [initialValue]);

  useEffect(
    () => () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (lastError) {
      setShowErrorSnackbar(true);
      const timer = setTimeout(() => setShowErrorSnackbar(false), 6000);
      return () => clearTimeout(timer);
    }
  }, [lastError]);

  const ErrorUniqueSnackbar = useCallback(
    () =>
      showErrorSnackbar
        ? React.createElement(PVSnackbar, { severity: 'error', message: errorMessage })
        : null,
    [showErrorSnackbar, errorMessage],
  );

  return {
    validator,
    isValidating,
    ErrorUniqueSnackbar,
    currentErrorMessage: errorMessage,
  };
};

export default useValidateUnique;
