import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import UnauthorizedError from '../exceptions/UnauthorizedException';
import { getLoginUrl, isAuthenticated } from '../services/auth.service';

const useAuth = () => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  // const { setExpiredActiveSession } = useActiveSession();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        setUser(await isAuthenticated());

        console.log('User:', user);

        navigate('/', { replace: true });

        // const intervalId = setInterval(
        //   async () => {
        //     try {
        //       await refreshTokens();
        //     } catch (e) {
        //       setExpiredActiveSession(true);
        //       clearInterval(intervalId);
        //     }
        //   },
        //   1000 * 60 * 10,
        // );
      } catch (e) {
        if (!(e instanceof UnauthorizedError)) {
          navigate('/500', { replace: true });
          return;
        }
        

        const loginUrl = await getLoginUrl();
            console.log('Redirecting to login URL:', loginUrl);
            window.location.href = loginUrl;
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, []);

  return { user, loading };
};

export default useAuth;
