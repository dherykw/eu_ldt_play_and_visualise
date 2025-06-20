import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useActiveSession } from '../context/ActiveSessionContext';
import { useAppConfigContext } from '../context/AppConfigContext';
import FetchApiService from '../services/api/FetchApiService';
import { User } from '../models/user.model';
import { isAuthenticated, redirectToLogin, refreshTokens } from '../services/auth.service';

const useAuth = () => {
  const [user, setUserGuard] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { setUser, setExpiredActiveSession } = useActiveSession();
  const { config } = useAppConfigContext();

  const apiService = useMemo(() => {
    if (config) {
      return new FetchApiService(config.apiBaseUrl);
    }
    return null;
  }, [config]);

  useEffect(() => {
    let intervalId: NodeJS.Timeout | undefined; // Declare intervalId here, initialized to undefined

    const fetchUser = async () => {
      if (!config || !apiService) {
        // If config or apiService is not loaded yet, do nothing or handle appropriately
        setLoading(false);
        return;
      }

      try {
        const loggedUser = await isAuthenticated(apiService);
        setUser(loggedUser);
        setUserGuard(loggedUser);

        navigate('/', { replace: true });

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
          1000 * 60 * 2,
        );
      } catch (e) {
        try {
          await refreshTokens(apiService);
          setUser(await isAuthenticated(apiService));
          navigate('/', { replace: true });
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

  return { loading, user };
};

export default useAuth;
