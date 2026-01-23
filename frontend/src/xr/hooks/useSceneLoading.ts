import { useState, useCallback } from 'react';

/**
 * Hook para controlar el estado de carga de la escena XR
 * Usado en componentes que llaman a loadGeoJSON()
 */
export const useSceneLoading = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Cargando escena...');

  const startLoading = useCallback((message?: string) => {
    setIsLoading(true);
    if (message) setLoadingMessage(message);
  }, []);

  const stopLoading = useCallback(() => {
    setIsLoading(false);
  }, []);

  const updateMessage = useCallback((message: string) => {
    setLoadingMessage(message);
  }, []);

  return {
    isLoading,
    loadingMessage,
    startLoading,
    stopLoading,
    updateMessage,
  };
};

export default useSceneLoading;
