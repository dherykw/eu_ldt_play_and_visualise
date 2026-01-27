// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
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
  showFiltersInKanban?: boolean;
}

function updateListViewFlags(
  currentFlags: ShowUiFlags,
  itemCount: number,
  viewMode: 'list' | 'kanban',
  hasKanbanView: boolean,
  hasLoadError: boolean = false,
): ShowUiFlags {
  const newFlags = { ...currentFlags };
  if (itemCount > 0) {
    if (viewMode === 'kanban' && hasKanbanView) {
      newFlags.showKanbanView = true;
    } else {
      newFlags.showList = true;
    }
  } else if (!hasLoadError) {
    newFlags.showEmpty = true;
  }
  return newFlags;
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
    showFiltersInKanban = false,
  } = inputs;

  let flags: ShowUiFlags = {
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
    case CS.FORM_VIEW:
    case CS.NEW_ERROR:
    case CS.EDIT_ERROR:
    case CS.SAVING_NEW:
    case CS.SAVING_EDIT: {
      if (hasFormComponent) {
        flags.showForm = true;
      }
      break;
    }

    case CS.CONFIRM_DEL:
      flags.showDeleteConfirm = true;
      flags = updateListViewFlags(flags, itemCount, viewMode, hasKanbanView);
      break;

    case CS.DELETING:
      flags = updateListViewFlags(flags, itemCount, viewMode, hasKanbanView);
      break;

    case CS.LIST_VIEW:
    default:
      flags = updateListViewFlags(flags, itemCount, viewMode, hasKanbanView, hasLoadError);
      break;
  }

  if (hasFilterComponent && userWantsFilters && (viewMode === 'list' || showFiltersInKanban)) {
    flags.showFilters = true;
  }

  if (flags.showForm || flags.showDeleteConfirm) {
    flags.showFilters = false;
  }

  return flags;
}
