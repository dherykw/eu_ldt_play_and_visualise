// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 *   Luis Aviles
 */
import { DependencyResponse } from '../types/dependencies.types';

export const CRUD_STATE = {
  IDLE: 'IDLE',
  LOADING: 'LOADING',
  LIST_VIEW: 'LIST_VIEW',
  EMPTY_VIEW: 'EMPTY_VIEW',
  LOAD_ERROR: 'LOAD_ERROR',
  FORM_NEW: 'FORM_NEW',
  FORM_EDIT: 'FORM_EDIT',
  FORM_VIEW: 'FORM_VIEW',
  SAVING_NEW: 'SAVING_NEW',
  SAVING_EDIT: 'SAVING_EDIT',
  NEW_ERROR: 'NEW_ERROR',
  EDIT_ERROR: 'EDIT_ERROR',
  CONFIRM_DEL: 'CONFIRM_DEL',
  DELETING: 'DELETING',
  DEL_ERROR: 'DEL_ERROR',
} as const;

export const CRUD_ACTION_TYPE = {
  LOAD_REQ: 'LOAD_REQ',
  LOAD_OK: 'LOAD_OK',
  LOAD_ERR: 'LOAD_ERR',
  NEW_FORM_REQ: 'NEW_FORM_REQ',
  EDIT_FORM_REQ: 'EDIT_FORM_REQ',
  VIEW_FORM_REQ: 'VIEW_FORM_REQ',
  SWITCH_TO_EDIT: 'SWITCH_TO_EDIT',
  FORM_UPDATE: 'FORM_UPDATE',
  SAVE_NEW_REQ: 'SAVE_NEW_REQ',
  SAVE_EDIT_REQ: 'SAVE_EDIT_REQ',
  DELETE_CONFIRM_REQ: 'DELETE_CONFIRM_REQ',
  DELETE_REQ: 'DELETE_REQ',
  OP_SUCCESS: 'OP_SUCCESS',
  OP_ERROR: 'OP_ERROR',
  FORM_CLOSE: 'FORM_CLOSE',
  DELETE_CONFIRM_CANCEL: 'DELETE_CONFIRM_CANCEL',
  TOGGLE_VIEW: 'TOGGLE_VIEW',
} as const;

export type CrudStateKey = keyof typeof CRUD_STATE;
export type CrudStateType = (typeof CRUD_STATE)[CrudStateKey];

export interface Identifiable {
  id: string;
}

export interface CrudState<TModel, TFormData> {
  status: CrudStateType;
  operatingMode: 'list' | 'record';
  items: TModel[];
  current?: TModel;
  targetId?: string;
  form?: TFormData;
  shouldLoadList: boolean;
  isMutating: boolean;
  viewMode: 'list' | 'kanban';
  hasKanbanView: boolean;
  dependencies?: DependencyResponse | null;
}

export type CrudSnack = { message: string; severity: 'success' };
export type CrudOp = 'create' | 'edit' | 'delete';

export type CrudAction<TModel, TFormData> =
  | { type: typeof CRUD_ACTION_TYPE.LOAD_REQ }
  | { type: typeof CRUD_ACTION_TYPE.LOAD_OK; payload: TModel[] }
  | { type: typeof CRUD_ACTION_TYPE.LOAD_ERR }
  | { type: typeof CRUD_ACTION_TYPE.NEW_FORM_REQ }
  | { type: typeof CRUD_ACTION_TYPE.EDIT_FORM_REQ; payload: TModel }
  | { type: typeof CRUD_ACTION_TYPE.VIEW_FORM_REQ; payload: TModel }
  | { type: typeof CRUD_ACTION_TYPE.SWITCH_TO_EDIT }
  | { type: typeof CRUD_ACTION_TYPE.FORM_UPDATE; payload: TFormData }
  | { type: typeof CRUD_ACTION_TYPE.SAVE_NEW_REQ }
  | { type: typeof CRUD_ACTION_TYPE.SAVE_EDIT_REQ }
  | {
      type: typeof CRUD_ACTION_TYPE.DELETE_CONFIRM_REQ;
      payload: { id: string; record?: TModel; dependencies?: DependencyResponse | null };
    }
  | { type: typeof CRUD_ACTION_TYPE.DELETE_REQ }
  | { type: typeof CRUD_ACTION_TYPE.OP_SUCCESS; operation: CrudOp }
  | { type: typeof CRUD_ACTION_TYPE.OP_ERROR; operation: CrudOp }
  | { type: typeof CRUD_ACTION_TYPE.FORM_CLOSE; reload?: boolean }
  | { type: typeof CRUD_ACTION_TYPE.DELETE_CONFIRM_CANCEL }
  | { type: typeof CRUD_ACTION_TYPE.TOGGLE_VIEW };

export function getInitialState<TModel, TFormData>(
  initialStatus: CrudStateType = CRUD_STATE.IDLE,
  initialItems: TModel[] = [],
  hasKanbanView: boolean = false,
  operatingMode: 'list' | 'record' = 'list',
): CrudState<TModel, TFormData> {
  return {
    status: initialStatus,
    operatingMode,
    items: initialItems,
    shouldLoadList: initialStatus === CRUD_STATE.LOADING && operatingMode === 'list',
    isMutating: false,
    viewMode: 'list',
    hasKanbanView,
  };
}

function handleOpError<TModel, TFormData>(
  state: CrudState<TModel, TFormData>,
  action: { type: typeof CRUD_ACTION_TYPE.OP_ERROR; operation: CrudOp },
): CrudState<TModel, TFormData> {
  let errorStatus: CrudStateType;
  switch (action.operation) {
    case 'create':
      errorStatus = CRUD_STATE.NEW_ERROR;
      break;
    case 'edit':
      errorStatus = CRUD_STATE.EDIT_ERROR;
      break;
    case 'delete':
      errorStatus = CRUD_STATE.CONFIRM_DEL;
      break;
    default:
      errorStatus = state.status;
      break;
  }
  return {
    ...state,
    status: errorStatus,
    isMutating: false,
  };
}

function handleFormClose<TModel, TFormData>(
  state: CrudState<TModel, TFormData>,
): CrudState<TModel, TFormData> {
  const resetState = {
    current: undefined,
    targetId: undefined,
    form: undefined,
    isMutating: false,
  };
  return {
    ...state,
    ...resetState,
    status: CRUD_STATE.LOADING,
    shouldLoadList: state.operatingMode === 'list',
  };
}

function handleToggleView<TModel, TFormData>(
  state: CrudState<TModel, TFormData>,
): CrudState<TModel, TFormData> {
  let newViewMode: 'list' | 'kanban';
  if (state.viewMode === 'list' && state.hasKanbanView) {
    newViewMode = 'kanban';
  } else {
    newViewMode = 'list';
  }
  return {
    ...state,
    viewMode: newViewMode,
  };
}

function handleLoadOk<TModel, TFormData>(
  state: CrudState<TModel, TFormData>,
  action: { type: typeof CRUD_ACTION_TYPE.LOAD_OK; payload: TModel[] },
): CrudState<TModel, TFormData> {
  return {
    ...state,
    status: action.payload.length === 0 ? CRUD_STATE.EMPTY_VIEW : CRUD_STATE.LIST_VIEW,
    items: action.payload,
    shouldLoadList: false,
  };
}

export function crudReducer<TModel extends Identifiable, TFormData>(
  state: CrudState<TModel, TFormData>,
  action: CrudAction<TModel, TFormData>,
): CrudState<TModel, TFormData> {
  switch (action.type) {
    case CRUD_ACTION_TYPE.LOAD_REQ:
      if (state.shouldLoadList && state.status === CRUD_STATE.LOADING) {
        return state;
      }
      return {
        ...state,
        status: CRUD_STATE.LOADING,
        shouldLoadList: true,
      };
    case CRUD_ACTION_TYPE.LOAD_OK:
      return handleLoadOk(
        state,
        action as { type: typeof CRUD_ACTION_TYPE.LOAD_OK; payload: TModel[] },
      );
    case CRUD_ACTION_TYPE.LOAD_ERR:
      return {
        ...state,
        status: CRUD_STATE.LOAD_ERROR,
        shouldLoadList: false,
      };
    case CRUD_ACTION_TYPE.TOGGLE_VIEW:
      return handleToggleView(state);
    case CRUD_ACTION_TYPE.NEW_FORM_REQ:
      return {
        ...state,
        status: CRUD_STATE.FORM_NEW,
        current: undefined,
        targetId: undefined,
        form: undefined,
      };
    case CRUD_ACTION_TYPE.EDIT_FORM_REQ:
      return {
        ...state,
        status: CRUD_STATE.FORM_EDIT,
        current: action.payload,
        targetId: action.payload.id,
        form: undefined,
      };
    case CRUD_ACTION_TYPE.VIEW_FORM_REQ:
      return {
        ...state,
        status: CRUD_STATE.FORM_VIEW,
        current: action.payload,
        targetId: action.payload.id,
        form: undefined,
      };
    case CRUD_ACTION_TYPE.SWITCH_TO_EDIT:
      return {
        ...state,
        status: CRUD_STATE.FORM_EDIT,
      };
    case CRUD_ACTION_TYPE.FORM_UPDATE:
      return {
        ...state,
        form: action.payload,
      };
    case CRUD_ACTION_TYPE.SAVE_NEW_REQ:
      if (state.isMutating) return state;
      return {
        ...state,
        status: CRUD_STATE.SAVING_NEW,
        isMutating: true,
      };
    case CRUD_ACTION_TYPE.SAVE_EDIT_REQ:
      if (state.isMutating) return state;
      return {
        ...state,
        status: CRUD_STATE.SAVING_EDIT,
        isMutating: true,
      };
    case CRUD_ACTION_TYPE.DELETE_CONFIRM_REQ:
      return {
        ...state,
        status: CRUD_STATE.CONFIRM_DEL,
        targetId: action.payload.id,
        current: action.payload.record ?? state.current,
        dependencies: action.payload.dependencies,
      };
    case CRUD_ACTION_TYPE.DELETE_REQ:
      if (state.isMutating || !state.targetId) return state;
      return {
        ...state,
        status: CRUD_STATE.DELETING,
        isMutating: true,
      };
    case CRUD_ACTION_TYPE.OP_SUCCESS:
      return {
        ...state,
        status: CRUD_STATE.LOADING,
        shouldLoadList: state.operatingMode === 'list',
        isMutating: false,
        current: undefined,
        targetId: undefined,
        form: undefined,
      };
    case CRUD_ACTION_TYPE.OP_ERROR:
      return handleOpError(
        state,
        action as { type: typeof CRUD_ACTION_TYPE.OP_ERROR; operation: CrudOp },
      );
    case CRUD_ACTION_TYPE.FORM_CLOSE:
      return handleFormClose(state);
    case CRUD_ACTION_TYPE.DELETE_CONFIRM_CANCEL:
      return {
        ...state,
        status: CRUD_STATE.LOADING,
        shouldLoadList: state.operatingMode === 'list',
        targetId: undefined,
      };
    default:
      return state;
  }
}
