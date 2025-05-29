const LOCAL_STATES_BASE = {
  REQUEST_LOAD: 'request_load',
  LOADING: 'loading',
  LIST_VIEW: 'list_view',
  EMPTY_VIEW: 'empty_view',
  LOAD_ERROR: 'load_error',
  FORM_CREATE: 'form_create',
  SAVING_CREATE: 'saving_create',
  CREATE_ERROR: 'create_error',
  FORM_EDIT: 'form_edit',
  SAVING_EDIT: 'saving_edit',
  EDIT_ERROR: 'edit_error',
  CONFIRM_DELETE: 'confirm_delete',
  DELETING: 'deleting',
  DELETE_ERROR: 'delete_error',
} as const;

export default LOCAL_STATES_BASE;
