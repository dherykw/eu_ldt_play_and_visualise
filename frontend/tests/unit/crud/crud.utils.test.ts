// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import {
  buildErrorMessage,
  needsReload,
  canLoad,
  getCrumbCfg,
  getListAct,
  getErrSnack,
  getMutCmd,
  getMutOut,
  getNotifications,
  GetNotificationsParams,
  GetErrSnackFn,
  shouldReload,
  createPageActionButton,
} from '../../../src/crud/crud.utils';
import { CRUD_STATE as CS, Identifiable } from '../../../src/crud/crudReducer';
import { BREADCRUMBS } from '../../../src/config/routes.const';
import { CustomError, ErrorCategory } from '../../../src/services/api/IApiService';
import { TFunction } from 'i18next';

const mockT = jest.fn();

describe('crud.utils', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('buildErrorMessage', () => {
    it('should return base message when error is not a CustomError', () => {
      const baseMessage = 'Something went wrong';
      const error = new Error('Generic error');
      const result = buildErrorMessage(error, baseMessage, mockT as unknown as TFunction);
      expect(result).toBe(baseMessage);
      expect(mockT).not.toHaveBeenCalled();
    });

    it('should return base message when error category is "other"', () => {
      const baseMessage = 'Something went wrong';
      const error = new CustomError('Test error', 'ERR_TEST', 'other');
      const result = buildErrorMessage(error, baseMessage, mockT as unknown as TFunction);
      expect(result).toBe(baseMessage);
      expect(mockT).not.toHaveBeenCalled();
    });

    it('should return base message when error has no category', () => {
      const baseMessage = 'Something went wrong';
      const error = new CustomError('Test error', 'ERR_TEST');
      const result = buildErrorMessage(error, baseMessage, mockT as unknown as TFunction);
      expect(result).toBe(baseMessage);
      expect(mockT).not.toHaveBeenCalled();
    });

    it('should prepend network error prefix when category is "network"', () => {
      mockT.mockReturnValue('Network Error');
      const baseMessage = 'Failed to fetch data';
      const error = new CustomError('Network issue', 'ERR_NETWORK', 'network');
      const result = buildErrorMessage(error, baseMessage, mockT as unknown as TFunction);
      expect(mockT).toHaveBeenCalledWith('common.fetchError');
      expect(result).toBe('Network Error. Failed to fetch data');
    });

    it('should prepend client error prefix when category is "client"', () => {
      mockT.mockReturnValue('Request Error');
      const baseMessage = 'Invalid request';
      const error = new CustomError('Bad request', 'ERR_CLIENT', 'client');
      const result = buildErrorMessage(error, baseMessage, mockT as unknown as TFunction);
      expect(mockT).toHaveBeenCalledWith('common.requestError');
      expect(result).toBe('Request Error. Invalid request');
    });

    it('should prepend server error prefix when category is "server"', () => {
      mockT.mockReturnValue('Server Error');
      const baseMessage = 'Internal server error';
      const error = new CustomError('Server crashed', 'ERR_SERVER', 'server');
      const result = buildErrorMessage(error, baseMessage, mockT as unknown as TFunction);
      expect(mockT).toHaveBeenCalledWith('common.serverError');
      expect(result).toBe('Server Error. Internal server error');
    });

    it('should handle unknown error types gracefully', () => {
      const baseMessage = 'Unknown error occurred';
      const error = { unknown: 'object' };
      const result = buildErrorMessage(error, baseMessage, mockT as unknown as TFunction);
      expect(result).toBe(baseMessage);
      expect(mockT).not.toHaveBeenCalled();
    });

    it('should handle null error', () => {
      const baseMessage = 'Null error occurred';
      const error = null;
      const result = buildErrorMessage(error, baseMessage, mockT as unknown as TFunction);
      expect(result).toBe(baseMessage);
      expect(mockT).not.toHaveBeenCalled();
    });

    it('should handle undefined error', () => {
      const baseMessage = 'Undefined error occurred';
      const error = undefined;
      const result = buildErrorMessage(error, baseMessage, mockT as unknown as TFunction);
      expect(result).toBe(baseMessage);
      expect(mockT).not.toHaveBeenCalled();
    });

    it('should return formatted message when translation key does not exist', () => {
      const baseMessage = 'Custom error';
      const customCategory: ErrorCategory = 'network';
      const error = new CustomError('Error', 'ERR_CODE', customCategory);
      const mockTNoTranslationFn = jest.fn((key: string) => key);
      const mockTNoTranslation = mockTNoTranslationFn as unknown as TFunction<
        'translation',
        undefined
      >;
      const result = buildErrorMessage(error, baseMessage, mockTNoTranslation);
      expect(result).toBe('common.fetchError. Custom error');
    });
  });

  describe('needsReload', () => {
    it('should return true if status is DEL_ERROR', () => {
      expect(needsReload(CS.DEL_ERROR)).toBe(true);
    });

    it('should return false if status is not DEL_ERROR', () => {
      expect(needsReload(CS.IDLE)).toBe(false);
      expect(needsReload(CS.LOADING)).toBe(false);
      expect(needsReload(CS.LIST_VIEW)).toBe(false);
      expect(needsReload(CS.EMPTY_VIEW)).toBe(false);
      expect(needsReload(CS.LOAD_ERROR)).toBe(false);
      expect(needsReload(CS.FORM_NEW)).toBe(false);
      expect(needsReload(CS.FORM_EDIT)).toBe(false);
      expect(needsReload(CS.SAVING_NEW)).toBe(false);
      expect(needsReload(CS.SAVING_EDIT)).toBe(false);
      expect(needsReload(CS.NEW_ERROR)).toBe(false);
      expect(needsReload(CS.EDIT_ERROR)).toBe(false);
      expect(needsReload(CS.CONFIRM_DEL)).toBe(false);
      expect(needsReload(CS.DELETING)).toBe(false);
    });
  });

  describe('canLoad', () => {
    it('should return true if status is LOADING and isLoadingList is true', () => {
      expect(canLoad(CS.LOADING, true)).toBe(true);
    });

    it('should return false if status is not LOADING', () => {
      expect(canLoad(CS.IDLE, true)).toBe(false);
      expect(canLoad(CS.LIST_VIEW, true)).toBe(false);
    });

    it('should return false if isLoadingList is false', () => {
      expect(canLoad(CS.LOADING, false)).toBe(false);
    });

    it('should return false if status is not LOADING and isLoadingList is false', () => {
      expect(canLoad(CS.IDLE, false)).toBe(false);
    });
  });

  describe('getCrumbCfg', () => {
    const base = BREADCRUMBS.DATASOURCES;
    const createKey = 'domains.dataSources.create';
    const editKey = 'domains.dataSources.edit';

    it('should return base and create crumb for FORM_NEW status', () => {
      const expected = [base, { label: createKey, path: base.path }];
      expect(getCrumbCfg(CS.FORM_NEW, base, createKey, editKey)).toEqual(expected);
    });

    it('should return base and edit crumb for FORM_EDIT status', () => {
      const expected = [base, { label: editKey, path: base.path }];
      expect(getCrumbCfg(CS.FORM_EDIT, base, createKey, editKey)).toEqual(expected);
    });

    it('should return only base crumb for other statuses', () => {
      expect(getCrumbCfg(CS.LIST_VIEW, base, createKey, editKey)).toEqual([base]);
      expect(getCrumbCfg(CS.IDLE, base, createKey, editKey)).toEqual([base]);
      expect(getCrumbCfg(CS.LOADING, base, createKey, editKey)).toEqual([base]);
    });

    it('should return base and override crumb when overrideCrumb is provided', () => {
      const overrideCrumb = 'maps.view';
      const expected = [base, { label: overrideCrumb, path: base.path }];
      expect(getCrumbCfg(CS.FORM_NEW, base, createKey, editKey, overrideCrumb)).toEqual(expected);
      expect(getCrumbCfg(CS.FORM_EDIT, base, createKey, editKey, overrideCrumb)).toEqual(expected);
      expect(getCrumbCfg(CS.LIST_VIEW, base, createKey, editKey, overrideCrumb)).toEqual(expected);
    });

    it('should return only base crumb when no overrideCrumb is provided and status is not FORM_NEW or FORM_EDIT', () => {
      expect(getCrumbCfg(CS.LIST_VIEW, base, createKey, editKey)).toEqual([base]);
    });
  });

  describe('getListAct', () => {
    interface MockModel extends Identifiable {
      name: string;
    }
    const mockData: MockModel[] = [{ id: '1', name: 'Test' }];
    const mockError = new Error('Test Error');

    it('should return null if loading and status is not LOADING', () => {
      expect(getListAct(true, null, null, CS.IDLE)).toBeNull();
    });

    it('should return null if loading and status is LOADING', () => {
      expect(getListAct(true, null, null, CS.LOADING)).toBeNull();
    });

    it('should return LOAD_ERR and error payload if error exists', () => {
      expect(getListAct(false, mockError, null, CS.IDLE)).toEqual({
        dispatchAct: { type: 'LOAD_ERR' },
        error: mockError,
      });
    });

    it('should return LOAD_OK if not loading, no error, and status allows', () => {
      expect(getListAct(false, null, mockData, CS.LOADING)).toEqual({
        dispatchAct: { type: 'LOAD_OK', payload: mockData },
      });
      expect(getListAct(false, null, mockData, CS.LIST_VIEW)).toEqual({
        dispatchAct: { type: 'LOAD_OK', payload: mockData },
      });
      expect(getListAct(false, null, [], CS.EMPTY_VIEW)).toEqual({
        dispatchAct: { type: 'LOAD_OK', payload: [] },
      });
      expect(getListAct(false, null, mockData, CS.LOAD_ERROR)).toEqual({
        dispatchAct: { type: 'LOAD_OK', payload: mockData },
      });
      expect(getListAct(false, null, mockData, CS.IDLE)).toEqual({
        dispatchAct: { type: 'LOAD_OK', payload: mockData },
      });
    });

    it('should return null if no conditions met', () => {
      expect(getListAct(false, null, null, CS.FORM_NEW)).toBeNull();
    });
  });

  describe('getErrSnack', () => {
    const mutateErrorKey = 'domains.dataSources.mutate_error';
    const deleteErrorKey = 'domains.dataSources.delete_error';
    const loadErrorKey = 'domains.dataSources.load_error';
    const mockOpError = new Error('Operation Error');
    const mockListError = new Error('List Error');

    it('should return mutate error snack for NEW_ERROR status with opError', () => {
      expect(
        getErrSnack(CS.NEW_ERROR, mockOpError, null, mutateErrorKey, deleteErrorKey, loadErrorKey),
      ).toEqual({ message: mutateErrorKey, severity: 'error' });
    });

    it('should return edit error snack for EDIT_ERROR status with opError', () => {
      expect(
        getErrSnack(CS.EDIT_ERROR, mockOpError, null, mutateErrorKey, deleteErrorKey, loadErrorKey),
      ).toEqual({ message: mutateErrorKey, severity: 'error' });
    });

    it('should return delete error snack for DEL_ERROR status with opError', () => {
      expect(
        getErrSnack(CS.DEL_ERROR, mockOpError, null, mutateErrorKey, deleteErrorKey, loadErrorKey),
      ).toEqual({ message: deleteErrorKey, severity: 'error' });
    });

    it('should return general mutate error snack if opError exists but status is not specific error', () => {
      expect(
        getErrSnack(CS.IDLE, mockOpError, null, mutateErrorKey, deleteErrorKey, loadErrorKey),
      ).toEqual({ message: mutateErrorKey, severity: 'error' });
    });

    it('should return load error snack for LOAD_ERROR status with listError', () => {
      expect(
        getErrSnack(
          CS.LOAD_ERROR,
          null,
          mockListError,
          mutateErrorKey,
          deleteErrorKey,
          loadErrorKey,
        ),
      ).toEqual({ message: loadErrorKey, severity: 'error' });
    });

    it('should return null if no errors and no error status', () => {
      expect(
        getErrSnack(CS.LIST_VIEW, null, null, mutateErrorKey, deleteErrorKey, loadErrorKey),
      ).toBeNull();
    });
  });

  describe('getMutCmd', () => {
    interface MockModel extends Identifiable {
      id: string;
      name: string;
    }
    interface MockFormData {
      name: string;
    }
    const mockForm: MockFormData = { name: 'New Data' };
    const mockCurrent: MockModel = { id: '123', name: 'Existing Data' };
    const mockTargetId = '456';

    it('should return create command for SAVING_NEW status with form', () => {
      const expected = { type: 'create', args: [mockForm], opKey: 'create' };
      expect(getMutCmd(CS.SAVING_NEW, mockForm)).toEqual(expected);
    });

    it('should return edit command for SAVING_EDIT status with form and current', () => {
      const expected = { type: 'edit', args: [mockCurrent.id, mockForm], opKey: 'edit' };
      expect(getMutCmd(CS.SAVING_EDIT, mockForm, mockCurrent)).toEqual(expected);
    });

    it('should return delete command for DELETING status with targetId', () => {
      const expected = { type: 'delete', args: [mockTargetId], opKey: 'delete' };
      expect(getMutCmd(CS.DELETING, undefined, undefined, mockTargetId)).toEqual(expected);
    });

    it('should return null if status does not match any mutation type', () => {
      expect(getMutCmd(CS.IDLE, mockForm, mockCurrent, mockTargetId)).toBeNull();
    });

    it('should return null if SAVING_NEW but no form', () => {
      expect(getMutCmd(CS.SAVING_NEW)).toBeNull();
    });

    it('should return null if SAVING_EDIT but no form or current', () => {
      expect(getMutCmd(CS.SAVING_EDIT, undefined, mockCurrent)).toBeNull();
      expect(getMutCmd(CS.SAVING_EDIT, mockForm)).toBeNull();
    });

    it('should return null if DELETING but no targetId', () => {
      expect(getMutCmd(CS.DELETING)).toBeNull();
    });
  });

  describe('getMutOut', () => {
    interface MockModel extends Identifiable {
      id: string;
      name: string;
    }
    interface MockFormData {
      name: string;
    }
    const createSuccessKey = 'domains.dataSources.create_success';
    const editSuccessKey = 'domains.dataSources.edit_success';
    const deleteSuccessKey = 'domains.dataSources.delete_success';
    const mockOpError = new Error('Operation Error');
    const mockMutateError = new Error('Mutate Hook Error');

    it('should return OP_SUCCESS and snack for successful create mutation', () => {
      const expected = {
        dispatchAct: { type: 'OP_SUCCESS', operation: 'create' },
        snack: { message: createSuccessKey, severity: 'success' },
      };
      expect(
        getMutOut<MockModel, MockFormData>(
          CS.SAVING_NEW,
          false,
          null,
          createSuccessKey,
          editSuccessKey,
          deleteSuccessKey,
        ),
      ).toEqual(expected);
    });

    it('should return OP_SUCCESS and snack for successful edit mutation', () => {
      const expected = {
        dispatchAct: { type: 'OP_SUCCESS', operation: 'edit' },
        snack: { message: editSuccessKey, severity: 'success' },
      };
      expect(
        getMutOut<MockModel, MockFormData>(
          CS.SAVING_EDIT,
          false,
          null,
          createSuccessKey,
          editSuccessKey,
          deleteSuccessKey,
        ),
      ).toEqual(expected);
    });

    it('should return OP_SUCCESS and snack for successful delete mutation', () => {
      const expected = {
        dispatchAct: { type: 'OP_SUCCESS', operation: 'delete' },
        snack: { message: deleteSuccessKey, severity: 'success' },
      };
      expect(
        getMutOut<MockModel, MockFormData>(
          CS.DELETING,
          false,
          null,
          createSuccessKey,
          editSuccessKey,
          deleteSuccessKey,
        ),
      ).toEqual(expected);
    });

    it('should return OP_ERROR and error payload if mutateHookError exists', () => {
      const expected = {
        dispatchAct: { type: 'OP_ERROR', operation: 'create' },
        error: mockMutateError,
      };
      expect(
        getMutOut<MockModel, MockFormData>(
          CS.SAVING_NEW,
          false,
          mockMutateError,
          createSuccessKey,
          editSuccessKey,
          deleteSuccessKey,
        ),
      ).toEqual(expected);
    });

    it('should return OP_ERROR and error payload if opError exists', () => {
      const expected = {
        dispatchAct: { type: 'OP_ERROR', operation: 'create' },
        error: mockOpError,
      };
      expect(
        getMutOut<MockModel, MockFormData>(
          CS.SAVING_NEW,
          false,
          mockOpError, // Pass mockOpError as mutError
          createSuccessKey,
          editSuccessKey,
          deleteSuccessKey,
        ),
      ).toEqual(expected);
    });

    it('should return null if isAnyMutationErrorStatus is true but no direct errors', () => {
      expect(
        getMutOut<MockModel, MockFormData>(
          CS.NEW_ERROR,
          false,
          null, // No mutError
          createSuccessKey,
          editSuccessKey,
          deleteSuccessKey,
        ),
      ).toBeNull();
    });

    it('should return null if not actually mutating in reducer', () => {
      expect(
        getMutOut<MockModel, MockFormData>(
          CS.LIST_VIEW,
          false,
          null,
          createSuccessKey,
          editSuccessKey,
          deleteSuccessKey,
        ),
      ).toBeNull();
    });

    it('should return null if mutLoading is true', () => {
      expect(
        getMutOut<MockModel, MockFormData>(
          CS.SAVING_NEW,
          true,
          null,
          createSuccessKey,
          editSuccessKey,
          deleteSuccessKey,
        ),
      ).toBeNull();
    });

    it('should return null if crudOp is undefined and mutError exists', () => {
      expect(
        getMutOut<MockModel, MockFormData>(
          CS.IDLE,
          false,
          mockMutateError,
          createSuccessKey,
          editSuccessKey,
          deleteSuccessKey,
        ),
      ).toBeNull();
    });
  });
});

describe('getNotifications', () => {
  const errorMessages = {
    mutateErrorMsg: 'Mutation Error',
    deleteErrorMsg: 'Delete Error',
    loadErrorMsg: 'Load Error',
  };

  const mockGetErrSnack: GetErrSnackFn = (
    status,
    opError,
    listError,
    mutateErrorM,
    deleteErrorMessage,
    loadErrorMessage,
  ) => getErrSnack(status, opError, listError, mutateErrorM, deleteErrorMessage, loadErrorMessage);

  it('should return a success notification if successInfo is provided during a mutating state', () => {
    const params: GetNotificationsParams = {
      status: CS.SAVING_NEW,
      successInfo: { message: 'Operation successful', severity: 'success' },
      operationError: null,
      listFetchError: null,
      errorMessages,
      getErrSnackFunc: mockGetErrSnack,
    };
    const notifications = getNotifications(params);
    expect(notifications.length).toBe(1);
    expect(notifications[0].message).toBe('Operation successful');
    expect(notifications[0].severity).toBe('success');
    expect(notifications[0].id).toMatch(/^success-\d+$/);
  });

  it('should return an error notification if operationError exists during a mutating state', () => {
    const params: GetNotificationsParams = {
      status: CS.SAVING_EDIT,
      successInfo: null,
      operationError: new CustomError('Failed to update', '404'),
      listFetchError: null,
      errorMessages,
      getErrSnackFunc: mockGetErrSnack,
    };
    const notifications = getNotifications(params);
    expect(notifications.length).toBe(1);
    expect(notifications[0].message).toBe(errorMessages.mutateErrorMsg);
    expect(notifications[0].severity).toBe('error');
    expect(notifications[0].id).toMatch(/^error-\d+$/);
  });

  it('should return a success notification if successInfo is provided and not mutating', () => {
    const params: GetNotificationsParams = {
      status: CS.LIST_VIEW,
      successInfo: { message: 'Operation successful', severity: 'success' },
      operationError: null,
      listFetchError: null,
      errorMessages,
      getErrSnackFunc: mockGetErrSnack,
    };
    const notifications = getNotifications(params);
    expect(notifications.length).toBe(1);
    expect(notifications[0].message).toBe('Operation successful');
    expect(notifications[0].severity).toBe('success');
    expect(notifications[0].id).toMatch(/^success-\d+$/);
  });

  it('should return an error notification if operationError exists and not mutating', () => {
    const params: GetNotificationsParams = {
      status: CS.NEW_ERROR,
      successInfo: null,
      operationError: new CustomError('Failed to create', '400'),
      listFetchError: null,
      errorMessages,
      getErrSnackFunc: mockGetErrSnack,
    };
    const notifications = getNotifications(params);
    expect(notifications.length).toBe(1);
    expect(notifications[0].message).toBe(errorMessages.mutateErrorMsg);
    expect(notifications[0].severity).toBe('error');
    expect(notifications[0].id).toMatch(/^error-\d+$/);
  });

  it('should return an error notification if listFetchError exists and status is LOAD_ERROR', () => {
    const params: GetNotificationsParams = {
      status: CS.LOAD_ERROR,
      successInfo: null,
      operationError: null,
      listFetchError: new CustomError('Failed to load', '500'),
      errorMessages,
      getErrSnackFunc: mockGetErrSnack,
    };
    const notifications = getNotifications(params);
    expect(notifications.length).toBe(1);
    expect(notifications[0].message).toBe(errorMessages.loadErrorMsg);
    expect(notifications[0].severity).toBe('error');
    expect(notifications[0].id).toMatch(/^error-\d+$/);
  });

  it('should return no notifications if no success or error conditions are met', () => {
    const params: GetNotificationsParams = {
      status: CS.LIST_VIEW,
      successInfo: null,
      operationError: null,
      listFetchError: null,
      errorMessages,
      getErrSnackFunc: mockGetErrSnack,
    };
    expect(getNotifications(params)).toEqual([]);
  });

  it('should prioritize operation error over list error if both exist and status is an operation error state', () => {
    const params: GetNotificationsParams = {
      status: CS.NEW_ERROR,
      successInfo: null,
      operationError: new CustomError('Op Error', '400'),
      listFetchError: new CustomError('List Error', '500'),
      errorMessages,
      getErrSnackFunc: mockGetErrSnack,
    };
    const notifications = getNotifications(params);
    expect(notifications.length).toBe(1);
    expect(notifications[0].message).toBe(errorMessages.mutateErrorMsg);
    expect(notifications[0].severity).toBe('error');
  });

  it('should return both success and error notifications if applicable and not mutating', () => {
    const customMockGetErrSnack: GetErrSnackFn = (
      _status,
      _opError,
      listError,
      _mutateErrorMessage,
      _deleteErrorMessage,
      loadErrorMessage,
    ) => {
      if (listError) {
        return { message: loadErrorMessage, severity: 'error' };
      }
      return null;
    };

    const params: GetNotificationsParams = {
      status: CS.LIST_VIEW,
      successInfo: { message: 'Success message', severity: 'success' },
      operationError: null,
      listFetchError: new CustomError('List Error', '500'),
      errorMessages,
      getErrSnackFunc: customMockGetErrSnack,
    };

    const notifications = getNotifications(params);
    expect(notifications.length).toBe(2);
    expect(notifications[0].message).toBe('Success message');
    expect(notifications[0].severity).toBe('success');
    expect(notifications[1].message).toBe(errorMessages.loadErrorMsg);
    expect(notifications[1].severity).toBe('error');
  });
});

describe('shouldReload', () => {
  it('should return true if status is DEL_ERROR', () => {
    expect(shouldReload(CS.DEL_ERROR)).toBe(true);
  });

  it('should return false for other error states', () => {
    expect(shouldReload(CS.NEW_ERROR)).toBe(false);
    expect(shouldReload(CS.EDIT_ERROR)).toBe(false);
    expect(shouldReload(CS.LOAD_ERROR)).toBe(false);
  });

  it('should return false for non-error states', () => {
    expect(shouldReload(CS.LIST_VIEW)).toBe(false);
    expect(shouldReload(CS.LOADING)).toBe(false);
    expect(shouldReload(CS.IDLE)).toBe(false);
  });
});

describe('createPageActionButton', () => {
  it('should create a button configuration with all properties', () => {
    const mockOnClick = jest.fn();
    const result = createPageActionButton('Create Item', mockOnClick, false);

    expect(result).toEqual({
      label: 'Create Item',
      onClick: mockOnClick,
      variant: 'contained',
      color: 'primary',
      disabled: false,
      sx: { opacity: 1 },
    });
  });

  it('should set opacity to 0.5 when disabled is true', () => {
    const mockOnClick = jest.fn();
    const result = createPageActionButton('Create Item', mockOnClick, true);

    expect(result.disabled).toBe(true);
    expect(result.sx).toEqual({ opacity: 0.5 });
  });

  it('should set opacity to 1 when disabled is false', () => {
    const mockOnClick = jest.fn();
    const result = createPageActionButton('Create Item', mockOnClick, false);

    expect(result.disabled).toBe(false);
    expect(result.sx).toEqual({ opacity: 1 });
  });

  it('should use the provided label', () => {
    const mockOnClick = jest.fn();
    const customLabel = 'Custom Action';
    const result = createPageActionButton(customLabel, mockOnClick, false);

    expect(result.label).toBe(customLabel);
  });

  it('should use the provided onClick handler', () => {
    const mockOnClick = jest.fn();
    const result = createPageActionButton('Create Item', mockOnClick, false);

    result.onClick();
    expect(mockOnClick).toHaveBeenCalledTimes(1);
  });
});
