import { useEffect, useState, useMemo } from 'react';
import { useActiveSession } from '../context/ActiveSessionContext';
import { useAppConfigContext } from '../context/AppConfigContext';
import FetchApiService from '../services/api/FetchApiService';
import { User } from '../models/user.model';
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
        const loggedUser = await isAuthenticated(apiService);
        setUser(loggedUser);
        setCurrentUser(loggedUser);

        intervalId = setInterval(
          async () => {
            try {
              await refreshTokens(apiService);
            } catch (e) {
              setExpiredActiveSession(true);
              if (intervalId) {
                clearInterval(intervalId);
              }
            }
          },
          1000 * 60 * 5, // Refresh tokens every 5 minutes
        );
      } catch (e) {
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
