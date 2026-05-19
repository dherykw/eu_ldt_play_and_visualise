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

      try {
        const loggedUser = await fetchUser(apiService);
        setUser(loggedUser);
        sessionStorage.removeItem('auth_callback');

        // User authenticated via cookie, set up token refresh
        try {
          const refreshResponse = await refreshTokens(apiService);
          let refreshInterval = 1000 * 60 * 5; // Default to 5 minutes
          if (refreshResponse?.message) {
            refreshInterval = Number.parseInt(refreshResponse.message, 10);
          }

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
          if (sessionStorage.getItem('token') === null) {
            redirectToLogin(config.apiBaseUrl);
            return;
          }
        }
      } catch {
        // Silent fail - continue as anonymous user
        sessionStorage.removeItem('auth_callback');
        sessionStorage.removeItem('token');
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
