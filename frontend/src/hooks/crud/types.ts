// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import type { TFunction } from 'i18next';
import type { PVSnackbarProps } from '../../components/PVSnackbar/PVSnackbar';
import type { CrudAction, CrudStateType } from '../../crud/crudReducer';

export interface NotificationState {
  success: { message: string; severity: 'success' } | null;
  operationError: unknown;
  listFetchError: unknown;
  formattedLoadError: string;
}

export interface ActiveSnackbar extends PVSnackbarProps {
  id: string;
}

export interface UseCrudNotificationsParams {
  status: CrudStateType;
  domainKey: string;
  t: TFunction;
}

export interface UseCrudNotificationsResult {
  activeSnackbars: ActiveSnackbar[];
  formattedLoadError: string;
  setSuccessNotification: (notification: { message: string; severity: 'success' } | null) => void;
  setOperationError: (error: unknown) => void;
  setListFetchError: (error: unknown) => void;
}

export interface UseCrudListLifecycleParams<TModel, TFormData> {
  status: CrudStateType;
  shouldLoadList: boolean;
  listData: TModel[] | null;
  listLoading: boolean;
  listError: unknown;
  currentFilters: unknown[];
  dispatch: React.Dispatch<CrudAction<TModel, TFormData>>;
  setListTrigger: (value: number) => void;
  setListFetchError: (error: unknown) => void;
  recordLoader?: {
    navigate: (path: string) => void;
    breadcrumbPath: string;
  };
}

export interface MutationFunctions<TPayload, TModel> {
  create: (data: TPayload) => Promise<TModel | void>;
  update: (id: string, data: TPayload) => Promise<TModel | void>;
  remove: (id: string) => Promise<void>;
}

export interface UseCrudMutationExecutionParams<TModel, TFormData, TPayload = TFormData> {
  status: CrudStateType;
  isMutating: boolean;
  form: TFormData | null | undefined;
  current: TModel | null | undefined;
  targetId: string | null | undefined;
  mutationFunctions: MutationFunctions<TPayload, TModel>;
  mutationTriggeredRef: React.MutableRefObject<boolean>;
  dataTransformer?: (formData: TFormData) => TPayload;
}

export interface UseCrudHandlersFactoryParams<TModel, TFormData, TFilter = unknown> {
  dispatch: React.Dispatch<CrudAction<TModel, TFormData>>;
  current: TModel | null | undefined;
  setCurrentFilters: React.Dispatch<React.SetStateAction<TFilter[]>>;
}

export interface CrudHandlers<TFormData, TFilter = unknown> {
  handleFiltersChange: (filters: TFilter[]) => void;
  handleNew: () => void;
  handleSave: (formData: TFormData) => void;
  handleFormChange: (formData: TFormData) => void;
  handleClosePanel: () => void;
  handleConfirmRemove: () => void;
  handleCancelRemove: () => void;
}
