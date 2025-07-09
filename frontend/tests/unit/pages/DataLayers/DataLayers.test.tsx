import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import { useBreadcrumb } from '../../../../src/context/BreadcrumbContext';
import DataLayers from '../../../../src/pages/DataLayers/DataLayers';
import { IApiService } from '../../../../src/services/api';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import { BREADCRUMBS } from '../../../../src/config/routes.const';

jest.mock('../../../../src/context/BreadcrumbContext', () => ({
  useBreadcrumb: jest.fn(),
}));

jest.mock('../../../../src/hooks/useValidateUnique', () => ({
  useValidateUnique: jest.fn(() => ({
    validator: jest.fn().mockResolvedValue(true), // Always valid
    isValidating: false,
  })),
}));

const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
};

describe('DataLayers Component', () => {
  jest.setTimeout(10000);
  const mockSetBreadcrumbs = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    (mockApiService.create as jest.Mock).mockResolvedValue({});
    (mockApiService.update as jest.Mock).mockResolvedValue({});
    (mockApiService.delete as jest.Mock).mockResolvedValue({});

    (useBreadcrumb as jest.Mock).mockReturnValue({ setBreadcrumbs: mockSetBreadcrumbs });
  });

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  it('should render without crashing and display the initial page title', async () => {
    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <DataLayers />
        </ApiServiceContext.Provider>,
      );
    });
    expect(screen.getByText(BREADCRUMBS.DATALAYERS.label)).toBeInTheDocument();
  });

  it('should display empty view if no data is returned', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <DataLayers />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledTimes(1);
      expect(screen.getByText('domains.dataLayers.no_data')).toBeInTheDocument();
    });
  });

  it('should update breadcrumbs based on component state', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <DataLayers />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            label: BREADCRUMBS.DATALAYERS.label,
          }),
        ]),
      );
    });
  });

  it('should toggle filters visibility when handleToggleFilters is called', async () => {
    const mockGetAllPromise = Promise.resolve([{ id: '1', name: 'Test DataLayer' }]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <DataLayers />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    let toggleFiltersButton: HTMLElement;

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledTimes(1);
      toggleFiltersButton = screen.getByRole('button', { name: 'toggle filters' });
      expect(toggleFiltersButton).toBeInTheDocument();
    });

    act(() => {
      fireEvent.click(toggleFiltersButton);
    });

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });
  });

  it('should transition to FORM_NEW state when handleNewDataLayers is called', async () => {
    const mockGetAllPromise = Promise.resolve([{ id: '1', name: 'Test DataLayer' }]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <DataLayers />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledTimes(1);
      const createButton = screen.getByRole('button', { name: 'domains.dataLayers.create' });
      expect(createButton).toBeInTheDocument();
    });

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'domains.dataLayers.create' }));
    });

    await waitFor(() => {
      expect(screen.getByText('domains.dataLayers.create')).toBeInTheDocument();
      expect(
        screen.getByText('domains.dataLayers.sections.dataLayerInformation'),
      ).toBeInTheDocument();
      expect(mockSetBreadcrumbs).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            label: BREADCRUMBS.DATALAYERS.label,
          }),
          expect.objectContaining({
            label: 'domains.dataLayers.create',
          }),
        ]),
      );
    });
  });

  it('should transition to FORM_EDIT state when handleEditDataLayers is called', async () => {
    const mockDataLayer = { id: '123', name: 'Test DataLayer', type: 'Test Type' };
    const mockGetAllPromise = Promise.resolve([mockDataLayer]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <DataLayers />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledTimes(1);
      const moreVertButton = screen.getByRole('button', { name: 'more' });
      expect(moreVertButton).toBeInTheDocument();

      act(() => {
        fireEvent.click(moreVertButton);
      });
    });

    await waitFor(() => {
      const editMenuItem = screen.getByText('common.edit');
      expect(editMenuItem).toBeInTheDocument();

      act(() => {
        fireEvent.click(editMenuItem);
      });
    });

    await waitFor(() => {
      expect(screen.getByText('domains.dataLayers.edit')).toBeInTheDocument();
      expect(
        screen.getByText('domains.dataLayers.sections.dataLayerInformation'),
      ).toBeInTheDocument();
      expect(mockSetBreadcrumbs).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            label: BREADCRUMBS.DATALAYERS.label,
          }),
          expect.objectContaining({
            label: 'domains.dataLayers.edit',
          }),
        ]),
      );
    });
  });

  it('should close mutation panel without reloading on cancel', async () => {
    const mockGetAllPromise = Promise.resolve([{ id: '1', name: 'Test' }]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <DataLayers />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await waitFor(() => {
      fireEvent.click(screen.getByRole('button', { name: 'domains.dataLayers.create' }));
    });

    await waitFor(() => {
      expect(screen.getByText('domains.dataLayers.create')).toBeInTheDocument();
    });

    const callsBefore = (mockApiService.getAll as jest.Mock).mock.calls.length;

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));
    });

    await waitFor(() => {
      expect(
        screen.queryByText('domains.dataLayers.sections.dataLayerInformation'),
      ).not.toBeInTheDocument();
      expect(screen.getByText(BREADCRUMBS.DATALAYERS.label)).toBeInTheDocument();
    });

    expect((mockApiService.getAll as jest.Mock).mock.calls.length).toBe(callsBefore);
  });

  it.skip('should display success notification on successful creation', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValue(mockGetAllPromise);
    (mockApiService.create as jest.Mock).mockResolvedValue({
      id: '2',
      name: 'New DataLayer',
      type: 'New Type',
    });

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <DataLayers />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await act(async () => {
      const createButtons = screen.getAllByRole('button', {
        name: 'domains.dataLayers.create',
      });
      expect(createButtons).toHaveLength(2); // One for the list, one for the form
      fireEvent.click(createButtons[0]);
    });

    await act(async () => {
      // Simulate input for required fields
      fireEvent.change(screen.getByRole('textbox', { name: 'domains.dataLayers.fields.name' }), {
        target: { value: 'New DataLayer Name' },
      });
      fireEvent.blur(screen.getByRole('textbox', { name: 'domains.dataLayers.fields.name' }));

      fireEvent.change(
        screen.getByRole('combobox', { name: 'domains.dataLayers.fields.dataSource' }),
        { target: { value: 'some-uuid-for-datasource' } },
      );
      fireEvent.blur(
        screen.getByRole('combobox', { name: 'domains.dataLayers.fields.dataSource' }),
      );

      fireEvent.change(
        screen.getByRole('combobox', { name: 'domains.dataLayers.fields.scopeType' }),
        { target: { value: 'UNIVERSAL' } },
      );
      fireEvent.blur(screen.getByRole('combobox', { name: 'domains.dataLayers.fields.scopeType' }));

      fireEvent.change(screen.getByRole('combobox', { name: 'domains.dataLayers.fields.type' }), {
        target: { value: 'BASE' },
      });
      fireEvent.blur(screen.getByRole('combobox', { name: 'domains.dataLayers.fields.type' }));

      fireEvent.click(screen.getByRole('button', { name: 'common.save' }));
    });

    await waitFor(() => {
      expect(screen.getByText('domains.dataLayers.create_success')).toBeInTheDocument();
    });
  });

  it.skip('should display error notification on failed creation', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValue(mockGetAllPromise);
    (mockApiService.create as jest.Mock).mockRejectedValue(new Error('Create error'));

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <DataLayers />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await act(async () => {
      const createButtons = screen.getAllByRole('button', {
        name: 'domains.dataLayers.create',
      });
      fireEvent.click(createButtons[0]);
    });

    await act(async () => {
      // Simulate input for required fields
      fireEvent.change(screen.getByRole('textbox', { name: 'domains.dataLayers.fields.name' }), {
        target: { value: 'New DataLayer Name' },
      });
      fireEvent.blur(screen.getByRole('textbox', { name: 'domains.dataLayers.fields.name' }));

      fireEvent.change(
        screen.getByRole('combobox', { name: 'domains.dataLayers.fields.dataSource' }),
        { target: { value: 'some-uuid-for-datasource' } },
      );
      fireEvent.blur(
        screen.getByRole('combobox', { name: 'domains.dataLayers.fields.dataSource' }),
      );

      fireEvent.change(
        screen.getByRole('combobox', { name: 'domains.dataLayers.fields.scopeType' }),
        { target: { value: 'UNIVERSAL' } },
      );
      fireEvent.blur(screen.getByRole('combobox', { name: 'domains.dataLayers.fields.scopeType' }));

      fireEvent.change(screen.getByRole('combobox', { name: 'domains.dataLayers.fields.type' }), {
        target: { value: 'BASE' },
      });
      fireEvent.blur(screen.getByRole('combobox', { name: 'domains.dataLayers.fields.type' }));

      fireEvent.click(screen.getByRole('button', { name: 'common.save' }));
    });

    await waitFor(() => {
      expect(screen.getByText('domains.dataLayers.mutate_error')).toBeInTheDocument();
    });
  });

  it('should open delete confirmation dialog on remove click', async () => {
    const mockDataLayer = { id: '123', name: 'Test DataLayer', type: 'Test Type' };
    const mockGetAllPromise = Promise.resolve([mockDataLayer]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <DataLayers />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await act(async () => {
      const moreVertButton = screen.getByRole('button', { name: 'more' });
      fireEvent.click(moreVertButton);
    });

    await act(async () => {
      const deleteMenuItem = screen.getByText('common.remove');
      fireEvent.click(deleteMenuItem);
    });

    await waitFor(() => {
      expect(screen.getByText('domains.dataLayers.delete_title')).toBeInTheDocument();
      expect(screen.getByText('domains.dataLayers.delete_body')).toBeInTheDocument();
    });
  });

  it('should cancel delete operation when cancel is clicked in confirmation', async () => {
    const mockDataLayer = { id: '123', name: 'Test DataLayer', type: 'Test Type' };
    const mockGetAllPromise = Promise.resolve([mockDataLayer]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <DataLayers />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await act(async () => {
      const moreVertButton = screen.getByRole('button', { name: 'more' });
      fireEvent.click(moreVertButton);
    });

    await act(async () => {
      const deleteMenuItem = screen.getByText('common.remove');
      fireEvent.click(deleteMenuItem);
    });

    await waitFor(() => {
      expect(screen.getByText('domains.dataLayers.delete_title')).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));
    });

    await waitFor(() => {
      expect(screen.queryByText('domains.dataLayers.delete_title')).not.toBeInTheDocument();
    });

    expect(mockApiService.delete).not.toHaveBeenCalled();
  });

  it.skip('should call create api on save for new record', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValue(mockGetAllPromise);
    const createPayload = {
      name: 'New DataLayer',
      type: 'Test Type',
    };
    (mockApiService.create as jest.Mock).mockResolvedValue({ id: '2', ...createPayload });

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <DataLayers />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await act(async () => {
      const createButtons = screen.getAllByRole('button', {
        name: 'domains.dataLayers.create',
      });
      fireEvent.click(createButtons[0]);
    });

    await act(async () => {
      // Simulate input for required fields
      fireEvent.change(screen.getByRole('textbox', { name: 'domains.dataLayers.fields.name' }), {
        target: { value: 'New DataLayer Name' },
      });
      fireEvent.blur(screen.getByRole('textbox', { name: 'domains.dataLayers.fields.name' }));

      fireEvent.change(
        screen.getByRole('combobox', { name: 'domains.dataLayers.fields.dataSource' }),
        { target: { value: 'some-uuid-for-datasource' } },
      );
      fireEvent.blur(
        screen.getByRole('combobox', { name: 'domains.dataLayers.fields.dataSource' }),
      );

      fireEvent.change(
        screen.getByRole('combobox', { name: 'domains.dataLayers.fields.scopeType' }),
        { target: { value: 'UNIVERSAL' } },
      );
      fireEvent.blur(screen.getByRole('combobox', { name: 'domains.dataLayers.fields.scopeType' }));

      fireEvent.change(screen.getByRole('combobox', { name: 'domains.dataLayers.fields.type' }), {
        target: { value: 'BASE' },
      });
      fireEvent.blur(screen.getByRole('combobox', { name: 'domains.dataLayers.fields.type' }));

      fireEvent.click(screen.getByRole('button', { name: 'common.save' }));
    });

    await waitFor(() => {
      expect(mockApiService.create).toHaveBeenCalledWith(
        'dataLayers',
        expect.objectContaining(createPayload),
      );
    });
  });

  it.skip('should call update api on save for existing record', async () => {
    const mockDataLayer = {
      id: '123',
      name: 'Test DataLayer',
      type: 'Test Type',
    };
    const mockGetAllPromise = Promise.resolve([mockDataLayer]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);
    const updatedPayload = {
      ...mockDataLayer,
      name: 'Updated Name',
    };
    (mockApiService.update as jest.Mock).mockResolvedValue(updatedPayload);

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <DataLayers />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await act(async () => {
      const moreVertButton = screen.getByRole('button', { name: 'more' });
      fireEvent.click(moreVertButton);
    });

    await act(async () => {
      const editMenuItem = screen.getByText('common.edit');
      fireEvent.click(editMenuItem);
    });

    // Simulate minimal form interaction to enable save button if needed
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'common.save' }));
    });

    await waitFor(() => {
      expect(mockApiService.update).toHaveBeenCalledWith(
        'dataLayers',
        mockDataLayer.id,
        expect.objectContaining({ name: updatedPayload.name }),
      );
    });
  });

  it('should reload list after successful mutation', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValue(mockGetAllPromise);
    (mockApiService.create as jest.Mock).mockResolvedValue({
      id: '2',
      name: 'New DataLayer',
      type: 'New Type',
    });

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <DataLayers />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    const callsBefore = (mockApiService.getAll as jest.Mock).mock.calls.length;

    await act(async () => {
      const createButtons = screen.getAllByRole('button', {
        name: 'domains.dataLayers.create',
      });
      fireEvent.click(createButtons[0]);
    });

    // Simulate minimal form interaction
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'common.save' }));
    });

    await waitFor(() => {
      expect((mockApiService.getAll as jest.Mock).mock.calls.length).toBe(callsBefore + 2);
    });
  });

  it('should confirm delete operation when confirm is clicked', async () => {
    const mockDataLayer = { id: '123', name: 'Test DataLayer', type: 'Test Type' };
    const mockGetAllPromise = Promise.resolve([mockDataLayer]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);
    (mockApiService.delete as jest.Mock).mockResolvedValue({});

    await act(async () => {
      render(
        <ApiServiceContext.Provider value={mockApiService}>
          <DataLayers />
        </ApiServiceContext.Provider>,
      );
      await mockGetAllPromise;
    });

    await waitFor(() => {
      const moreVertButton = screen.getByRole('button', { name: 'more' });
      fireEvent.click(moreVertButton);
    });

    await waitFor(() => {
      const deleteMenuItem = screen.getByText('common.remove');
      fireEvent.click(deleteMenuItem);
    });

    await waitFor(() => {
      expect(screen.getByText('domains.dataLayers.delete_title')).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'delete.buttons.confirm' }));
    });

    await waitFor(() => {
      expect(screen.queryByText('domains.dataLayers.delete_title')).not.toBeInTheDocument();
    });

    expect(mockApiService.delete).toHaveBeenCalledWith('dataLayers', mockDataLayer.id);

    await waitFor(() => {
      expect(screen.getByText('domains.dataLayers.delete_success')).toBeInTheDocument();
    });
  });
});
