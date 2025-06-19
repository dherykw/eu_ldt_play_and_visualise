import { createContext, useContext } from 'react';
import { IApiService } from '../services/api/IApiService';

export const ApiServiceContext = createContext<IApiService | null>(null);

export const useApiService = (): IApiService => {
  const context = useContext(ApiServiceContext);
  if (context === null) {
    throw new Error('useApiService must be used within an ApiServiceProvider');
  }
  return context;
};
