import { CRUD_STATE as CS } from './crudReducer';

export interface ShowUiFlags {
  showList: boolean;
  showEmpty: boolean;
  showLoadError: boolean;
  showFilters: boolean;
  showForm: boolean;
  showDeleteConfirm: boolean;
  showKanbanView: boolean;
}

interface ShowUiInputs {
  opStatus: keyof typeof CS;
  userWantsFilters: boolean;
  hasLoadError: boolean;
  itemCount: number;
  hasFilterComponent: boolean;
  hasFormComponent: boolean;
  viewMode: 'list' | 'kanban';
  hasKanbanView: boolean;
}

export function getShowUI(inputs: ShowUiInputs): ShowUiFlags {
  const {
    opStatus,
    userWantsFilters,
    hasLoadError,
    itemCount,
    hasFilterComponent,
    hasFormComponent,
    viewMode,
    hasKanbanView,
  } = inputs;

  const flags: ShowUiFlags = {
    showList: false,
    showEmpty: false,
    showLoadError: false,
    showFilters: false,
    showForm: false,
    showDeleteConfirm: false,
    showKanbanView: false,
  };

  switch (opStatus) {
    case CS.LOADING:
      break;

    case CS.LOAD_ERROR:
      if (hasLoadError) {
        flags.showLoadError = true;
      } else if (itemCount === 0) {
        flags.showEmpty = true;
      }
      break;

    case CS.EMPTY_VIEW:
      flags.showEmpty = true;
      break;

    case CS.FORM_NEW:
    case CS.FORM_EDIT:
    case CS.NEW_ERROR:
    case CS.EDIT_ERROR:
    case CS.SAVING_NEW:
    case CS.SAVING_EDIT:
      if (hasFormComponent) {
        flags.showForm = true;
      }
      break;

    case CS.CONFIRM_DEL:
      flags.showDeleteConfirm = true;
      if (itemCount > 0) {
        if (viewMode === 'kanban' && hasKanbanView) {
          flags.showKanbanView = true;
        } else {
          flags.showList = true;
        }
      } else {
        flags.showEmpty = true;
      }
      break;

    case CS.DELETING:
      if (itemCount > 0) {
        if (viewMode === 'kanban' && hasKanbanView) {
          flags.showKanbanView = true;
        } else {
          flags.showList = true;
        }
      } else {
        flags.showEmpty = true;
      }
      break;

    case CS.LIST_VIEW:
    default:
      if (itemCount > 0) {
        if (viewMode === 'kanban' && hasKanbanView) {
          flags.showKanbanView = true;
        } else {
          flags.showList = true;
        }
      } else if (!hasLoadError) {
        flags.showEmpty = true;
      }
      break;
  }

  if (hasFilterComponent && userWantsFilters) {
    flags.showFilters = true;
  }

  if (flags.showForm || flags.showDeleteConfirm) {
    flags.showFilters = false;
  }

  return flags;
}
