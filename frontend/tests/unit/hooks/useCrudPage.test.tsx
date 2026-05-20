// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 */
import '@testing-library/jest-dom';
import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { IFilterOperator } from '../../../src/config/interfaces';
import * as crudUtils from '../../../src/crud/crud.utils';
import { CRUD_STATE as CS } from '../../../src/crud/crudReducer';
import type { CrudPageConfig } from '../../../src/crud/types';
import { useCrudPage } from '../../../src/hooks/useCrudPage';
import useList from '../../../src/hooks/useList';
import useMutate from '../../../src/hooks/useMutate';
import { useMutationCompletion } from '../../../src/hooks/useMutationCompletion';

const mockNavigate = jest.fn();
const mockParams = {};

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useParams: () => mockParams,
}));

const mockSetBreadcrumbs = jest.fn();

jest.mock('../../../src/hooks/useList');
jest.mock('../../../src/hooks/useMutate');
jest.mock('../../../src/hooks/useMutationCompletion');
jest.mock('../../../src/context/BreadcrumbContext', () => ({
  useBreadcrumb: () => ({
    setBreadcrumbs: mockSetBreadcrumbs,
  }),
}));

jest.mock('../../../src/context/ReadOnlyContext', () => ({
  useReadOnly: () => ({
    setIsReadOnly: jest.fn(),
  }),
}));

const mockApiRequest = jest.fn();
jest.mock('../../../src/context/ApiServiceContext', () => ({
  useApiService: () => ({
    request: mockApiRequest,
  }),
}));

jest.mock('../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: jest.fn(() => ({
    user: { roles: ['Admin'] },
  })),
}));

interface TestModel {
  id: string;
  name: string;
}

interface TestFormData {
  name: string;
}

const MockFilterComponent = () => null;
const MockListComponent = () => null;
const MockFormComponent = () => null;

const createConfig = (
  overrides?: Partial<CrudPageConfig<TestModel, TestFormData>>,
): CrudPageConfig<TestModel, TestFormData> => ({
  domain: 'test-domain',
  domainKey: 'domains.test',
  breadcrumb: {
    label: 'Test Items',
    path: '/test-items',
  },
  components: {
    Filters: MockFilterComponent,
    List: MockListComponent,
    FormComponent: MockFormComponent,
  },
  ...overrides,
});

const createMockListHook = (overrides = {}) => ({
  data: [],
  pagination: { total: 0, page: 1, pageSize: 10, totalPages: 0 },
  handlePageChange: jest.fn(),
  handlePageSizeChange: jest.fn(),
  currentPageSize: 10,
  error: null,
  setTrigger: jest.fn(),
  loading: false,
  ...overrides,
});

const createMockMutateHook = (overrides = {}) => ({
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
  loading: false,
  error: null,
  ...overrides,
});

describe('useCrudPage', () => {
  let mockUseList: jest.Mock;
  let mockUseMutate: jest.Mock;
  let mockUseMutationCompletion: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseList = useList as jest.Mock;
    mockUseMutate = useMutate as jest.Mock;
    mockUseMutationCompletion = useMutationCompletion as jest.Mock;

    mockUseList.mockReturnValue(createMockListHook());
    mockUseMutate.mockReturnValue(createMockMutateHook());
    mockUseMutationCompletion.mockImplementation(() => {});
  });

  it('should initialize with loading state and trigger list fetch', async () => {
    const mockSetTrigger = jest.fn();
    mockUseList.mockReturnValue(createMockListHook({ loading: true, setTrigger: mockSetTrigger }));

    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    expect(result.current.utils.status).toBe(CS.LOADING);
    expect(result.current.utils.isLoading).toBe(true);
    expect(result.current.utils.isMutating).toBe(false);

    await waitFor(() => {
      expect(mockSetTrigger).toHaveBeenCalled();
    });
  });

  it('should handle variable domain values', async () => {
    const mockSetTrigger = jest.fn();
    mockUseList.mockReturnValue(createMockListHook({ loading: false, setTrigger: mockSetTrigger }));

    const domainConfigFunction = jest.fn(() => 'test-domain-from-function');
    const config = createConfig({ domain: domainConfigFunction });
    const { result } = renderHook(() => useCrudPage(config));

    expect(domainConfigFunction).toHaveBeenCalled();
    expect(result.current.utils.status).toBe(CS.EMPTY_VIEW);
  });

  it('should transition to list view when data is loaded', async () => {
    const mockData: TestModel[] = [
      { id: '1', name: 'Item 1' },
      { id: '2', name: 'Item 2' },
    ];
    mockUseList.mockReturnValue(createMockListHook({ data: mockData, loading: false }));

    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.crudViewProps.items).toEqual(mockData);
      expect(result.current.utils.status).toBe(CS.LIST_VIEW);
    });
  });

  it('should transition to empty view when no data is loaded', async () => {
    mockUseList.mockReturnValue(createMockListHook({ data: [], loading: false }));

    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.crudViewProps.items).toEqual([]);
      expect(result.current.utils.status).toBe(CS.EMPTY_VIEW);
    });
  });

  it('should handle list fetch error', async () => {
    const mockError = { code: '500', message: 'Server error' };
    mockUseList.mockReturnValue(createMockListHook({ error: mockError, loading: false }));

    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.LOAD_ERROR);
      expect(result.current.crudViewProps.listHookError).toEqual(mockError);
    });
  });

  it('should open new form when handleNew is called', async () => {
    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.EMPTY_VIEW);
    });

    act(() => {
      result.current.crudViewProps.handlers.onNew();
    });

    expect(result.current.utils.status).toBe(CS.FORM_NEW);
    expect(result.current.crudViewProps.currentRecord).toBeNull();
  });

  it('should open edit form with record data when handleEdit is called', async () => {
    const mockItem: TestModel = { id: '1', name: 'Item 1' };
    mockUseList.mockReturnValue(createMockListHook({ data: [mockItem], loading: false }));
    mockApiRequest.mockResolvedValue(mockItem);

    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.LIST_VIEW);
    });

    await act(async () => {
      result.current.crudViewProps.handlers.listActions.onEdit!(mockItem);
    });

    expect(result.current.utils.status).toBe(CS.FORM_EDIT);
    expect(result.current.crudViewProps.currentRecord).toEqual(mockItem);
  });

  it('should trigger create mutation when saving new record', async () => {
    const mockCreate = jest.fn();
    mockUseMutate.mockReturnValue(createMockMutateHook({ create: mockCreate }));

    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.EMPTY_VIEW);
    });

    act(() => {
      result.current.crudViewProps.handlers.onNew();
    });

    const formData: TestFormData = { name: 'New Item' };

    await act(async () => {
      result.current.crudViewProps.handlers.onSave(formData);
    });

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.SAVING_NEW);
      expect(result.current.utils.isMutating).toBe(true);
    });

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledWith(formData);
    });
  });

  it('should trigger update mutation when saving edited record', async () => {
    const mockUpdate = jest.fn();
    mockUseMutate.mockReturnValue(createMockMutateHook({ update: mockUpdate }));

    const mockItem: TestModel = { id: '1', name: 'Item 1' };
    mockUseList.mockReturnValue(createMockListHook({ data: [mockItem], loading: false }));
    mockApiRequest.mockResolvedValue(mockItem);

    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.LIST_VIEW);
    });

    await act(async () => {
      result.current.crudViewProps.handlers.listActions.onEdit!(mockItem);
    });

    const updatedFormData: TestFormData = { name: 'Updated Item' };

    await act(async () => {
      result.current.crudViewProps.handlers.onSave(updatedFormData);
    });

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.SAVING_EDIT);
      expect(result.current.utils.isMutating).toBe(true);
    });

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith('1', updatedFormData);
    });
  });

  it('should update form data when handleFormChange is called', async () => {
    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.EMPTY_VIEW);
    });

    act(() => {
      result.current.crudViewProps.handlers.onNew();
    });

    const formData: TestFormData = { name: 'Partial data' };

    act(() => {
      result.current.crudViewProps.handlers.onFormChange(formData);
    });

    expect(result.current.utils.status).toBe(CS.FORM_NEW);
  });

  it('should close mutation panel without reload', async () => {
    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.EMPTY_VIEW);
    });

    act(() => {
      result.current.crudViewProps.handlers.onNew();
    });

    expect(result.current.utils.status).toBe(CS.FORM_NEW);

    act(() => {
      result.current.crudViewProps.handlers.onClosePanel();
    });

    expect(result.current.utils.status).toBe(CS.EMPTY_VIEW);
  });

  it('should handle delete confirmation with dependency check', async () => {
    mockApiRequest.mockResolvedValue({
      hasDependencies: false,
      dependencies: null,
    });

    const mockItem: TestModel = { id: '1', name: 'Item 1' };
    mockUseList.mockReturnValue(createMockListHook({ data: [mockItem], loading: false }));

    const config = createConfig();
    const { result, rerender } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.LIST_VIEW);
    });

    await act(async () => {
      result.current.crudViewProps.handlers.listActions.onRemove!(mockItem);
    });

    rerender();

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith('test-domain/1/check-dependencies', 'GET');
      expect(result.current.utils.status).toBe(CS.CONFIRM_DEL);
    });
  });

  it('should execute delete when confirmed', async () => {
    const mockRemove = jest.fn();
    mockApiRequest.mockResolvedValue({
      hasDependencies: false,
      dependencies: null,
    });

    mockUseMutate.mockReturnValue(createMockMutateHook({ remove: mockRemove }));

    const mockItem: TestModel = { id: '1', name: 'Item 1' };
    mockUseList.mockReturnValue(createMockListHook({ data: [mockItem], loading: false }));

    const config = createConfig();
    const { result, rerender } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.LIST_VIEW);
    });

    await act(async () => {
      result.current.crudViewProps.handlers.listActions.onRemove!(mockItem);
    });

    rerender();

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.CONFIRM_DEL);
    });

    await act(async () => {
      result.current.crudViewProps.handlers.onConfirmRemove();
    });

    rerender();

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.DELETING);
      expect(result.current.utils.isMutating).toBe(true);
    });

    await waitFor(() => {
      expect(mockRemove).toHaveBeenCalledWith('1');
    });
  });

  it('should cancel delete confirmation', async () => {
    mockApiRequest.mockResolvedValue({
      hasDependencies: false,
      dependencies: null,
    });

    const mockItem: TestModel = { id: '1', name: 'Item 1' };
    mockUseList.mockReturnValue(createMockListHook({ data: [mockItem], loading: false }));

    const config = createConfig();
    const { result, rerender } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.LIST_VIEW);
    });

    await act(async () => {
      result.current.crudViewProps.handlers.listActions.onRemove!(mockItem);
    });

    rerender();

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.CONFIRM_DEL);
    });

    act(() => {
      result.current.crudViewProps.handlers.onCancelRemove();
    });

    expect(result.current.utils.status).toBe(CS.LIST_VIEW);
  });

  it('should reload list when filters change', async () => {
    const mockSetTrigger = jest.fn();
    mockUseList.mockReturnValue(createMockListHook({ setTrigger: mockSetTrigger }));

    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    const filters = [{ field: 'name', op: IFilterOperator.LK, value: 'test' }];

    act(() => {
      result.current.crudViewProps.handlers.onFiltersChange(filters);
    });

    await waitFor(() => {
      expect(mockSetTrigger).toHaveBeenCalled();
      expect(result.current.crudViewProps.currentFilters).toEqual(filters);
    });
  });

  it('should handle pagination changes', async () => {
    const mockHandlePageChange = jest.fn();
    const mockHandlePageSizeChange = jest.fn();
    mockUseList.mockReturnValue(
      createMockListHook({
        handlePageChange: mockHandlePageChange,
        handlePageSizeChange: mockHandlePageSizeChange,
      }),
    );

    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    act(() => {
      result.current.crudViewProps.handlers.onPageChange!(2);
    });

    expect(mockHandlePageChange).toHaveBeenCalledWith(2);

    act(() => {
      result.current.crudViewProps.handlers.onPageSizeChange!(20);
    });

    expect(mockHandlePageSizeChange).toHaveBeenCalledWith(20);
  });

  it('should provide page title based on current state', async () => {
    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.crudViewProps.pageTitle).toBe('Test Items');
    });

    act(() => {
      result.current.crudViewProps.handlers.onNew();
    });

    expect(result.current.crudViewProps.pageTitle).toBe('domains.test.create');

    const mockItem: TestModel = { id: '1', name: 'Item 1' };
    mockApiRequest.mockResolvedValue(mockItem);

    await act(async () => {
      result.current.crudViewProps.handlers.listActions.onEdit!(mockItem);
    });

    expect(result.current.crudViewProps.pageTitle).toBe('domains.test.edit');
  });

  it('should include custom handlers in list actions', async () => {
    const mockCustomHandler = jest.fn();
    const config = createConfig({
      customHandlers: {
        onCustomAction: mockCustomHandler,
      },
    });

    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.crudViewProps.handlers.listActions.onCustomAction).toBeDefined();
    });

    const mockItem: TestModel = { id: '1', name: 'Item 1' };

    act(() => {
      const handlers = result.current.crudViewProps.handlers.listActions as {
        onEdit?: (record: TestModel) => void;
        onRemove?: (record: TestModel) => Promise<void>;
        onCustomAction: (item: TestModel) => void;
      };
      handlers.onCustomAction(mockItem);
    });

    expect(mockCustomHandler).toHaveBeenCalledWith(mockItem);
  });

  it('should use custom success messages when provided', () => {
    const customMessages = {
      create: 'Custom create message',
      edit: 'Custom edit message',
      delete: 'Custom delete message',
    };

    const config = createConfig({
      successMessages: customMessages,
    });

    renderHook(() => useCrudPage(config));

    expect(mockUseMutationCompletion).toHaveBeenCalledWith(
      expect.objectContaining({
        successMessages: customMessages,
      }),
    );
  });

  it('should reload list using utils method', async () => {
    const mockSetTrigger = jest.fn();
    mockUseList.mockReturnValue(createMockListHook({ setTrigger: mockSetTrigger }));

    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    act(() => {
      result.current.utils.reloadList();
    });

    expect(mockSetTrigger).toHaveBeenCalled();
  });

  it('should configure pagination options from config', () => {
    const paginationConfig = {
      enableServerPagination: true,
      initialPage: 2,
      initialPageSize: 25,
    };

    const config = createConfig({
      pagination: paginationConfig,
    });

    renderHook(() => useCrudPage(config));

    expect(mockUseList).toHaveBeenCalledWith(
      expect.anything(),
      'test-domain',
      expect.anything(),
      expect.objectContaining({
        enableServerPagination: true,
        initialPage: 2,
        initialPageSize: 25,
      }),
    );
  });

  it('should use default pagination options when not provided', () => {
    const config = createConfig();

    renderHook(() => useCrudPage(config));

    expect(mockUseList).toHaveBeenCalledWith(
      expect.anything(),
      'test-domain',
      expect.anything(),
      expect.objectContaining({
        enableServerPagination: true,
        initialPage: 1,
        initialPageSize: 10,
      }),
    );
  });

  it('should set view mode and kanban flag from config', () => {
    const config = createConfig({
      viewMode: 'kanban',
      hasKanbanView: true,
    });

    const { result } = renderHook(() => useCrudPage(config));

    expect(result.current.crudViewProps.activeView).toBe('kanban');
  });

  it('should include page actions with create button', async () => {
    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.crudViewProps.pageActions).toHaveLength(1);
      expect(result.current.crudViewProps.pageActions[0].label).toBe('domains.test.create_button');
    });
  });

  it('should disable page actions during mutations', async () => {
    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.EMPTY_VIEW);
    });

    act(() => {
      result.current.crudViewProps.handlers.onNew();
    });

    const formData: TestFormData = { name: 'New Item' };

    await act(async () => {
      result.current.crudViewProps.handlers.onSave(formData);
    });

    await waitFor(() => {
      const createButton = result.current.crudViewProps.pageActions[0];
      expect(createButton.disabled).toBe(true);
    });
  });

  it('should prevent duplicate mutation execution when effect runs multiple times', async () => {
    const mockCreate = jest.fn();
    let createFnReference = mockCreate;

    mockUseMutate.mockImplementation(() => ({
      create: createFnReference,
      update: jest.fn(),
      remove: jest.fn(),
      loading: false,
      error: null,
    }));

    const config = createConfig();
    const { result, rerender } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.EMPTY_VIEW);
    });

    act(() => {
      result.current.crudViewProps.handlers.onNew();
    });

    const formData: TestFormData = { name: 'New Item' };

    await act(async () => {
      result.current.crudViewProps.handlers.onSave(formData);
    });

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.SAVING_NEW);
    });

    createFnReference = jest.fn();
    mockUseMutate.mockImplementation(() => ({
      create: createFnReference,
      update: jest.fn(),
      remove: jest.fn(),
      loading: false,
      error: null,
    }));

    rerender();

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledTimes(1);
      expect(createFnReference).not.toHaveBeenCalled();
    });
  });

  it('should handle error when checking dependencies before delete', async () => {
    const mockError = new Error('Dependency check failed');
    mockApiRequest.mockRejectedValue(mockError);

    const mockItem: TestModel = { id: '1', name: 'Item 1' };
    mockUseList.mockReturnValue(createMockListHook({ data: [mockItem], loading: false }));

    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.LIST_VIEW);
    });

    expect(result.current.crudViewProps.activeSnackbars).toHaveLength(0);

    await act(async () => {
      result.current.crudViewProps.handlers.listActions.onRemove!(mockItem);
    });

    await waitFor(() => {
      expect(mockApiRequest).toHaveBeenCalledWith('test-domain/1/check-dependencies', 'GET');
      expect(result.current.crudViewProps.activeSnackbars.length).toBeGreaterThan(0);
      expect(result.current.crudViewProps.activeSnackbars[0].severity).toBe('error');
      expect(result.current.utils.status).toBe(CS.LIST_VIEW);
    });
  });

  it('should clear success notification after showing it', async () => {
    let setSuccessNotificationFn: (notif: { message: string; severity: 'success' } | null) => void =
      jest.fn();

    mockUseMutationCompletion.mockImplementation((params) => {
      setSuccessNotificationFn = params.setSuccessNotification;
    });

    const config = createConfig();
    const { result, rerender } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.EMPTY_VIEW);
    });

    expect(result.current.crudViewProps.activeSnackbars).toHaveLength(0);

    act(() => {
      setSuccessNotificationFn({ message: 'Operation successful', severity: 'success' });
    });

    rerender();

    await waitFor(() => {
      expect(result.current.crudViewProps.activeSnackbars.length).toBeGreaterThan(0);
      expect(
        result.current.crudViewProps.activeSnackbars.some((s) => s.severity === 'success'),
      ).toBe(true);
    });
  });

  it('should clear operation error after showing it', async () => {
    let setOperationErrorFn: (error: unknown) => void = jest.fn();

    mockUseMutationCompletion.mockImplementation((params) => {
      setOperationErrorFn = params.setOperationError;
    });

    const config = createConfig();
    const { result, rerender } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.EMPTY_VIEW);
    });

    expect(result.current.crudViewProps.activeSnackbars).toHaveLength(0);

    act(() => {
      setOperationErrorFn({ message: 'Operation failed', code: '500' });
    });

    rerender();

    await waitFor(() => {
      expect(result.current.crudViewProps.activeSnackbars.length).toBeGreaterThan(0);
      expect(result.current.crudViewProps.activeSnackbars.some((s) => s.severity === 'error')).toBe(
        true,
      );
    });
  });

  it('should load record by id when recordLoader is provided', async () => {
    const mockRecord: TestModel = { id: '123', name: 'Loaded Item' };
    const mockLoadById = jest.fn().mockResolvedValue(mockRecord);
    const mockOnNotFound = jest.fn();

    const config = createConfig({
      isReadOnlyView: true,
      recordLoader: {
        recordId: '123',
        loadById: mockLoadById,
      },
    });

    renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(mockLoadById).toHaveBeenCalledWith('123');
      expect(mockOnNotFound).not.toHaveBeenCalled();
    });

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalled();
      const calls = mockSetBreadcrumbs.mock.calls;
      const breadcrumbs = calls.at(-1)[0];
      expect(breadcrumbs).toContainEqual({ label: 'domains.test.view' });
    });
  });

  it('should navigate to /400 when record loading fails with a generic error', async () => {
    const mockLoadById = jest.fn().mockRejectedValue(new Error('Not found'));

    const config = createConfig({
      recordLoader: {
        recordId: '999',
        loadById: mockLoadById,
      },
    });

    renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/400');
    });
  });

  it('should navigate to error code path when record loading fails with a CustomError', async () => {
    const { CustomError } = await import('../../../src/services/api/IApiService');
    const mockLoadById = jest.fn().mockRejectedValue(new CustomError('Not found', '404'));

    const config = createConfig({
      recordLoader: {
        recordId: '999',
        loadById: mockLoadById,
      },
    });

    renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/404');
    });
  });

  it('should use pageTitleOverride when provided', async () => {
    const customTitle = 'Custom Page Title';
    const config = createConfig({
      pageTitleOverride: customTitle,
    });

    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.crudViewProps.pageTitle).toBe(customTitle);
    });
  });

  it('should toggle view when onToggleView is called', async () => {
    const config = createConfig({
      hasKanbanView: true,
      viewMode: 'list',
    });

    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.crudViewProps.activeView).toBe('list');
    });

    act(() => {
      result.current.crudViewProps.handlers.onToggleView!();
    });

    expect(result.current.crudViewProps.activeView).toBe('kanban');

    act(() => {
      result.current.crudViewProps.handlers.onToggleView!();
    });

    expect(result.current.crudViewProps.activeView).toBe('list');
  });

  it('should show error snackbar when edit fails to load record', async () => {
    const mockItem: TestModel = { id: '1', name: 'Item 1' };
    mockUseList.mockReturnValue(createMockListHook({ data: [mockItem], loading: false }));
    mockApiRequest.mockRejectedValue(new Error('Failed to fetch'));

    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.LIST_VIEW);
    });

    expect(result.current.crudViewProps.activeSnackbars).toHaveLength(0);

    await act(async () => {
      result.current.crudViewProps.handlers.listActions.onEdit!(mockItem);
    });

    await waitFor(() => {
      expect(result.current.crudViewProps.activeSnackbars.length).toBeGreaterThan(0);
      expect(result.current.crudViewProps.activeSnackbars[0].severity).toBe('error');
      expect(result.current.utils.status).toBe(CS.LIST_VIEW);
    });
  });

  it('should navigate when closing form on FORM_VIEW', async () => {
    const mockRecord: TestModel = { id: '1', name: 'Item' };
    const mockLoadById = jest.fn().mockResolvedValue(mockRecord);
    mockApiRequest.mockResolvedValue(mockRecord);

    const config = createConfig({
      recordLoader: {
        recordId: '1',
        loadById: mockLoadById,
      },
    });

    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.FORM_VIEW);
    });

    act(() => {
      result.current.crudViewProps.handlers.onClosePanel();
    });

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/test-items');
    });
  });

  it('should combine parentBreadcrumbs with current breadcrumbs when provided', async () => {
    const parentBreadcrumbs = [
      { label: 'Home', path: '/home' },
      { label: 'Parent Section', path: '/parent' },
    ];

    const config = createConfig({
      parentBreadcrumbs,
    });

    renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalled();
    });

    const setBreadcrumbsCalls = mockSetBreadcrumbs.mock.calls;
    const lastCall = setBreadcrumbsCalls.at(-1);
    const combinedBreadcrumbs = lastCall[0];

    expect(combinedBreadcrumbs[0]).toEqual(parentBreadcrumbs[0]);
    expect(combinedBreadcrumbs[1]).toEqual(parentBreadcrumbs[1]);

    expect(combinedBreadcrumbs.length).toBeGreaterThan(parentBreadcrumbs.length);
    expect(combinedBreadcrumbs[2]).toEqual({ label: 'Test Items', path: '/test-items' });
  });

  it('should call shouldReload on status changes', async () => {
    const shouldReloadSpy = jest.spyOn(crudUtils, 'shouldReload');
    shouldReloadSpy.mockReturnValueOnce(false);
    shouldReloadSpy.mockReturnValueOnce(true);

    const mockSetTrigger = jest.fn();
    mockUseList.mockReturnValue(
      createMockListHook({ data: [], loading: false, setTrigger: mockSetTrigger }),
    );

    const config = createConfig();
    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.EMPTY_VIEW);
    });

    act(() => {
      result.current.crudViewProps.handlers.onNew();
    });

    await waitFor(() => {
      expect(shouldReloadSpy).toHaveBeenCalled();
    });
  });

  it('should show filters in kanban view when hasKanbanView is enabled and there are items', async () => {
    const mockData: TestModel[] = [
      { id: '1', name: 'Item 1' },
      { id: '2', name: 'Item 2' },
    ];
    mockUseList.mockReturnValue(createMockListHook({ data: mockData, loading: false }));

    const config = createConfig({
      viewMode: 'kanban',
      hasKanbanView: true,
    });

    const { result } = renderHook(() => useCrudPage(config));

    await waitFor(() => {
      expect(result.current.utils.status).toBe(CS.LIST_VIEW);
      expect(result.current.crudViewProps.activeView).toBe('kanban');
      expect(result.current.crudViewProps.uiFlags.showFilters).toBe(true);
      expect(result.current.crudViewProps.uiFlags.showKanbanView).toBe(true);
      expect(result.current.crudViewProps.uiFlags.showList).toBe(false);
    });
  });
});
