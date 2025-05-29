import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import DataSources from '../../../../../src/pages/DataSources/DataSources';
import { BreadcrumbProvider } from '../../../../../src/context/BreadcrumbContext';
import useList from '../../../../../src/hooks/useList';
import useMutate from '../../../../../src/hooks/useMutate';
import { DataSourceModel } from '../../../../../src/models/datasources.model';
import { BREADCRUMBS } from '../../../../../src/config/routes.const';
import LOCAL_STATES_BASE from '../../../../../src/config/localstates.const';

const DATASOURCES_HOME_TITLE = 'domains.datasources.home';
const DATASOURCES_CREATE_TITLE = 'domains.datasources.create';
const DATASOURCES_EDIT_TITLE = 'domains.datasources.edit';

jest.mock('../../../../../src/hooks/useList');
jest.mock('../../../../../src/hooks/useMutate');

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
  });

  it('should render without crashing', () => {
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    expect(screen.getByText(BREADCRUMBS.DATASOURCES.label)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
  });

  it('should call setBreadcrumbs with the correct crumbs on mount', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: true, // Simulate loading to prevent useEffect from changing localState
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    expect(mockSetBreadcrumbs).toHaveBeenCalledTimes(1);
    expect(mockSetBreadcrumbs).toHaveBeenCalledWith([BREADCRUMBS.DATASOURCES]);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
  });

  it('should render EMPTY_VIEW state', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });

    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.EMPTY_VIEW} />
      </BreadcrumbProvider>,
    );

    expect(screen.getByText('domains.datasources.no_data')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
  });

  it('should toggle filters when the filter button is clicked', async () => {
    (useList as jest.Mock).mockReturnValue({
      data: [{ id: '1', name: 'Test Data Source' }],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });

    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.LIST_VIEW} />
      </BreadcrumbProvider>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
    const filterButton = screen.getByRole('button', { name: 'toggle filters' });
    fireEvent.click(filterButton);
    const filterSection = screen.getByTestId('filters-container');
    expect(filterSection).toBeInTheDocument();
    fireEvent.click(filterButton);
    expect(screen.queryByTestId('filters-container')).not.toBeInTheDocument();
  });

  it('should render the filter section when showFilters is true', () => {
    (useList as jest.Mock).mockReturnValue({
      data: [{ id: '1', name: 'Test Data Source' }],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });

    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.LIST_VIEW} />
      </BreadcrumbProvider>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
    const filterButton = screen.getByRole('button', { name: 'toggle filters' });
    fireEvent.click(filterButton);
    const filterSection = screen.getByTestId('filters-container');
    expect(filterSection).toBeInTheDocument();
  });

  it('should not render the filter section when showFilters is false', () => {
    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.LIST_VIEW} />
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

    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.REQUEST_LOAD} />
      </BreadcrumbProvider>,
    );

    expect(screen.getByText('Source 1')).toBeInTheDocument();
    expect(screen.getByText('Source 2')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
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

  it('should display the error message when useList returns an error', () => {
    const mockError = { code: '500', message: 'Failed to fetch data' };
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: false,
      error: mockError,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });

    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.LIST_VIEW} />
      </BreadcrumbProvider>,
    );

    expect(screen.getByText(new RegExp(mockError.message))).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
  });

  it('should not call create if currentRecord is undefined when localState is SAVING_CREATE', async () => {
    const mockCreate = jest.fn();
    (useMutate as jest.Mock).mockReturnValue({
      create: mockCreate,
      update: jest.fn(),
      remove: jest.fn(),
      loading: false,
      error: null,
    });

    render(
      <BreadcrumbProvider>
        {/* Start in SAVING_CREATE state with currentRecord undefined */}
        <DataSources defaultState={LOCAL_STATES_BASE.SAVING_CREATE} />
      </BreadcrumbProvider>,
    );

    // Wait for any potential async operations to complete
    await act(async () => {
      // No action needed, just waiting for effects to run
    });

    // Assert that the create function was not called
    expect(mockCreate).not.toHaveBeenCalled();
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

    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.LIST_VIEW} />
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
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: true, // Simulate loading to prevent useEffect from changing localState
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.FORM_CREATE} />
      </BreadcrumbProvider>,
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_CREATE_TITLE);
    });
  });

  it('should render FORM_EDIT state with correct h1', async () => {
    (useList as jest.Mock).mockReturnValue({
      data: [],
      loading: true, // Simulate loading to prevent useEffect from changing localState
      error: null,
      getAll: jest.fn(),
      setTrigger: jest.fn(),
    });
    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.FORM_EDIT} />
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
    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.LOAD_ERROR} />
      </BreadcrumbProvider>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
  });

  it('should render CREATE_ERROR state with correct h1', () => {
    (useMutate as jest.Mock).mockReturnValue({
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      loading: false,
      error: { code: '500', message: 'Failed to create' },
    });
    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.CREATE_ERROR} />
      </BreadcrumbProvider>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
  });

  it('should render EDIT_ERROR state with correct h1', () => {
    (useMutate as jest.Mock).mockReturnValue({
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      loading: false,
      error: { code: '500', message: 'Failed to edit' },
    });
    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.EDIT_ERROR} />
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
    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.DELETING} />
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
    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.DELETE_ERROR} />
      </BreadcrumbProvider>,
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(DATASOURCES_HOME_TITLE);
  });
});
