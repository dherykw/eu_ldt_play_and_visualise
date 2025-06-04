export const CRUD_STATE = {
  IDLE: 'IDLE',
  LOADING: 'LOADING',
  LIST_VIEW: 'LIST_VIEW',
  EMPTY_VIEW: 'EMPTY_VIEW',
  LOAD_ERROR: 'LOAD_ERROR',
  FORM_NEW: 'FORM_NEW',
  FORM_EDIT: 'FORM_EDIT',
  SAVING_NEW: 'SAVING_NEW',
  SAVING_EDIT: 'SAVING_EDIT',
  NEW_ERROR: 'NEW_ERROR',
  EDIT_ERROR: 'EDIT_ERROR',
  CONFIRM_DEL: 'CONFIRM_DEL',
  DELETING: 'DELETING',
  DEL_ERROR: 'DEL_ERROR',
} as const;

export type CrudStateKey = keyof typeof CRUD_STATE;
export type CrudStateType = (typeof CRUD_STATE)[CrudStateKey];

export interface Identifiable {
  id: string;
}

export interface CrudState<TModel, TFormData> {
  status: CrudStateType;
  items: TModel[];
  current?: TModel;
  targetId?: string;
  form?: TFormData;
  isLoadingList: boolean;
  isMutating: boolean;
}

export type CrudSnack = { message: string; severity: 'success' };
export type CrudOp = 'create' | 'edit' | 'delete';

export type CrudAction<TModel, TFormData> =
  | { type: 'LOAD_REQ' }
  | { type: 'LOAD_OK'; payload: TModel[] }
  | { type: 'LOAD_ERR' }
  | { type: 'NEW_FORM_REQ' }
  | { type: 'EDIT_FORM_REQ'; payload: TModel }
  | { type: 'FORM_UPDATE'; payload: TFormData }
  | { type: 'SAVE_NEW_REQ' }
  | { type: 'SAVE_EDIT_REQ' }
  | { type: 'DELETE_CONFIRM_REQ'; payload: { id: string } }
  | { type: 'DELETE_REQ' }
  | { type: 'OP_SUCCESS'; operation: CrudOp; newRecord?: TModel }
  | { type: 'OP_ERROR'; operation: CrudOp }
  | { type: 'FORM_CLOSE'; reload?: boolean }
  | { type: 'DELETE_CONFIRM_CANCEL' };

export function getInitialState<TModel, TFormData>(
  initialStatus: CrudStateType = CRUD_STATE.IDLE,
  initialItems: TModel[] = [],
): CrudState<TModel, TFormData> {
  return {
    status: initialStatus,
    items: initialItems,
    isLoadingList: initialStatus === CRUD_STATE.LOADING,
    isMutating: false,
  };
}

export function crudReducer<TModel extends Identifiable, TFormData>(
  state: CrudState<TModel, TFormData>,
  action: CrudAction<TModel, TFormData>,
): CrudState<TModel, TFormData> {
  switch (action.type) {
    case 'LOAD_REQ':
      if (state.isLoadingList && state.status === CRUD_STATE.LOADING) {
        return state;
      }
      return {
        ...state,
        status: CRUD_STATE.LOADING,
        isLoadingList: true,
      };
    case 'LOAD_OK': {
      const newState = {
        ...state,
        status: action.payload.length === 0 ? CRUD_STATE.EMPTY_VIEW : CRUD_STATE.LIST_VIEW,
        items: action.payload,
        isLoadingList: false,
      };
      return newState;
    }
    case 'LOAD_ERR':
      return {
        ...state,
        status: CRUD_STATE.LOAD_ERROR,
        isLoadingList: false,
      };
    case 'NEW_FORM_REQ':
      return {
        ...state,
        status: CRUD_STATE.FORM_NEW,
        current: undefined,
        targetId: undefined,
        form: undefined,
      };
    case 'EDIT_FORM_REQ':
      return {
        ...state,
        status: CRUD_STATE.FORM_EDIT,
        current: action.payload,
        targetId: action.payload.id,
        form: undefined,
      };
    case 'FORM_UPDATE':
      return {
        ...state,
        form: action.payload,
      };
    case 'SAVE_NEW_REQ':
      if (state.isMutating) return state;
      return {
        ...state,
        status: CRUD_STATE.SAVING_NEW,
        isMutating: true,
      };
    case 'SAVE_EDIT_REQ':
      if (state.isMutating) return state;
      return {
        ...state,
        status: CRUD_STATE.SAVING_EDIT,
        isMutating: true,
      };
    case 'DELETE_CONFIRM_REQ':
      return {
        ...state,
        status: CRUD_STATE.CONFIRM_DEL,
        targetId: action.payload.id,
      };
    case 'DELETE_REQ':
      if (state.isMutating || !state.targetId) return state;
      return {
        ...state,
        status: CRUD_STATE.DELETING,
        isMutating: true,
      };
    case 'OP_SUCCESS':
      return {
        ...state,
        status: CRUD_STATE.LOADING,
        isLoadingList: true,
        isMutating: false,
        current: undefined,
        targetId: undefined,
        form: undefined,
      };
    case 'OP_ERROR': {
      let errorStatus: CrudStateType;
      switch (action.operation) {
        case 'create':
          errorStatus = CRUD_STATE.NEW_ERROR;
          break;
        case 'edit':
          errorStatus = CRUD_STATE.EDIT_ERROR;
          break;
        case 'delete':
          errorStatus = CRUD_STATE.DEL_ERROR;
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
    case 'FORM_CLOSE': {
      const resetState = {
        current: undefined,
        targetId: undefined,
        form: undefined,
        isMutating: false,
      };
      if (action.reload) {
        return {
          ...state,
          ...resetState,
          status: CRUD_STATE.LOADING,
          isLoadingList: true,
        };
      }
      return {
        ...state,
        ...resetState,
        status: CRUD_STATE.LOADING,
        isLoadingList: true,
      };
    }
    case 'DELETE_CONFIRM_CANCEL': {
      // Always transition to LOADING to trigger a list refresh after canceling delete
      return {
        ...state,
        status: CRUD_STATE.LOADING,
        isLoadingList: true,
        targetId: undefined,
      };
    }
    default:
      return state;
  }
}
