// import React, { createContext, useContext, useState } from 'react';

// interface ActiveSessionContextType {
//   expiredActiveSession: boolean;
//   setExpiredActiveSession: (value: boolean) => void;
// }

// const ActiveSessionContext = createContext<ActiveSessionContextType>({
//   expiredActiveSession: false,
//   setExpiredActiveSession: () => {},
// });

// export const ActiveSessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
//   const [expiredActiveSession, setExpiredActiveSession] = useState(false);

//   return (
//     <ActiveSessionContext.Provider value={{ expiredActiveSession, setExpiredActiveSession }}>
//       {children}
//     </ActiveSessionContext.Provider>
//   );
// };

// export const useActiveSession = () => useContext(ActiveSessionContext);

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
