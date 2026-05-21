// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Anthony Leon
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useActiveSession } from '../context/ActiveSessionContext';
import { useAppConfigContext } from '../context/AppConfigContext';
import FetchApiService from '../services/api/FetchApiService';
import { CustomError } from '../services/api/IApiService';
import { fetchUser, redirectToLogin, refreshTokens } from '../services/auth.service';

let refreshIntervalId: NodeJS.Timeout | undefined;

const FORBIDDEN_STATUS_CODE = 403;

function clearRefreshInterval() {
  if (refreshIntervalId) {
    clearInterval(refreshIntervalId);
    refreshIntervalId = undefined;
  }
}

const useAuth = () => {
  const { user, setUser, setExpiredActiveSession } = useActiveSession();
  const [loading, setLoading] = useState(!user);
  const { config } = useAppConfigContext();
  const userRef = useRef(user);
  userRef.current = user;

  const apiService = useMemo(() => {
    if (config) {
      return new FetchApiService(config.apiBaseUrl);
    }
    return null;
  }, [config]);

  useEffect(() => {
    if (!user) {
      clearRefreshInterval();
    }
  }, [user]);

  useEffect(() => {
    if (userRef.current) {
      setLoading(false);
      return;
    }

    const authenticateUser = async () => {
      if (!config || !apiService) {
        setLoading(false);
        return;
      }

      let refreshInterval = 1000 * 60 * 5; // Default to 5 minutes
      let refreshSucceeded = false;

      try {
        const refreshResponse = await refreshTokens(apiService);
        if (refreshResponse?.message) {
          refreshInterval = Number.parseInt(refreshResponse.message, 10);
        }
        refreshSucceeded = true;
      } catch (error) {
        console.log('Token refresh failed:', error);
        console.log('Code:', error instanceof CustomError ? error.code : 'N/A');
        if (error instanceof CustomError && error.code === FORBIDDEN_STATUS_CODE.toString()) {
          redirectToLogin(config.apiBaseUrl);
        }
      }

      if (!refreshSucceeded) return;

      try {
        const loggedUser = await fetchUser(apiService);
        setUser(loggedUser);

        clearRefreshInterval();
        refreshIntervalId = setInterval(async () => {
          try {
            await refreshTokens(apiService);
          } catch (error) {
            if (!(error instanceof CustomError && error.category === 'network')) {
              setExpiredActiveSession(true);
            }
            clearRefreshInterval();
          }
        }, refreshInterval);
      } catch {
        // Silent fail - continue as anonymous user
      } finally {
        setLoading(false);
      }
    };
    authenticateUser();

    return () => {
      clearRefreshInterval();
    };
  }, [setUser, setExpiredActiveSession, config, apiService]);

  return { loading, user };
};

export default useAuth;
