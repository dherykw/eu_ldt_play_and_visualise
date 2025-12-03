// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { useState, useRef } from 'react';
import { IFilter } from '../config/interfaces';
import type { PVSnackbarProps } from '../components/PVSnackbar/PVSnackbar';

type SuccessNotification = {
  message: string;
  severity: 'success';
} | null;

export interface UseCrudStateReturn {
  currentFilters: IFilter[];
  setCurrentFilters: React.Dispatch<React.SetStateAction<IFilter[]>>;
  showFilters: boolean;
  setShowFilters: React.Dispatch<React.SetStateAction<boolean>>;
  successNotification: SuccessNotification;
  setSuccessNotification: React.Dispatch<React.SetStateAction<SuccessNotification>>;
  operationError: unknown;
  setOperationError: React.Dispatch<React.SetStateAction<unknown>>;
  listFetchError: unknown;
  setListFetchError: React.Dispatch<React.SetStateAction<unknown>>;
  activeSnackbars: (PVSnackbarProps & { id: string })[];
  setActiveSnackbars: React.Dispatch<React.SetStateAction<(PVSnackbarProps & { id: string })[]>>;
  prevMutateHookLoading: ReturnType<typeof useRef<boolean | undefined>>;
  mutationTriggeredRef: ReturnType<typeof useRef<boolean>>;
}

export const useCrudState = (): UseCrudStateReturn => {
  const [currentFilters, setCurrentFilters] = useState<IFilter[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [successNotification, setSuccessNotification] = useState<SuccessNotification>(null);
  const [operationError, setOperationError] = useState<unknown>(null);
  const [listFetchError, setListFetchError] = useState<unknown>(null);
  const [activeSnackbars, setActiveSnackbars] = useState<(PVSnackbarProps & { id: string })[]>([]);

  const prevMutateHookLoading = useRef<boolean | undefined>(undefined);
  const mutationTriggeredRef = useRef(false);

  return {
    currentFilters,
    setCurrentFilters,
    showFilters,
    setShowFilters,
    successNotification,
    setSuccessNotification,
    operationError,
    setOperationError,
    listFetchError,
    setListFetchError,
    activeSnackbars,
    setActiveSnackbars,
    prevMutateHookLoading,
    mutationTriggeredRef,
  };
};
