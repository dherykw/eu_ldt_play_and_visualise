// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Javier Serra Campos
 */

import { useState, useCallback } from 'react';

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
