// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Anthony Leon
 */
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
