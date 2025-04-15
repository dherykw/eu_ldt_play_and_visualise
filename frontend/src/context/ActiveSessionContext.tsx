import React, { createContext, useContext, useState } from "react";

interface ActiveSessionContextType {
    expiredActiveSession: boolean;
    setExpiredActiveSession: (value: boolean) => void;
}

const ActiveSessionContext = createContext<ActiveSessionContextType>({
    expiredActiveSession: false,
    setExpiredActiveSession: () => {},
})

export const ActiveSessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [expiredActiveSession, setExpiredActiveSession] = useState(false);

    return (
        <ActiveSessionContext.Provider value={{ expiredActiveSession, setExpiredActiveSession }}>
            {children}
        </ActiveSessionContext.Provider>
    );
}

export const useActiveSession = () => {
    return useContext(ActiveSessionContext);
};