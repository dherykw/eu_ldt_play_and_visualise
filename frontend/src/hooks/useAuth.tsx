import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useActiveSession } from '../context/ActiveSessionContext';
import UnauthorizedError from '../exceptions/UnauthorizedException';
import { User } from '../models/user.model';
import { getLoginUrl, isAuthenticated, refreshTokens } from '../services/auth.service';

const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { setExpiredActiveSession } = useActiveSession();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        setUser(await isAuthenticated());

        const intervalId = setInterval(
          async () => {
            try {
              await refreshTokens();
            } catch (e) {
              setExpiredActiveSession(true);
              clearInterval(intervalId);
            }
          },
          100 * 60 * 1,
        ); // Refresh tokens every 5 minutes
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
  }, []);

  return { user, loading };
};

export default useAuth;
