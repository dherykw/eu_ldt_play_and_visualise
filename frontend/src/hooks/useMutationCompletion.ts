// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useEffect } from 'react';
import { CrudAction, CrudStateType, Identifiable } from '../crud/crudReducer';
import { getMutOut } from '../crud/crud.utils';

export interface UseMutationCompletionParams<TModel, TFormData> {
  isMutating: boolean;
  status: CrudStateType;
  mutateLoading: boolean;
  mutateError: unknown;
  dispatch: React.Dispatch<CrudAction<TModel, TFormData>>;
  setSuccessNotification: (notification: { message: string; severity: 'success' } | null) => void;
  setOperationError: (error: unknown) => void;
  prevLoadingRef: React.MutableRefObject<boolean | undefined>;
  mutationTriggeredRef: React.MutableRefObject<boolean>;
  lastProcessedErrorRef: React.MutableRefObject<unknown>;
  successMessages: {
    create: string;
    edit: string;
    delete: string;
  };
}

export function useMutationCompletion<TModel extends Identifiable, TFormData>(
  params: UseMutationCompletionParams<TModel, TFormData>,
): void {
  const {
    isMutating,
    status,
    mutateLoading,
    mutateError,
    dispatch,
    setSuccessNotification,
    setOperationError,
    prevLoadingRef,
    mutationTriggeredRef,
    lastProcessedErrorRef,
    successMessages,
  } = params;

  useEffect(() => {
    const loadingFinished = !mutateLoading && prevLoadingRef.current === true;
    const hasError = isMutating && mutateError && !mutateLoading;
    const isNewError = mutateError && mutateError !== lastProcessedErrorRef.current;

    const shouldProcess = isMutating && (loadingFinished || (hasError && isNewError));

    if (!shouldProcess) {
      prevLoadingRef.current = mutateLoading;
      return;
    }

    const out = getMutOut<TModel, TFormData>(
      status,
      mutateLoading,
      mutateError,
      successMessages.create,
      successMessages.edit,
      successMessages.delete,
    );

    if (!out) {
      mutationTriggeredRef.current = false;
      prevLoadingRef.current = mutateLoading;
      return;
    }

    if (out.dispatchAct) {
      dispatch(out.dispatchAct);
    }
    if (out.snack) {
      setSuccessNotification(out.snack);
    }
    if (out.error) {
      setOperationError(out.error);
      lastProcessedErrorRef.current = mutateError;
    }

    mutationTriggeredRef.current = false;
    prevLoadingRef.current = mutateLoading;
  }, [
    isMutating,
    status,
    mutateLoading,
    mutateError,
    dispatch,
    setSuccessNotification,
    setOperationError,
    prevLoadingRef,
    mutationTriggeredRef,
    lastProcessedErrorRef,
    successMessages.create,
    successMessages.edit,
    successMessages.delete,
  ]);
}
