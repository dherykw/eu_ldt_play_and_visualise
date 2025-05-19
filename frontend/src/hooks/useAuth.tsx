import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useActiveSession } from '../context/ActiveSessionContext';
import UnauthorizedError from '../exceptions/UnauthorizedException';
import { User } from '../models/user.model';
import { getLoginUrl, isAuthenticated, refreshTokens } from '../services/auth.service';

const useAuth = () => {
  const [user, setUserGuard] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { setUser, setExpiredActiveSession } = useActiveSession();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const loggedUser = await isAuthenticated();
        setUser(loggedUser);
        setUserGuard(loggedUser);

        navigate('/', { replace: true });

        const intervalId = setInterval(
          async () => {
            try {
              await refreshTokens();
            } catch (e) {
              setExpiredActiveSession(true);
              clearInterval(intervalId);
            }
          },
          1000 * 60 * 10,
        );
      } catch (e) {
        if (!(e instanceof UnauthorizedError)) {
          try {
            await refreshTokens();
            setUser(await isAuthenticated());
            navigate('/', { replace: true });
          } catch {
            const loginUrl = await getLoginUrl();
            window.location.href = loginUrl;
          }
        }
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [setUser, setExpiredActiveSession]);

  return { loading, user };
};

export default useAuth;
