import { getShowUI, ShowUiFlags } from '../../../src/hooks/getShowUI';
import { CRUD_STATE as CS } from '../../../src/hooks/crudReducer';

describe('getShowUI', () => {
  const allFlagsFalse: ShowUiFlags = {
    showList: false,
    showEmpty: false,
    showLoadError: false,
    showFilters: false,
    showForm: false,
    showDeleteConfirm: false,
  };

  const defaultInputs = {
    opStatus: CS.LIST_VIEW,
    userWantsFilters: false,
    hasLoadError: false,
    itemCount: 0,
    hasFilterComponent: true,
    hasFormComponent: true,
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

  it('should show nothing when status is LOAD_ERROR but hasLoadError is false', () => {
    const flags = getShowUI({ ...defaultInputs, opStatus: CS.LOAD_ERROR, hasLoadError: false });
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
      itemCount: 0, // Ensure it's empty view
    });
    expect(flags).toEqual({
      ...allFlagsFalse,
      showEmpty: true,
      showFilters: true, // This will fail initially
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
});
