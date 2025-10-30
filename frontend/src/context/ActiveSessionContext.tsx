// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import { User } from '../models/user.model';

interface ActiveSessionContextType {
  expiredActiveSession: boolean;
  setExpiredActiveSession: (value: boolean) => void;
  user: User | null;
  setUser: (user: User | null) => void;
}

const ActiveSessionContext = createContext<ActiveSessionContextType>({
  expiredActiveSession: false,
  setExpiredActiveSession: () => {},
  user: null,
  setUser: () => {},
});

interface ActiveSessionProviderProps {
  readonly children: ReactNode;
}

function ActiveSessionProvider({ children }: ActiveSessionProviderProps) {
  const [expiredActiveSession, setExpiredActiveSession] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const value = useMemo(
    () => ({ expiredActiveSession, setExpiredActiveSession, user, setUser }),
    [expiredActiveSession, user],
  );

  return <ActiveSessionContext.Provider value={value}>{children}</ActiveSessionContext.Provider>;
}

function useActiveSession() {
  const context = useContext(ActiveSessionContext);
  if (!context) {
    throw new Error('useActiveSession must be used within an ActiveSessionProvider');
  }
  return context;
}

export { ActiveSessionProvider, useActiveSession, ActiveSessionContext };
