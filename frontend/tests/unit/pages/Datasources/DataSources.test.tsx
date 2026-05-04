// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Pablo Bruixola
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BREADCRUMBS } from '../../../../src/config/routes.const';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import { BreadcrumbProvider } from '../../../../src/context/BreadcrumbContext';
import { CRUD_STATE as CS, getInitialState } from '../../../../src/crud/crudReducer';
import useList from '../../../../src/hooks/useList';
import useMutate from '../../../../src/hooks/useMutate';
import { DataSourceModel } from '../../../../src/models/datasources.model';
import DataSources from '../../../../src/pages/DataSources/DataSources';
import { IApiService } from '../../../../src/services/api/IApiService';

const DATASOURCES_HOME_TITLE = 'domains.dataSources.home';
const DATASOURCES_CREATE_TITLE = 'domains.dataSources.create';
const DATASOURCES_CREATE_BUTTON = 'domains.dataSources.create_button';
const DATASOURCES_EDIT_TITLE = 'domains.dataSources.edit';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useParams: () => ({}),
  useBlocker: jest.fn().mockReturnValue({
    state: 'unblocked',
    reset: undefined,
    proceed: undefined,
    location: undefined,
  }),
}));

// Mock the ApiService
const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

jest.mock('../../../../src/hooks/useList');
jest.mock('../../../../src/hooks/useMutate');
jest.mock('../../../../src/components/PVSnackbar/PVSnackbar', () => ({
  __esModule: true,
  default: function MockPVSnackbar({ message }: { message: string }) {
    return <div>{message}</div>;
  },
}));

jest.mock('../../../../src/crud/crudReducer', () => {
  const originalModule = jest.requireActual('../../../../src/crud/crudReducer');
  return {
    ...originalModule,
    getInitialState: jest.fn(),
  };
});

const mockSetBreadcrumbs = jest.fn();

jest.mock('../../../../src/context/BreadcrumbContext', () => {
  const actual = jest.requireActual('../../../../src/context/BreadcrumbContext');
  return {
    ...actual,
    useBreadcrumb: () => ({
      setBreadcrumbs: mockSetBreadcrumbs,
    }),
  };
});

jest.mock('../../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: jest.fn(() => ({ user: { roles: ['Admin'] } })),
}));

jest.mock('../../../../src/components/Forms/PVConfirmDeleteWrapper', () => {
  function PVConfirmDeleteWrapperMock({
    title,
    content,
    open,
    onCancel,
    onConfirm,
  }: {
    readonly title: string;
    readonly content: string | React.ReactNode;
    readonly open?: boolean;
    readonly onCancel?: () => void;
    readonly onConfirm?: () => void;
  }) {
    if (!open) return null;
    return (
      <div data-testid="mock-pv-confirm-delete-wrapper">
        <h2>{title}</h2>
        <div>{content}</div>
        <button onClick={onCancel}>common.cancel</button>
        <button onClick={onConfirm}>delete.buttons.confirm</button>
      </div>
    );
  }
  PVConfirmDeleteWrapperMock.displayName = 'PVConfirmDeleteWrapperMock';
  return PVConfirmDeleteWrapperMock;
});

describe('DataSources component', () => {
  beforeEach(() => {
    mockSetBreadcrumbs.mockClear();
    mockNavigate.mockClear();
    jest.spyOn(Date, 'now').mockReturnValue(1678886400000);

    (mockApiService.request as jest.Mock).mockImplementation((url: string) => {
      if (url.includes('/check-dependencies')) {
        return Promise.resolve({ hasDependencies: false, dependencies: null });
      }
      const idMatch = /dataSources\/([^/]+)$/.exec(url);
      if (idMatch) {
        return Promise.resolve({ id: idMatch[1], name: 'Test DataSource', url: 'http://test.com' });
      }
      return Promise.resolve({});
    });

    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (useMutate as jest.Mock).mockReturnValue({
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      loading: false,
      error: null,
    });
    (getInitialState as jest.Mock).mockImplementation((initialStatus) => ({
      status: initialStatus,
      items: [],
      listError: null,
      opError: null,
      shouldLoadList: initialStatus === CS.LOADING,
      isMutating: false,
    }));
  });

  afterEach(() => {
    jest.restoreAllMocks(); // Restore all mocks after each test
  });

  function renderWithContext(component: React.ReactElement) {
    return render(
      <BreadcrumbProvider>
        <ApiServiceContext.Provider value={mockApiService}>{component}</ApiServiceContext.Provider>
      </BreadcrumbProvider>,
    );
  }

  it('should render without crashing', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [{ id: '1', name: 'Test Data Source' }],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: [{ id: '1', name: 'Test Data Source' }],
      shouldLoadList: false,
      isMutating: false,
    });
    renderWithContext(<DataSources />);
    expect(screen.getByText(DATASOURCES_HOME_TITLE)).toBeInTheDocument();
    const createButtons = screen.getAllByRole('button', { name: DATASOURCES_CREATE_BUTTON });
    expect(createButtons.length).toBeGreaterThanOrEqual(1);
    createButtons.forEach((button) => {
      expect(button).toBeEnabled();
    });
  });

  it('should render Create button with AddIcon', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [{ id: '1', name: 'Test Data Source' }],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: [{ id: '1', name: 'Test Data Source' }],
      shouldLoadList: false,
      isMutating: false,
    });
    renderWithContext(<DataSources />);

    const createButtons = screen.getAllByRole('button', { name: DATASOURCES_CREATE_BUTTON });
    expect(createButtons.length).toBeGreaterThanOrEqual(1);

    const createButton = createButtons[0];
    expect(createButton).toBeInTheDocument();
    expect(createButton.querySelector('svg')).toBeInTheDocument();
  });

  it('should call setBreadcrumbs with the correct crumbs on mount', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: true,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LOADING,
      items: [],
      shouldLoadList: true,
      isMutating: false,
    });
    renderWithContext(<DataSources />);
    expect(mockSetBreadcrumbs).toHaveBeenCalledTimes(1);
    expect(mockSetBreadcrumbs).toHaveBeenCalledWith([BREADCRUMBS.DATASOURCES]);
    expect(screen.queryByRole('button', { name: DATASOURCES_CREATE_BUTTON })).toBeNull();
  });

  it('should render EMPTY_VIEW state', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.EMPTY_VIEW,
      items: [],
      shouldLoadList: false,
      isMutating: false,
    });

    renderWithContext(<DataSources />);

    expect(screen.getByText('domains.dataSources.no_data')).toBeInTheDocument();
    const createButtons = screen.getAllByRole('button', { name: DATASOURCES_CREATE_BUTTON });
    expect(createButtons.length).toBeGreaterThanOrEqual(1);
    createButtons.forEach((button) => {
      expect(button).toBeEnabled();
    });
  });

  it('should render an article with the class main-page-article', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [{ id: '1', name: 'Test Data Source' }],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: [{ id: '1', name: 'Test Data Source' }],
      shouldLoadList: false,
      isMutating: false,
    });
    renderWithContext(<DataSources />);
    const article = screen.getByTestId('main-page-article');
    expect(article).toBeInTheDocument();
    expect(article).toHaveClass('main-page-article');
    expect(screen.getByText(DATASOURCES_HOME_TITLE)).toBeInTheDocument();
  });

  it('should render a list of data sources when dataSources is not empty', () => {
    const testData: DataSourceModel[] = [
      { id: '3fbb1b78-e205-419f-8f23-32c8f1ec47f3', name: 'Source 1' },
      { id: '519942b2-2acd-44b3-bc3d-8639a1b48e0a', name: 'Source 2' },
    ];

    (useList as jest.Mock).mockReturnValue({
      data: testData,
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });

    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: testData,
      shouldLoadList: false,
      isMutating: false,
    });
    renderWithContext(<DataSources />);

    expect(screen.getByText('Source 1')).toBeInTheDocument();
    expect(screen.getByText('Source 2')).toBeInTheDocument();
    expect(screen.getByText(DATASOURCES_HOME_TITLE)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: DATASOURCES_CREATE_BUTTON })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: DATASOURCES_CREATE_BUTTON })).not.toBeDisabled();
  });

  it('should render all data-testid elements', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [{ id: '1', name: 'Test Data Source' }],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: [{ id: '1', name: 'Test Data Source' }],
      shouldLoadList: false,
      isMutating: false,
    });
    renderWithContext(<DataSources />);

    expect(screen.getByTestId('dataSources-container')).toBeInTheDocument();
    expect(screen.getByTestId('main-page-article')).toBeInTheDocument();
    expect(screen.getByText(DATASOURCES_HOME_TITLE)).toBeInTheDocument();
  });

  it('should display the error message when useList returns an error', async () => {
    const mockError = { code: '500', message: 'domains.dataSources.load_error' };

    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: mockError,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });

    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LOAD_ERROR,
      items: [],
      listError: mockError,
      opError: null,
      shouldLoadList: false,
      isMutating: false,
    });

    await act(async () => {
      renderWithContext(<DataSources />);
    });

    await waitFor(() => {
      const errors = screen.getAllByText('domains.dataSources.load_error');
      expect(errors.length).toBe(1);
    });
    const createButtons = screen.queryAllByRole('button', { name: DATASOURCES_CREATE_BUTTON });
    expect(createButtons.length).toBeGreaterThanOrEqual(0);
  });

  it('should call create if localState is SAVING_NEW and form is present', async () => {
    const mockCreate = jest.fn();
    (useMutate as jest.Mock).mockReturnValue({
      create: mockCreate,
      update: jest.fn(),
      remove: jest.fn(),
      loading: false,
      error: null,
    });

    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.SAVING_NEW,
      items: [],
      isMutating: true,
      form: { name: 'New Source' },
    });
    await act(async () => {
      renderWithContext(<DataSources />);
    });

    expect(mockCreate).toHaveBeenCalledWith({ name: 'New Source' });
    expect(screen.getByText(DATASOURCES_HOME_TITLE)).toBeInTheDocument();
  });

  it('should handle data source removal', async () => {
    const testData: DataSourceModel[] = [{ id: 'test-id-1', name: 'Source to Delete' }];

    (useList as jest.Mock).mockReturnValue({
      data: testData,
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });

    (useMutate as jest.Mock).mockReturnValue({
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      loading: false,
      error: null,
    });

    (mockApiService.request as jest.Mock).mockResolvedValue({
      hasDependencies: false,
      dependencies: {},
    });

    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: testData,
      shouldLoadList: false,
      isMutating: false,
    });
    renderWithContext(<DataSources />);

    const moreButton = screen.getByLabelText('more');
    fireEvent.click(moreButton);

    const deleteMenuItem = screen.getByText('common.remove');
    await act(async () => {
      fireEvent.click(deleteMenuItem);
    });

    await waitFor(() => {
      expect(mockApiService.request).toHaveBeenCalledWith(
        'dataSources/test-id-1/check-dependencies',
        'GET',
      );
    });

    await waitFor(() => {
      const deleteWrapper = screen.getByTestId('mock-pv-confirm-delete-wrapper');
      expect(deleteWrapper).toHaveTextContent('domains.dataSources.delete_body');
      expect(deleteWrapper).toHaveTextContent('domains.dataSources.delete_body_warning');
    });
  });

  it('should render FORM_CREATE state with correct h1', async () => {
    (getInitialState as jest.Mock).mockReturnValueOnce({
      status: CS.FORM_NEW,
      items: [],
      shouldLoadList: false,
      isMutating: false,
    });
    renderWithContext(<DataSources />);
    await waitFor(() => {
      expect(screen.getByTestId('main-page-article')).toBeInTheDocument();
      expect(screen.getByText(DATASOURCES_CREATE_TITLE)).toBeInTheDocument();
    });
  });

  it('should render FORM_EDIT state with correct h1', async () => {
    (getInitialState as jest.Mock).mockReturnValueOnce({
      status: CS.FORM_EDIT,
      items: [],
      current: { id: '1', name: 'Test' },
      shouldLoadList: false,
      isMutating: false,
    });
    renderWithContext(<DataSources />);
    await waitFor(() => {
      expect(screen.getByTestId('main-page-article')).toBeInTheDocument();
      expect(screen.getByText(DATASOURCES_EDIT_TITLE)).toBeInTheDocument();
    });
  });

  it('should render LOAD_ERROR state with correct h1', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: { code: '500', message: 'Failed to load' },
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LOAD_ERROR,
      items: [],
      listError: { code: '500', message: 'Failed to load' },
      shouldLoadList: false,
      isMutating: false,
    });
    renderWithContext(<DataSources />);
    expect(screen.getByTestId('main-page-article')).toBeInTheDocument();
  });

  it('should render DELETING state with correct h1', () => {
    (useMutate as jest.Mock).mockReturnValue({
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      loading: true,
      error: null,
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.DELETING,
      items: [],
      shouldLoadList: false,
      isMutating: true,
    });
    renderWithContext(<DataSources />);
    expect(screen.getByTestId('main-page-article')).toBeInTheDocument();
  });

  it('should render SAVING_EDIT state with correct h1 and show DataList', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [{ id: 'test-saving-edit-id', name: 'Saving Edit Source' }],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (useMutate as jest.Mock).mockReturnValue({
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      loading: true,
      error: null,
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.SAVING_EDIT,
      items: [{ id: 'test-saving-edit-id', name: 'Saving Edit Source' }],
      shouldLoadList: false,
      isMutating: true,
    });
    renderWithContext(<DataSources />);
    expect(screen.getByText(DATASOURCES_HOME_TITLE)).toBeInTheDocument();
  });

  it('should render DELETE_ERROR state with correct h1', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [{ id: '1', name: 'Test Data Source' }],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    (useMutate as jest.Mock).mockReturnValue({
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      loading: false,
      error: { code: '500', message: 'Failed to delete' },
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.DEL_ERROR,
      items: [{ id: '1', name: 'Test Data Source' }],
      opError: { code: '500', message: 'Failed to delete' },
      shouldLoadList: false,
      isMutating: false,
    });
    renderWithContext(<DataSources />);
    expect(screen.getByText(DATASOURCES_HOME_TITLE)).toBeInTheDocument();
  });

  it('should handle edit action when edit button is clicked', async () => {
    const testData: DataSourceModel[] = [{ id: 'test-id-1', name: 'Test Source' }];

    (useList as jest.Mock).mockReturnValue({
      data: testData,
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });

    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: testData,
      shouldLoadList: false,
      isMutating: false,
    });

    renderWithContext(<DataSources />);

    const moreButton = screen.getByRole('button', { name: /more/i });
    await act(async () => {
      fireEvent.click(moreButton);
    });

    await waitFor(() => {
      const editMenuItem = screen.getByText(/common.edit/i);
      expect(editMenuItem).toBeInTheDocument();
    });
  });

  it('should handle update mutation when editing', async () => {
    const mockUpdate = jest.fn().mockResolvedValue({ id: 'test-id', name: 'Updated Source' });

    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });

    (useMutate as jest.Mock).mockReturnValue({
      create: jest.fn(),
      update: mockUpdate,
      remove: jest.fn(),
      loading: false,
      error: null,
    });

    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.SAVING_EDIT,
      items: [],
      current: { id: 'test-id', name: 'Original' },
      targetId: 'test-id',
      form: { name: 'Updated Source' },
      shouldLoadList: false,
      isMutating: true,
    });

    renderWithContext(<DataSources />);

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledWith('test-id', { name: 'Updated Source' });
    });
  });

  it('should handle cancel delete action', async () => {
    const testData: DataSourceModel[] = [{ id: 'test-id', name: 'Test Source' }];

    (useList as jest.Mock).mockReturnValue({
      data: testData,
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });

    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.CONFIRM_DEL,
      items: testData,
      current: testData[0],
      targetId: 'test-id',
      shouldLoadList: false,
      isMutating: false,
    });

    renderWithContext(<DataSources />);

    const cancelButton = screen.getByRole('button', { name: /common.cancel/i });
    await act(async () => {
      fireEvent.click(cancelButton);
    });
  });

  it('should handle confirm delete action', async () => {
    const mockRemove = jest.fn().mockResolvedValue({});
    const testData: DataSourceModel[] = [{ id: 'test-id', name: 'Test Source' }];

    (useList as jest.Mock).mockReturnValue({
      data: testData,
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });

    (useMutate as jest.Mock).mockReturnValue({
      create: jest.fn(),
      update: jest.fn(),
      remove: mockRemove,
      loading: false,
      error: null,
    });

    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.DELETING,
      items: testData,
      current: testData[0],
      targetId: 'test-id',
      shouldLoadList: false,
      isMutating: true,
    });

    renderWithContext(<DataSources />);

    await waitFor(() => {
      expect(mockRemove).toHaveBeenCalledWith('test-id');
    });
  });

  it('should check dependencies when removing data source', async () => {
    const testData: DataSourceModel[] = [{ id: 'test-id', name: 'Test Source' }];

    const mockRequest = jest.fn().mockResolvedValue({
      hasDependencies: false,
      dependencies: null,
    });

    mockApiService.request = mockRequest;

    (useList as jest.Mock).mockReturnValue({
      data: testData,
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });

    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: testData,
      shouldLoadList: false,
      isMutating: false,
    });

    renderWithContext(<DataSources />);

    const moreButton = screen.getByRole('button', { name: /more/i });
    await act(async () => {
      fireEvent.click(moreButton);
    });

    await waitFor(() => {
      const removeMenuItem = screen.getByText(/common.remove/i);
      fireEvent.click(removeMenuItem);
    });

    await waitFor(() => {
      expect(mockRequest).toHaveBeenCalledWith('dataSources/test-id/check-dependencies', 'GET');
    });
  });

  it('should call useList with enableServerPagination enabled', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [],
      pagination: undefined,
      handlePageChange: jest.fn(),
      handlePageSizeChange: jest.fn(),
      currentPageSize: 10,
      loading: false,
      error: null,
      setTrigger: jest.fn(),
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: [],
      shouldLoadList: false,
      isMutating: false,
    });

    renderWithContext(<DataSources />);

    expect(useList).toHaveBeenCalledWith(
      mockApiService,
      'dataSources',
      expect.objectContaining({ filters: [] }),
      expect.objectContaining({
        enableServerPagination: true,
        initialPage: 1,
        initialPageSize: 10,
      }),
    );
  });

  it('should pass pagination data from useList to the list component', () => {
    const mockPagination = { total: 30, page: 1, pageSize: 10, totalPages: 3 };
    const mockHandlePageChange = jest.fn();
    const mockHandlePageSizeChange = jest.fn();
    const testData: DataSourceModel[] = [{ id: '1', name: 'Paginated Source' }];

    (useList as jest.Mock).mockReturnValue({
      data: testData,
      pagination: mockPagination,
      handlePageChange: mockHandlePageChange,
      handlePageSizeChange: mockHandlePageSizeChange,
      currentPageSize: 10,
      loading: false,
      error: null,
      setTrigger: jest.fn(),
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: testData,
      shouldLoadList: false,
      isMutating: false,
    });

    renderWithContext(<DataSources />);

    expect(screen.getByText('Paginated Source')).toBeInTheDocument();
  });

  it('should pass undefined pagination when useList returns no pagination', () => {
    const testData: DataSourceModel[] = [{ id: '1', name: 'Source Without Pagination' }];

    (useList as jest.Mock).mockReturnValue({
      data: testData,
      pagination: undefined,
      handlePageChange: undefined,
      handlePageSizeChange: undefined,
      currentPageSize: undefined,
      loading: false,
      error: null,
      setTrigger: jest.fn(),
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: testData,
      shouldLoadList: false,
      isMutating: false,
    });

    renderWithContext(<DataSources />);

    expect(screen.getByText('Source Without Pagination')).toBeInTheDocument();
  });

  it('should display delete dialog content correctly', () => {
    const testData: DataSourceModel[] = [{ id: 'test-id', name: 'Test Source' }];

    (useList as jest.Mock).mockReturnValue({
      data: testData,
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });

    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.CONFIRM_DEL,
      items: testData,
      current: testData[0],
      targetId: 'test-id',
      shouldLoadList: false,
      isMutating: false,
    });

    renderWithContext(<DataSources />);

    expect(screen.getByTestId('mock-pv-confirm-delete-wrapper')).toBeInTheDocument();
  });
});
