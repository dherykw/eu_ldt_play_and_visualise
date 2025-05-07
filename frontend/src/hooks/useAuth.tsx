import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useActiveSession } from '../context/ActiveSessionContext';
import UnauthorizedError from '../exceptions/UnauthorizedException';
import { getLoginUrl, isAuthenticated, refreshTokens } from '../services/auth.service';

const useAuth = () => {
  // const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { setUser, setExpiredActiveSession } = useActiveSession();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const user = await isAuthenticated();
        setUser(user);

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
          500 * 60 * 1,
        );
      } catch (e) {
        if (!(e instanceof UnauthorizedError)) {
          navigate('/500', { replace: true });
          return;
        }

        window.location.href = await getLoginUrl();
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [navigate, setUser, setExpiredActiveSession]);

  return { loading };
};

export default useAuth;
