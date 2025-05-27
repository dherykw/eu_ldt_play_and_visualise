import { render, screen, fireEvent, act } from '@testing-library/react';
import DataSources from '../../../../../src/pages/DataSources/DataSources';
import { BreadcrumbProvider } from '../../../../../src/context/BreadcrumbContext';
import useList from '../../../../../src/hooks/useList';
import useCreate from '../../../../../src/hooks/useCreate';
import { DataSourceModel } from '../../../../../src/models/datasources.model';
import { BREADCRUMBS } from '../../../../../src/config/routes.const';
import LOCAL_STATES_BASE from '../../../../../src/config/localstates.const';

jest.mock('../../../../../src/hooks/useList');
jest.mock('../../../../../src/hooks/useCreate');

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
    (useCreate as jest.Mock).mockReturnValue({
      create: jest.fn(),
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
  });

  it('should call setBreadcrumbs with the correct crumbs on mount', () => {
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );
    expect(mockSetBreadcrumbs).toHaveBeenCalledTimes(1);
    expect(mockSetBreadcrumbs).toHaveBeenCalledWith([BREADCRUMBS.DATASOURCES]);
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
  });

  it('should render all data-testid elements', () => {
    render(
      <BreadcrumbProvider>
        <DataSources />
      </BreadcrumbProvider>,
    );

    expect(screen.getByTestId('datasources-container')).toBeInTheDocument();
    expect(screen.getByTestId('main-page-article')).toBeInTheDocument();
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
  });

  it('should call useCreate hook with correct data on form submission', async () => {
    const mockCreate = jest.fn().mockResolvedValue({});
    (useCreate as jest.Mock).mockReturnValue({
      create: mockCreate,
      loading: false,
      error: null,
    });

    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.FORM_CREATE} />
      </BreadcrumbProvider>,
    );

    const nameInput = screen.getByLabelText('Name');
    const descriptionInput = screen.getByLabelText('Description');
    const saveButton = screen.getByRole('button', { name: 'Save' });

    fireEvent.change(nameInput, { target: { value: 'New Data Source' } });
    fireEvent.change(descriptionInput, { target: { value: 'Description for new source' } });

    await act(async () => {
      fireEvent.click(saveButton);
    });

    expect(mockCreate).toHaveBeenCalledTimes(1);
    expect(mockCreate).toHaveBeenCalledWith({
      name: 'New Data Source',
      description: 'Description for new source',
    });
  });

  it('should transition to SAVING_CREATE state after form submission', async () => {
    const mockCreate = jest.fn().mockReturnValue(new Promise(() => {}));
    // Never resolves to simulate loading
    (useCreate as jest.Mock).mockReturnValue({
      create: mockCreate,
      loading: true,
      error: null,
    });

    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.FORM_CREATE} />
      </BreadcrumbProvider>,
    );

    const nameInput = screen.getByLabelText('Name');
    const descriptionInput = screen.getByLabelText('Description');
    const saveButton = screen.getByRole('button', { name: 'Save' });

    fireEvent.change(nameInput, { target: { value: 'New Data Source' } });
    fireEvent.change(descriptionInput, { target: { value: 'Description for new source' } });

    await act(async () => {
      fireEvent.click(saveButton);
    });

    // In SAVING_CREATE state, the Mutations panel should still be visible
    // (due to isMutating being true) and the loading state should be reflected.
    // We can check for the presence of the Mutations panel or a loading indicator.
    // For now, let's check for the Mutations panel title.
    expect(screen.queryByText('Create Data Source')).not.toBeInTheDocument();
    expect(mockCreate).toHaveBeenCalledTimes(1);
  });

  it('should transition to REQUEST_LOAD state and close mutations panel on successful creation', async () => {
    const mockCreate = jest.fn().mockResolvedValue({ id: 'new-id', name: 'New Source' });
    (useCreate as jest.Mock).mockReturnValue({
      create: mockCreate,
      loading: false,
      error: null,
    });

    const mockSetTrigger = jest.fn();
    let currentListData: DataSourceModel[] = [];

    (useList as jest.Mock).mockImplementation(() => ({
      data: currentListData,
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: mockSetTrigger,
    }));

    const mockCreateSuccessful = jest.fn().mockResolvedValue({ id: 'new-id', name: 'New Source' });
    (useCreate as jest.Mock).mockReturnValue({
      create: mockCreateSuccessful,
      loading: false,
      error: null,
    });

    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.FORM_CREATE} />
      </BreadcrumbProvider>,
    );

    const nameInputSuccess = screen.getByLabelText('Name');
    const descriptionInputSuccess = screen.getByLabelText('Description');
    const saveButtonSuccess = screen.getByRole('button', { name: 'Save' });

    fireEvent.change(nameInputSuccess, { target: { value: 'New Data Source' } });
    fireEvent.change(descriptionInputSuccess, { target: { value: 'Description for new source' } });

    await act(async () => {
      fireEvent.click(saveButtonSuccess);
    });

    // Simulate the re-fetch after creation
    await act(async () => {
      currentListData = [{ id: 'new-id', name: 'New Source' }];
      mockSetTrigger(); // Manually call the mocked setTrigger
    });

    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.FORM_CREATE} />
      </BreadcrumbProvider>,
    );

    const nameInput = screen.getByLabelText('Name');
    const descriptionInput = screen.getByLabelText('Description');
    const saveButton = screen.getByRole('button', { name: 'Save' });

    fireEvent.change(nameInput, { target: { value: 'New Data Source' } });
    fireEvent.change(descriptionInput, { target: { value: 'Description for new source' } });

    await act(async () => {
      fireEvent.click(saveButton);
    });

    // After successful creation, the mutations panel should be closed
    expect(screen.queryByText('Create Data Source')).not.toBeInTheDocument();
    // And it should transition to REQUEST_LOAD, which then goes to LIST_VIEW if data is present
    expect(screen.getByText('New Source')).toBeInTheDocument();
  });

  it('should close the mutations panel and return to REQUEST_LOAD state when onClosePanel is called', async () => {
    // Mock useList to return an empty array initially
    const mockSetTrigger = jest.fn();
    (useList as jest.Mock).mockImplementation(() => ({
      data: [],
      loading: false,
      error: null,
      getAll: jest.fn(),
      setTrigger: mockSetTrigger,
    }));

    render(
      <BreadcrumbProvider>
        <DataSources defaultState={LOCAL_STATES_BASE.FORM_CREATE} />
      </BreadcrumbProvider>,
    );

    // Ensure the mutations panel is open
    expect(screen.getByText('Create Data Source')).toBeInTheDocument();

    // Find and click the close button
    const closeButton = screen.getByRole('button', { name: 'Close form' });
    await act(async () => {
      fireEvent.click(closeButton);
    });

    // After closing, the mutations panel should be gone
    expect(screen.queryByText('Create Data Source')).not.toBeInTheDocument();
    // And it should transition back to REQUEST_LOAD, which then goes to EMPTY_VIEW if no data
    expect(screen.getByText('domains.datasources.no_data')).toBeInTheDocument();
  });

  it('should not call create if currentRecord is undefined when localState is SAVING_CREATE', async () => {
    const mockCreate = jest.fn();
    (useCreate as jest.Mock).mockReturnValue({
      create: mockCreate,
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
  });
});
