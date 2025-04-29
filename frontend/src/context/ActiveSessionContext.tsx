import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

interface ActiveSessionContextType {
  expiredActiveSession: boolean;
  setExpiredActiveSession: (value: boolean) => void;
}

const ActiveSessionContext = createContext<ActiveSessionContextType>({
  expiredActiveSession: false,
  setExpiredActiveSession: () => {},
});

interface ActiveSessionProviderProps {
  children: ReactNode;
}

function ActiveSessionProvider({ children }: ActiveSessionProviderProps) {
  const [expiredActiveSession, setExpiredActiveSession] = useState(false);

  const value = useMemo(
    () => ({ expiredActiveSession, setExpiredActiveSession }),
    [expiredActiveSession],
  );

  return <ActiveSessionContext.Provider value={value}>{children}</ActiveSessionContext.Provider>;
}

function useActiveSession() {
  return useContext(ActiveSessionContext);
}

export { ActiveSessionProvider, useActiveSession };

