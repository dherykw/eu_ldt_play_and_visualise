// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { CRUD_STATE as CS, CrudStateType, CrudAction, Identifiable } from './crudReducer';
import type { ActionButtonProps } from '../components/Pages/PageHeader';
import { CustomError, ErrorCategory } from '../services/api/IApiService';
import type { TFunction } from 'i18next';

const ERROR_PREFIXES: Record<ErrorCategory, string> = {
  network: 'common.fetchError',
  client: 'common.requestError',
  server: 'common.serverError',
  other: '',
};

export function buildErrorMessage(error: unknown, baseMessage: string, t: TFunction): string {
  if (!(error instanceof CustomError) || !error.category || error.category === 'other') {
    return baseMessage;
  }

  const prefixKey = ERROR_PREFIXES[error.category];
  return prefixKey ? `${t(prefixKey)}. ${baseMessage}` : baseMessage;
}

export function needsReload(status: CrudStateType): boolean {
  return status === CS.DEL_ERROR;
}

export function canLoad(status: CrudStateType, isLoadingList: boolean): boolean {
  return status === CS.LOADING && isLoadingList;
}

export function getCrumbCfg(
  status: CrudStateType,
  base: { label: string; path: string },
  createLabel: string,
  editLabel: string,
  overrideCrumb?: string,
): Array<{ label: string; path?: string }> {
  const crumbs: Array<{ label: string; path?: string }> = [base];

  if (overrideCrumb) {
    crumbs.push({ label: overrideCrumb, path: base.path });
  } else if (status === CS.FORM_NEW) {
    crumbs.push({ label: createLabel, path: base.path });
  } else if (status === CS.FORM_EDIT) {
    crumbs.push({ label: editLabel, path: base.path });
  }

  return crumbs;
}

export function getListAct<TModel extends Identifiable, TFormData>(
  loading: boolean,
  error: unknown,
  data: TModel[] | null,
  status: CrudStateType,
): { dispatchAct: CrudAction<TModel, TFormData>; error?: unknown } | null {
  if (error) {
    return { dispatchAct: { type: 'LOAD_ERR' }, error };
  }
  if (!loading && !error) {
    const isListView = status === CS.LIST_VIEW;
    const isEmptyView = status === CS.EMPTY_VIEW;
    const isLoadError = status === CS.LOAD_ERROR;
    const isIdle = status === CS.IDLE;
    const isLoading = status === CS.LOADING;
    const shouldProcessLoadOk = isLoading || isListView || isEmptyView || isLoadError || isIdle;
    if (shouldProcessLoadOk) {
      return { dispatchAct: { type: 'LOAD_OK', payload: data ?? [] } };
    }
  }
  return null;
}

export function getErrSnack(
  status: CrudStateType,
  opError: unknown,
  listError: unknown,
  mutateErrorMessage: string,
  deleteErrorMessage: string,
  loadErrorMessage: string,
): { message: string; severity: 'error' } | null {
  const hasOpError = opError;
  const isDelError = status === CS.DEL_ERROR || (status === CS.CONFIRM_DEL && hasOpError);

  if (hasOpError) {
    let message = mutateErrorMessage;
    if (isDelError) {
      message = deleteErrorMessage;
    }
    return { message, severity: 'error' };
  }
  if (listError && status === CS.LOAD_ERROR) {
    return {
      message: loadErrorMessage,
      severity: 'error',
    };
  }
  return null;
}

type MutCmdType = 'create' | 'edit' | 'delete';
type MutCmdArgs<TFormData> = [TFormData] | [string, TFormData] | [string];
type MutCmdReturn<TFormData> = {
  type: MutCmdType;
  args: MutCmdArgs<TFormData>;
  opKey: 'create' | 'edit' | 'delete';
} | null;

export function getMutCmd<TModel extends Identifiable, TFormData>(
  status: CrudStateType,
  form?: TFormData,
  current?: TModel,
  targetId?: string | number,
): MutCmdReturn<TFormData> {
  if (status === CS.SAVING_NEW && form) {
    return { type: 'create', args: [form], opKey: 'create' };
  }
  if (status === CS.SAVING_EDIT && form && current) {
    return { type: 'edit', args: [String(current.id), form], opKey: 'edit' };
  }
  if (status === CS.DELETING && targetId) {
    return { type: 'delete', args: [String(targetId)], opKey: 'delete' };
  }
  return null;
}

type MutOutSnack = { message: string; severity: 'success' };

export function getMutOut<TModel extends Identifiable, TFormData>(
  status: CrudStateType,
  mutLoading: boolean,
  mutError: unknown,
  createSuccessMessage: string,
  editSuccessMessage: string,
  deleteSuccessMessage: string,
): { dispatchAct?: CrudAction<TModel, TFormData>; snack?: MutOutSnack; error?: unknown } | null {
  if (mutLoading) {
    return null;
  }

  let crudOp: 'create' | 'edit' | 'delete' | undefined;
  if (status === CS.SAVING_NEW || status === CS.NEW_ERROR) crudOp = 'create';
  else if (status === CS.SAVING_EDIT || status === CS.EDIT_ERROR) crudOp = 'edit';
  else if (status === CS.DELETING || status === CS.DEL_ERROR) crudOp = 'delete';

  if (crudOp && mutError) {
    const errorToReturn = mutError;
    return {
      dispatchAct: { type: 'OP_ERROR', operation: crudOp },
      error: errorToReturn,
    };
  }
  if (!crudOp && mutError) {
    return null;
  }

  if (crudOp && (status === CS.SAVING_NEW || status === CS.SAVING_EDIT || status === CS.DELETING)) {
    let successMessage = '';
    if (crudOp === 'create') successMessage = createSuccessMessage;
    else if (crudOp === 'edit') successMessage = editSuccessMessage;
    else if (crudOp === 'delete') successMessage = deleteSuccessMessage;
    return {
      dispatchAct: { type: 'OP_SUCCESS', operation: crudOp },
      snack: { message: successMessage, severity: 'success' },
    };
  }

  return null;
}
export function shouldReload(status: CrudStateType): boolean {
  // Returns true if a reload should proceed, false if it should be deferred (e.g., for errors).
  if (status === CS.DEL_ERROR) {
    return true; // Reload immediately on deletion error.
  }
  const errorStates = [CS.NEW_ERROR, CS.EDIT_ERROR, CS.LOAD_ERROR] as readonly CrudStateType[];
  const isError = errorStates.includes(status);
  if (isError) {
    return false; // Don't reload immediately on other errors, allow message to show.
  }
  // For other statuses, this function doesn't currently trigger a reload.
  // Other reloads are typically handled by reducer state transitions (e.g., OP_SUCCESS -> LOADING).
  return false;
}

export interface Notification {
  id: string;
  message: string;
  severity: 'success' | 'error' | 'warning' | 'info';
}

export type GetErrSnackFn = (
  status: CrudStateType,
  opError: unknown,
  listError: unknown,
  mutateErrorMessage: string,
  deleteErrorMessage: string,
  loadErrorMessage: string,
) => { message: string; severity: 'error' } | null;

export interface GetNotificationsParams {
  status: CrudStateType;
  successInfo: { message: string; severity: 'success' } | null;
  operationError: unknown;
  listFetchError: unknown;
  errorMessages: {
    mutateErrorMsg: string;
    deleteErrorMsg: string;
    loadErrorMsg: string;
  };
  getErrSnackFunc: GetErrSnackFn;
}

export function getNotifications({
  status,
  successInfo,
  operationError,
  listFetchError,
  errorMessages,
  getErrSnackFunc,
}: GetNotificationsParams): Notification[] {
  const notifications: Notification[] = [];

  if (successInfo) {
    notifications.push({ ...successInfo, id: `success-${Date.now()}` });
  }

  const errorSnack = getErrSnackFunc(
    status,
    operationError,
    listFetchError,
    errorMessages.mutateErrorMsg,
    errorMessages.deleteErrorMsg,
    errorMessages.loadErrorMsg,
  );

  if (errorSnack) {
    notifications.push({ ...errorSnack, id: `error-${Date.now()}` });
  }

  return notifications;
}

export function createPageActionButton(
  label: string,
  onClick: () => void,
  disabled: boolean,
): Omit<ActionButtonProps, 'startIcon'> & { startIcon?: ActionButtonProps['startIcon'] } {
  return {
    label,
    onClick,
    variant: 'contained',
    color: 'primary',
    disabled,
    sx: { opacity: disabled ? 0.5 : 1 },
  };
}
