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
import { User } from '../models/user.model';
import FetchApiService from '../services/api/FetchApiService';
import { CustomError } from '../services/api/IApiService';
import {
  hasSessionEvidence,
  isAuthenticated,
  redirectToLogin,
  refreshTokens,
} from '../services/auth.service';

interface UseAuthOptions {
  required?: boolean;
}

let refreshIntervalId: NodeJS.Timeout | undefined;

function clearRefreshInterval() {
  if (refreshIntervalId) {
    clearInterval(refreshIntervalId);
    refreshIntervalId = undefined;
  }
}

const useAuth = ({ required = true }: UseAuthOptions = {}) => {
  const { user, setUser, setExpiredActiveSession } = useActiveSession();
  const [currentUser, setCurrentUser] = useState<User | null>(user);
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
    setCurrentUser(user);
  }, [user]);

  useEffect(() => {
    if (userRef.current) {
      setCurrentUser(userRef.current);
      setLoading(false);
      return;
    }

    const fetchUser = async () => {
      if (!config || !apiService) {
        setLoading(false);
        return;
      }

      if (!required && !hasSessionEvidence()) {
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
        sessionStorage.removeItem('auth_callback');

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
      } catch (error) {
        sessionStorage.removeItem('auth_callback');
        sessionStorage.removeItem('token');
        if (required && !(error instanceof CustomError && error.category === 'network')) {
          redirectToLogin(config.apiBaseUrl);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchUser();

    return () => {
      clearRefreshInterval();
    };
  }, [setUser, setExpiredActiveSession, config, apiService, required]);

  return { loading, user: currentUser };
};

export default useAuth;
