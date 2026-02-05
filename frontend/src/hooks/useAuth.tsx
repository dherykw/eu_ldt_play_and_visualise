// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Anthony Leon
 */
import { useEffect, useMemo, useState } from 'react';
import { useActiveSession } from '../context/ActiveSessionContext';
import { useAppConfigContext } from '../context/AppConfigContext';
import { User } from '../models/user.model';
import FetchApiService from '../services/api/FetchApiService';
import { CustomError } from '../services/api/IApiService';
import { isAuthenticated, redirectToLogin, refreshTokens } from '../services/auth.service';

const useAuth = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { setUser, setExpiredActiveSession } = useActiveSession();
  const { config } = useAppConfigContext();

  const apiService = useMemo(() => {
    if (config) {
      return new FetchApiService(config.apiBaseUrl);
    }
    return null;
  }, [config]);

  useEffect(() => {
    let intervalId: NodeJS.Timeout | undefined;

    const fetchUser = async () => {
      if (!config || !apiService) {
        setLoading(false);
        return;
      }

      try {
        const refreshResponse = await refreshTokens(apiService);
        let refreshInterval = 1000 * 60 * 5; // Default to 5 minutes
        if (refreshResponse?.message) {
          refreshInterval = Number.parseInt(refreshResponse.message, 10);
        }

        const loggedUser = await isAuthenticated(apiService);
        setUser(loggedUser);
        setCurrentUser(loggedUser);

        intervalId = setInterval(async () => {
          try {
            await refreshTokens(apiService);
          } catch (error) {
            if (!(error instanceof CustomError && error.category === 'network')) {
              setExpiredActiveSession(true);
            }
            if (intervalId) {
              clearInterval(intervalId);
            }
          }
        }, refreshInterval);
      } catch (error) {
        if (!(error instanceof CustomError && error.category === 'network')) {
          redirectToLogin(config.apiBaseUrl);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchUser();

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [setUser, setExpiredActiveSession, config, apiService]);

  return { loading, user: currentUser };
};

export default useAuth;
