// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useCallback, useEffect, useState } from 'react';
import { buildErrorMessage, getErrSnack, getNotifications } from '../../crud/crud.utils';
import type {
  ActiveSnackbar,
  NotificationState,
  UseCrudNotificationsParams,
  UseCrudNotificationsResult,
} from './types';

export function useCrudNotifications(
  params: UseCrudNotificationsParams,
): UseCrudNotificationsResult {
  const { status, domainKey, t } = params;

  const [notifications, setNotifications] = useState<NotificationState>({
    success: null,
    operationError: null,
    listFetchError: null,
    formattedLoadError: '',
  });

  const [activeSnackbars, setActiveSnackbars] = useState<ActiveSnackbar[]>([]);

  const setSuccessNotification = useCallback(
    (notification: { message: string; severity: 'success' } | null) => {
      setNotifications((prev) => ({ ...prev, success: notification }));
    },
    [],
  );

  const setOperationError = useCallback((error: unknown) => {
    setNotifications((prev) => ({ ...prev, operationError: error }));
  }, []);

  const setListFetchError = useCallback((error: unknown) => {
    setNotifications((prev) => ({ ...prev, listFetchError: error }));
  }, []);

  useEffect(() => {
    const loadErrorMsg = buildErrorMessage(
      notifications.listFetchError,
      t(`${domainKey}.load_error`),
      t,
    );
    const mutateErrorMsg = buildErrorMessage(
      notifications.operationError,
      t(`${domainKey}.mutate_error`),
      t,
    );
    const deleteErrorMsg = buildErrorMessage(
      notifications.operationError,
      t(`${domainKey}.delete_error`),
      t,
    );

    const newNotif = getNotifications({
      status,
      successInfo: notifications.success,
      operationError: notifications.operationError,
      listFetchError: notifications.listFetchError,
      errorMessages: {
        mutateErrorMsg,
        deleteErrorMsg,
        loadErrorMsg,
      },
      getErrSnackFunc: getErrSnack,
    });

    if (newNotif.length > 0) {
      setActiveSnackbars((prevSnackbars) => [...prevSnackbars, ...newNotif]);
    }

    const hasAnyNotification =
      notifications.success ?? notifications.operationError ?? notifications.listFetchError;

    if (hasAnyNotification) {
      setNotifications({
        success: null,
        operationError: null,
        listFetchError: null,
        formattedLoadError: notifications.listFetchError
          ? loadErrorMsg
          : notifications.formattedLoadError,
      });
    }
  }, [
    status,
    t,
    domainKey,
    notifications.success,
    notifications.operationError,
    notifications.listFetchError,
    notifications.formattedLoadError,
  ]);

  return {
    activeSnackbars,
    formattedLoadError: notifications.formattedLoadError,
    setSuccessNotification,
    setOperationError,
    setListFetchError,
  };
}
