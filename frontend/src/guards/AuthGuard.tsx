import React from 'react';
import { Outlet } from 'react-router-dom';
import useAuth from '../hooks/useAuth';

const AuthGuard: React.FC = function AuthGuard() {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  return <Outlet />;
};

export default AuthGuard;
