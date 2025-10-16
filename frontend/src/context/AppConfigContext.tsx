import React, { createContext, useContext, ReactNode } from 'react';
import { useAppConfig, AppConfig as IAppConfig } from '../hooks/useAppConfig';

interface AppConfigContextType {
  config: IAppConfig | null;
  loading: boolean;
  error: Error | null;
  retry: () => void;
}

const AppConfigContext = createContext<AppConfigContextType | undefined>(undefined);

interface AppConfigProviderProps {
  readonly children: ReactNode;
}

export function AppConfigProvider({ children }: AppConfigProviderProps) {
  const { config, loading, error, retry } = useAppConfig();

  const contextValue = React.useMemo(
    () => ({ config, loading, error, retry }),
    [config, loading, error, retry],
  );

  return <AppConfigContext.Provider value={contextValue}>{children}</AppConfigContext.Provider>;
}

export const useAppConfigContext = () => {
  const context = useContext(AppConfigContext);
  if (context === undefined) {
    throw new Error('useAppConfigContext must be used within an AppConfigProvider');
  }
  return context;
};
