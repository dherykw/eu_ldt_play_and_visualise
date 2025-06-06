import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import DataSources from '../../../../../src/pages/DataSources/DataSources';
import { BreadcrumbProvider } from '../../../../../src/context/BreadcrumbContext';
import useList from '../../../../../src/hooks/useList';
import useMutate from '../../../../../src/hooks/useMutate';
import { DataSourceModel } from '../../../../../src/models/datasources.model';
import { BREADCRUMBS } from '../../../../../src/config/routes.const';
import { getInitialState, CRUD_STATE as CS } from '../../../../../src/hooks/crudReducer';

const DATASOURCES_HOME_TITLE = 'domains.datasources.home';
const DATASOURCES_CREATE_TITLE = 'domains.datasources.create';
const DATASOURCES_EDIT_TITLE = 'domains.datasources.edit';

jest.mock('../../../../../src/hooks/useList');
jest.mock('../../../../../src/hooks/useMutate');
jest.mock('../../../../../src/components/PVSnackbar/PVSnackbar', () => ({
  __esModule: true,
  default: function MockPVSnackbar({ message }: { message: string }) {
    return <div>{message}</div>;
  },
}));

jest.mock('../../../../../src/hooks/crudReducer', () => {
  const originalModule = jest.requireActual('../../../../../src/hooks/crudReducer');
  return {
    ...originalModule,
    getInitialState: jest.fn(),
  };
});

const mockSetBreadcrumbs = jest.fn();

jest.mock('../../../../../src/context/BreadcrumbContext', () => {
  const actual = jest.requireActual('../../../../../src/context/BreadcrumbContext');
  return {
    ...actual,
    useBreadcrumb: () => ({
      setBreadcrumbs: mockSetBreadcrumbs,
    }),
  };
});

describe('DataSources component', () => {
  beforeEach(() => {
    mockSetBreadcrumbs.mockClear();
    jest.spyOn(Date, 'now').mockReturnValue(1678886400000);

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
      isLoadingList: initialStatus === CS.LOADING,
      isMutating: false,
    }));
  });

  afterEach(() => {
    jest.restoreAllMocks(); // Restore all mocks after each test
  });

  it('should render without crashing', () => {
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    expect(screen.getByText(BREADCRUMBS.DATASOURCES.label)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
    const createButtons = screen.getAllByRole('button', { name: DATASOURCES_CREATE_TITLE });
    expect(createButtons.length).toStrictEqual(2);
    createButtons.forEach((button) => {
      expect(button).toBeEnabled();
    });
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
      isLoadingList: true,
      isMutating: false,
    });
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    expect(mockSetBreadcrumbs).toHaveBeenCalledTimes(1);
    expect(mockSetBreadcrumbs).toHaveBeenCalledWith([BREADCRUMBS.DATASOURCES]);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
    expect(screen.getByRole('button', { name: DATASOURCES_CREATE_TITLE })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: DATASOURCES_CREATE_TITLE })).toBeDisabled();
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
      isLoadingList: false,
      isMutating: false,
    });

    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );

    expect(screen.getByText('domains.datasources.no_data')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
    const createButtons = screen.getAllByRole('button', { name: DATASOURCES_CREATE_TITLE });
    expect(createButtons.length).toStrictEqual(2);
    createButtons.forEach((button) => {
      expect(button).toBeEnabled();
    });
  });

  it('should toggle filters when the filter button is clicked', async () => {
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
      isLoadingList: false,
      isMutating: false,
    });

    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
    const filterButton = screen.getByRole('button', { name: 'toggle filters' });
    fireEvent.click(filterButton);
    const filterSection = screen.getByTestId('filters-container');
    expect(filterSection).toBeInTheDocument();
    fireEvent.click(filterButton);
    expect(screen.queryByTestId('filters-container')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: DATASOURCES_CREATE_TITLE })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: DATASOURCES_CREATE_TITLE })).not.toBeDisabled();
  });

  it('should render the filter section when showFilters is true', () => {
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
      isLoadingList: false,
      isMutating: false,
    });

    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
    const filterButton = screen.getByRole('button', { name: 'toggle filters' });
    fireEvent.click(filterButton);
    const filterSection = screen.getByTestId('filters-container');
    expect(filterSection).toBeInTheDocument();
    expect(screen.getByRole('button', { name: DATASOURCES_CREATE_TITLE })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: DATASOURCES_CREATE_TITLE })).not.toBeDisabled();
  });

  it('should not render the filter section when showFilters is false', () => {
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: [{ id: '1', name: 'Test Data Source' }],
      isLoadingList: false,
      isMutating: false,
    });
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    expect(screen.queryByText('dataSources.filters.title')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
  });

  it('should render an article with the class main-page-article', () => {
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    const article = screen.getByTestId('main-page-article');
    expect(article).toBeInTheDocument();
    expect(article).toHaveClass('main-page-article');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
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
      isLoadingList: false,
      isMutating: false,
    });
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );

    expect(screen.getByText('Source 1')).toBeInTheDocument();
    expect(screen.getByText('Source 2')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
    expect(screen.getByRole('button', { name: DATASOURCES_CREATE_TITLE })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: DATASOURCES_CREATE_TITLE })).not.toBeDisabled();
  });

  it('should render all data-testid elements', () => {
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );

    expect(screen.getByTestId('datasources-container')).toBeInTheDocument();
    expect(screen.getByTestId('main-page-article')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
  });

  it('should display the error message when useList returns an error', async () => {
    const mockError = { code: '500', message: 'domains.datasources.load_error' };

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
      listError: mockError, // Ensure this is the same stable mockError object
      opError: null,
      isLoadingList: false,
      isMutating: false,
    });

    await act(async () => {
      render(
        <BreadcrumbProvider>
          <DataSources />
        </BreadcrumbProvider>,
      );
    });

    await waitFor(() => {
      expect(screen.getByText('domains.datasources.load_error')).toBeInTheDocument();
    });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
    expect(screen.getByRole('button', { name: DATASOURCES_CREATE_TITLE })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: DATASOURCES_CREATE_TITLE })).not.toBeDisabled();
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
      render(
        <BreadcrumbProvider>
          <DataSources />
        </BreadcrumbProvider>,
      );
    });

    expect(mockCreate).toHaveBeenCalledWith({ name: 'New Source' });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
  });

  it('should handle data source removal', async () => {
    const mockRemove = jest.fn();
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
      remove: mockRemove,
      loading: false,
      error: null,
    });

    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.LIST_VIEW,
      items: testData,
      isLoadingList: false,
      isMutating: false,
    });
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );

    // Open the actions menu for the record
    const moreButton = screen.getByLabelText('more');
    fireEvent.click(moreButton);

    // Click the delete menu item
    const deleteMenuItem = screen.getByText('Delete');
    await act(async () => {
      fireEvent.click(deleteMenuItem);
    });

    // Expect the confirmation dialog to appear
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
    expect(screen.getByText('delete.title')).toBeInTheDocument();
    expect(screen.getByText('delete.body')).toBeInTheDocument();
    // Assert that the DataList is still visible in the background
    expect(screen.getByText('Source to Delete')).toBeInTheDocument();

    // Click the confirm button in the dialog
    const confirmButton = screen.getByText('delete.buttons.confirm');
    await act(async () => {
      fireEvent.click(confirmButton);
    });

    // Expect the remove function to have been called
    expect(mockRemove).toHaveBeenCalledTimes(1);
    expect(mockRemove).toHaveBeenCalledWith('test-id-1');

    expect(screen.queryByTestId('datasources-delete-dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
  });

  it('should render FORM_CREATE state with correct h1', async () => {
    (getInitialState as jest.Mock).mockReturnValueOnce({
      status: CS.FORM_NEW,
      items: [],
      isLoadingList: false,
      isMutating: false,
    });
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_CREATE_TITLE);
    });
  });

  it('should render FORM_EDIT state with correct h1', async () => {
    (getInitialState as jest.Mock).mockReturnValueOnce({
      status: CS.FORM_EDIT,
      items: [],
      current: { id: '1', name: 'Test' },
      isLoadingList: false,
      isMutating: false,
    });
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_EDIT_TITLE);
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
      isLoadingList: false,
      isMutating: false,
    });
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
  });

  it('should render DELETING state with correct h1', () => {
    (useMutate as jest.Mock).mockReturnValue({
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      loading: true, // Simulate deleting in progress
      error: null,
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.DELETING,
      items: [],
      isLoadingList: false,
      isMutating: true,
    });
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
  });

  it('should render SAVING_EDIT state with correct h1 and show DataList', () => {
    (useMutate as jest.Mock).mockReturnValue({
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      loading: true, // Simulate saving in progress
      error: null,
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.SAVING_EDIT,
      items: [{ id: 'test-saving-edit-id', name: 'Saving Edit Source' }],
      isLoadingList: false,
      isMutating: true,
    });
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
  });

  it('should render DELETE_ERROR state with correct h1', () => {
    (useMutate as jest.Mock).mockReturnValue({
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      loading: false,
      error: { code: '500', message: 'Failed to delete' },
    });
    (getInitialState as jest.Mock).mockReturnValue({
      status: CS.DEL_ERROR,
      items: [],
      opError: { code: '500', message: 'Failed to delete' },
      isLoadingList: false,
      isMutating: false,
    });
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
  });
});
