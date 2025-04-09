import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getLoginUrl, isAuthenticated } from '../services/auth.service';
import UnauthorizedError from '../exceptions/UnauthorizedException';
import { User } from '../models/user.model';

const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        setUser(await isAuthenticated());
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
