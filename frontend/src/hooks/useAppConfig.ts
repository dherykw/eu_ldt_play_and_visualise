// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { useEffect, useCallback, useReducer } from 'react';
import { CustomError } from '../services/api';

export const CFG_PATH = '/setup.json';
const LOCAL_CFG_PATH = '/setup.local.json';
const DEFAULT_API_BASE_URL = 'http://localhost:3000/api';

export interface AppConfig {
  apiBaseUrl: string;
  helperUrl?: string;
  supportUrl?: string;
}

interface State {
  config: AppConfig | null;
  loading: boolean;
  error: Error | null;
}

export type Action =
  | { type: 'FETCH_START' }
  | { type: 'FETCH_SUCCESS'; payload: AppConfig }
  | { type: 'FETCH_FALLBACK' }
  | { type: 'FETCH_ERROR'; payload: Error };

export const initialState: State = {
  config: null,
  loading: true,
  error: null,
};

export function configReducer(state: State, action: Action): State {
  switch (action.type) {
    case 'FETCH_START':
      return {
        ...initialState,
        loading: true,
      };
    case 'FETCH_SUCCESS':
      return {
        loading: false,
        config: action.payload,
        error: null,
      };
    case 'FETCH_FALLBACK':
      return {
        loading: false,
        config: { apiBaseUrl: DEFAULT_API_BASE_URL },
        error: null,
      };
    case 'FETCH_ERROR':
      return {
        loading: false,
        config: null,
        error: action.payload,
      };
    default:
      return state;
  }
}

export function useAppConfig() {
  const [state, dispatch] = useReducer(configReducer, initialState);

  const loadCfg = useCallback(async () => {
    dispatch({ type: 'FETCH_START' });

    try {
      let response;
      if (process.env.NODE_ENV === 'development') {
        const localResponse = await fetch(LOCAL_CFG_PATH);
        if (localResponse.ok) {
          response = localResponse;
        }
      }

      response ??= await fetch(CFG_PATH);

      if (!response.ok) {
        throw new CustomError(
          `${response.status} ${response.statusText}`,
          response.status.toString(),
        );
      }

      const data: AppConfig = await response.json();
      dispatch({ type: 'FETCH_SUCCESS', payload: data });
    } catch (caughtError) {
      const tError = caughtError instanceof Error ? caughtError : new Error(String(caughtError));
      if (tError instanceof TypeError || tError instanceof CustomError) {
        dispatch({ type: 'FETCH_FALLBACK' });
      } else {
        dispatch({ type: 'FETCH_ERROR', payload: tError });
      }
    }
  }, []);

  useEffect(() => {
    loadCfg();
  }, [loadCfg]);

  return {
    ...state,
    retry: loadCfg,
  };
}
