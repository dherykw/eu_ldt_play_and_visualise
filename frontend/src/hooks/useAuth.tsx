import { useEffect, useMemo, useState } from 'react';
import { useActiveSession } from '../context/ActiveSessionContext';
import { useAppConfigContext } from '../context/AppConfigContext';
import { User } from '../models/user.model';
import FetchApiService from '../services/api/FetchApiService';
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
        // If config or apiService is not loaded yet, do nothing or handle appropriately
        setLoading(false);
        return;
      }

      try {
        await refreshTokens(apiService);
        const loggedUser = await isAuthenticated(apiService);
        setUser(loggedUser);
        setCurrentUser(loggedUser);

        intervalId = setInterval(
          async () => {
            try {
              await refreshTokens(apiService);
            } catch {
              setExpiredActiveSession(true);
              if (intervalId) {
                clearInterval(intervalId);
              }
            }
          },
          1000 * 60 * 5, // Refresh tokens every 5 minutes
        );
      } catch {
        try {
          await refreshTokens(apiService);
          setUser(await isAuthenticated(apiService));
        } catch {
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
