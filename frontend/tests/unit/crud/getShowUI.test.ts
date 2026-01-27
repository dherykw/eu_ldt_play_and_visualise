// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { getShowUI, ShowUiFlags } from '../../../src/crud/getShowUI';
import { CRUD_STATE as CS } from '../../../src/crud/crudReducer';

describe('getShowUI', () => {
  const allFlagsFalse: ShowUiFlags = {
    showList: false,
    showEmpty: false,
    showLoadError: false,
    showFilters: false,
    showForm: false,
    showDeleteConfirm: false,
    showKanbanView: false,
  };

  const defaultInputs = {
    opStatus: CS.LIST_VIEW,
    userWantsFilters: false,
    hasLoadError: false,
    itemCount: 0,
    hasFilterComponent: true,
    hasFormComponent: true,
    viewMode: 'list' as 'list' | 'kanban',
    hasKanbanView: false,
  };

  it('should show nothing when status is LOADING', () => {
    const flags = getShowUI({ ...defaultInputs, opStatus: CS.LOADING });
    expect(flags).toEqual(allFlagsFalse);
  });

  it('should show only load error when status is LOAD_ERROR and hasLoadError is true', () => {
    const flags = getShowUI({ ...defaultInputs, opStatus: CS.LOAD_ERROR, hasLoadError: true });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showLoadError: true,
    });
  });

  it('should show empty message when status is LOAD_ERROR but hasLoadError is false and no items', () => {
    const flags = getShowUI({
      ...defaultInputs,
      opStatus: CS.LOAD_ERROR,
      hasLoadError: false,
      itemCount: 0,
    });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showEmpty: true,
    });
  });

  it('should show nothing when status is LOAD_ERROR, hasLoadError is false, and there are items', () => {
    const flags = getShowUI({
      ...defaultInputs,
      opStatus: CS.LOAD_ERROR,
      hasLoadError: false,
      itemCount: 5,
    });
    expect(flags).toEqual(allFlagsFalse);
  });

  it('should show empty message when status is EMPTY_VIEW', () => {
    const flags = getShowUI({ ...defaultInputs, opStatus: CS.EMPTY_VIEW });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showEmpty: true,
    });
  });

  it('should show filters when status is EMPTY_VIEW and user wants filters', () => {
    const flags = getShowUI({
      ...defaultInputs,
      opStatus: CS.EMPTY_VIEW,
      userWantsFilters: true,
      itemCount: 0,
    });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showEmpty: true,
      showFilters: true,
    });
  });

  it('should show the list when status is LIST_VIEW and there are items', () => {
    const flags = getShowUI({ ...defaultInputs, opStatus: CS.LIST_VIEW, itemCount: 5 });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showList: true,
    });
  });

  it('should show list and filters when status is LIST_VIEW, with items, and user wants filters', () => {
    const flags = getShowUI({
      ...defaultInputs,
      opStatus: CS.LIST_VIEW,
      itemCount: 5,
      userWantsFilters: true,
    });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showList: true,
      showFilters: true,
    });
  });

  it('should not show filters if hasFilterComponent is false, even if user wants them', () => {
    const flags = getShowUI({
      ...defaultInputs,
      opStatus: CS.LIST_VIEW,
      itemCount: 5,
      userWantsFilters: true,
      hasFilterComponent: false,
    });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showList: true,
      showFilters: false,
    });
  });

  const formStates = [
    CS.FORM_NEW,
    CS.FORM_EDIT,
    CS.NEW_ERROR,
    CS.EDIT_ERROR,
    CS.SAVING_NEW,
    CS.SAVING_EDIT,
  ];
  test.each(formStates)('should show the form when status is %s', (status) => {
    const flags = getShowUI({ ...defaultInputs, opStatus: status });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showForm: true,
    });
  });

  it('should not show the form if hasFormComponent is false', () => {
    const flags = getShowUI({ ...defaultInputs, opStatus: CS.FORM_NEW, hasFormComponent: false });
    expect(flags).toEqual(allFlagsFalse);
  });

  it('should show delete confirmation and list background when status is CONFIRM_DEL with items', () => {
    const flags = getShowUI({ ...defaultInputs, opStatus: CS.CONFIRM_DEL, itemCount: 3 });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showDeleteConfirm: true,
      showList: true,
    });
  });

  it('should show delete confirmation and empty background when status is CONFIRM_DEL with no items', () => {
    const flags = getShowUI({ ...defaultInputs, opStatus: CS.CONFIRM_DEL, itemCount: 0 });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showDeleteConfirm: true,
      showEmpty: true,
    });
  });

  it('should show the list when status is DELETING and items remain', () => {
    const flags = getShowUI({ ...defaultInputs, opStatus: CS.DELETING, itemCount: 2 });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showList: true,
    });
  });

  it('should show the empty message when status is DELETING and it was the last item', () => {
    const flags = getShowUI({ ...defaultInputs, opStatus: CS.DELETING, itemCount: 0 });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showEmpty: true,
    });
  });

  it('should show the list for an unknown status if items exist', () => {
    const flags = getShowUI({
      ...defaultInputs,
      opStatus: 'UNKNOWN_STATE' as unknown as keyof typeof CS,
      itemCount: 1,
    });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showList: true,
    });
  });

  it('should show the empty message for an unknown status if no items exist', () => {
    const flags = getShowUI({
      ...defaultInputs,
      opStatus: 'UNKNOWN_STATE' as unknown as keyof typeof CS,
      itemCount: 0,
    });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showEmpty: true,
    });
  });

  it('should show kanban view when status is LIST_VIEW, items exist, viewMode is kanban, and hasKanbanView is true', () => {
    const flags = getShowUI({
      ...defaultInputs,
      opStatus: CS.LIST_VIEW,
      itemCount: 5,
      viewMode: 'kanban',
      hasKanbanView: true,
    });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showKanbanView: true,
    });
  });

  it('should show list view when status is LIST_VIEW, items exist, viewMode is kanban, but hasKanbanView is false', () => {
    const flags = getShowUI({
      ...defaultInputs,
      opStatus: CS.LIST_VIEW,
      itemCount: 5,
      viewMode: 'kanban',
      hasKanbanView: false,
    });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showList: true,
    });
  });

  it('should show kanban view and filters when status is LIST_VIEW, items exist, viewMode is kanban, hasKanbanView is true, and user wants filters', () => {
    const flags = getShowUI({
      ...defaultInputs,
      opStatus: CS.LIST_VIEW,
      itemCount: 5,
      viewMode: 'kanban',
      hasKanbanView: true,
      userWantsFilters: true,
      showFiltersInKanban: true,
    });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showKanbanView: true,
      showFilters: true,
    });
  });

  it('should show filters if showKanbanView is true and user wants them', () => {
    const flags = getShowUI({
      ...defaultInputs,
      opStatus: CS.LIST_VIEW,
      itemCount: 5,
      viewMode: 'kanban',
      hasKanbanView: true,
      userWantsFilters: true,
      showFiltersInKanban: true,
    });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showKanbanView: true,
      showFilters: true,
    });
  });

  it('should show kanban view when status is CONFIRM_DEL, items exist, viewMode is kanban, and hasKanbanView is true', () => {
    const flags = getShowUI({
      ...defaultInputs,
      opStatus: CS.CONFIRM_DEL,
      itemCount: 3,
      viewMode: 'kanban',
      hasKanbanView: true,
    });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showDeleteConfirm: true,
      showKanbanView: true,
    });
  });

  it('should show kanban view when status is DELETING, items exist, viewMode is kanban, and hasKanbanView is true', () => {
    const flags = getShowUI({
      ...defaultInputs,
      opStatus: CS.DELETING,
      itemCount: 2,
      viewMode: 'kanban',
      hasKanbanView: true,
    });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showKanbanView: true,
    });
  });

  it('should show kanban view for an unknown status if items exist, viewMode is kanban, and hasKanbanView is true', () => {
    const flags = getShowUI({
      ...defaultInputs,
      opStatus: 'UNKNOWN_STATE' as unknown as keyof typeof CS,
      itemCount: 1,
      viewMode: 'kanban',
      hasKanbanView: true,
    });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showKanbanView: true,
    });
  });
});
