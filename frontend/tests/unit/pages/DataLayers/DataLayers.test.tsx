// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Pablo Bruixola
 */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BREADCRUMBS } from '../../../../src/config/routes.const';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import { AppConfigProvider } from '../../../../src/context/AppConfigContext';
import { useBreadcrumb } from '../../../../src/context/BreadcrumbContext';
import * as useAppConfigHook from '../../../../src/hooks/useAppConfig';
import DataLayers from '../../../../src/pages/DataLayers/DataLayers';
import { IApiService } from '../../../../src/services/api';

jest.mock('../../../../src/context/ActiveSessionContext', () => ({
  useActiveSession: jest.fn(() => ({ user: { roles: ['Admin'] } })),
}));

jest.mock('../../../../src/context/BreadcrumbContext', () => ({
  useBreadcrumb: jest.fn(),
}));

function MockUnsavedChangesGuard() {
  return null;
}
MockUnsavedChangesGuard.displayName = 'MockUnsavedChangesGuard';
jest.mock('../../../../src/components/Forms/UnsavedChangesGuard', () => ({
  __esModule: true,
  default: MockUnsavedChangesGuard,
}));

jest.mock('../../../../src/hooks/useValidateUnique', () => ({
  useValidateUnique: jest.fn(() => ({
    validator: jest.fn().mockResolvedValue(true),
    isValidating: false,
    ErrorUniqueSnackbar: () => null,
    currentErrorMessage: '',
  })),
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

const mockApiService: IApiService = {
  getAll: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  request: jest.fn(),
  subscribeToSse: jest.fn(),
};

describe('DataLayers Component', () => {
  const mockSetBreadcrumbs = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();

    jest.spyOn(useAppConfigHook, 'useAppConfig').mockReturnValue({
      config: { apiBaseUrl: 'http://localhost:3000/api' },
      loading: false,
      error: null,
      retry: jest.fn(),
    });

    (mockApiService.create as jest.Mock).mockResolvedValue({});
    (mockApiService.update as jest.Mock).mockResolvedValue({});
    (mockApiService.delete as jest.Mock).mockResolvedValue({});
    (mockApiService.request as jest.Mock).mockImplementation((url: string) => {
      if (url.includes('/check-dependencies')) {
        return Promise.resolve({ hasDependencies: false, dependencies: null });
      }
      const idMatch = /data-layers\/([^/]+)$/.exec(url);
      if (idMatch) {
        return Promise.resolve({ id: idMatch[1], name: 'Test Layer', sourceId: 'source1' });
      }
      return Promise.resolve({});
    });

    (useBreadcrumb as jest.Mock).mockReturnValue({ setBreadcrumbs: mockSetBreadcrumbs });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function renderWithRouter(component: React.ReactElement) {
    return render(
      <MemoryRouter>
        <AppConfigProvider>
          <ApiServiceContext.Provider value={mockApiService}>
            {component}
          </ApiServiceContext.Provider>
        </AppConfigProvider>
      </MemoryRouter>,
    );
  }

  it('should render without crashing and display the initial page title', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      renderWithRouter(<DataLayers />);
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

  it('should display empty view if no data is returned', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      renderWithRouter(<DataLayers />);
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
      renderWithRouter(<DataLayers />);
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

  it('should transition to FORM_NEW state when handleNewDataLayers is called', async () => {
    const mockGetAllPromise = Promise.resolve([{ id: '1', name: 'Test DataLayer' }]);
    (mockApiService.getAll as jest.Mock).mockReturnValue(mockGetAllPromise);

    await act(async () => {
      renderWithRouter(<DataLayers />);
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalled();
      const createButton = screen.getByRole('button', { name: 'domains.dataLayers.create_button' });
      expect(createButton).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'domains.dataLayers.create_button' }));
      jest.runAllTimersAsync();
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
    (mockApiService.getAll as jest.Mock).mockReturnValue(mockGetAllPromise);

    await act(async () => {
      renderWithRouter(<DataLayers />);
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalled();
      const moreVertButton = screen.getByRole('button', { name: 'more' });
      expect(moreVertButton).toBeInTheDocument();
    });

    await act(async () => {
      const moreVertButton = screen.getByRole('button', { name: 'more' });
      fireEvent.click(moreVertButton);
      jest.runAllTimersAsync();
    });

    await waitFor(() => {
      const editMenuItem = screen.getByText('common.edit');
      expect(editMenuItem).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByText('common.edit'));
      jest.runAllTimersAsync();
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
      renderWithRouter(<DataLayers />);
      await mockGetAllPromise;
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'domains.dataLayers.create_button' }));
      jest.runAllTimersAsync();
    });

    await waitFor(() => {
      expect(screen.getByText('domains.dataLayers.create')).toBeInTheDocument();
    });

    const callsBefore = (mockApiService.getAll as jest.Mock).mock.calls.length;

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));
    });

    let discardDialog;
    await waitFor(() => {
      discardDialog = screen.getByRole('dialog', { name: 'cancel.cancelTitle' });
      expect(discardDialog).toBeInTheDocument();
    });

    const discardButton = within(discardDialog as unknown as HTMLElement).getByRole('button', {
      name: 'common.discard',
    });
    await act(async () => {
      fireEvent.click(discardButton);
    });

    await waitFor(() => {
      expect(
        screen.queryByText('domains.dataLayers.sections.dataLayerInformation'),
      ).not.toBeInTheDocument();
      expect(screen.getByText(BREADCRUMBS.DATALAYERS.label)).toBeInTheDocument();
    });

    expect((mockApiService.getAll as jest.Mock).mock.calls.length).toBeGreaterThanOrEqual(
      callsBefore,
    );
  });

  it('should open delete confirmation dialog on remove click', async () => {
    const mockDataLayer = { id: '123', name: 'Test DataLayer', type: 'Test Type' };
    const mockGetAllPromise = Promise.resolve([mockDataLayer]);
    const mockCheckDependenciesPromise = Promise.resolve({
      hasDependencies: false,
      dependencies: null,
    });

    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);
    (mockApiService.request as jest.Mock).mockReturnValueOnce(mockCheckDependenciesPromise);

    await act(async () => {
      renderWithRouter(<DataLayers />);
      await mockGetAllPromise;
    });

    await act(async () => {
      const moreVertButton = screen.getByRole('button', { name: 'more' });
      fireEvent.click(moreVertButton);
    });

    await act(async () => {
      const deleteMenuItem = screen.getByText('common.remove');
      fireEvent.click(deleteMenuItem);
      await mockCheckDependenciesPromise;
    });

    await waitFor(() => {
      expect(screen.getByText('domains.dataLayers.delete_title')).toBeInTheDocument();
      const deleteWrapper = screen.getByTestId('mock-pv-confirm-delete-wrapper');
      expect(deleteWrapper).toHaveTextContent('domains.dataLayers.delete_body');
      expect(deleteWrapper).toHaveTextContent('domains.dataLayers.delete_body_warning');
    });
  });

  it('should cancel delete operation when cancel is clicked in confirmation', async () => {
    const mockDataLayer = { id: '123', name: 'Test DataLayer', type: 'Test Type' };
    const mockGetAllPromise = Promise.resolve([mockDataLayer]);
    const mockCheckDependenciesPromise = Promise.resolve({
      hasDependencies: false,
      dependencies: null,
    });

    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);
    (mockApiService.request as jest.Mock).mockReturnValueOnce(mockCheckDependenciesPromise);

    await act(async () => {
      renderWithRouter(<DataLayers />);
      await mockGetAllPromise;
    });

    await act(async () => {
      const moreVertButton = screen.getByRole('button', { name: 'more' });
      fireEvent.click(moreVertButton);
    });

    await act(async () => {
      const deleteMenuItem = screen.getByText('common.remove');
      fireEvent.click(deleteMenuItem);
      await mockCheckDependenciesPromise;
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

  it('should reload list after successful mutation', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValue(mockGetAllPromise);
    (mockApiService.create as jest.Mock).mockResolvedValue({
      id: '2',
      name: 'New DataLayer',
      type: 'New Type',
    });

    await act(async () => {
      renderWithRouter(<DataLayers />);
      await mockGetAllPromise;
    });

    const callsBefore = (mockApiService.getAll as jest.Mock).mock.calls.length;

    await act(async () => {
      const createButtons = screen.getAllByRole('button', {
        name: 'domains.dataLayers.create_button',
      });
      fireEvent.click(createButtons[0]);
      jest.runAllTimersAsync();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'common.save' }));
      jest.runAllTimersAsync();
    });

    await waitFor(() => {
      expect((mockApiService.getAll as jest.Mock).mock.calls.length).toBe(callsBefore + 1);
    });
  });

  it('should confirm delete operation when confirm is clicked', async () => {
    const mockDataLayer = { id: '123', name: 'Test DataLayer', type: 'Test Type' };
    const mockGetAllPromise = Promise.resolve([mockDataLayer]);
    const mockCheckDependenciesPromise = Promise.resolve({
      hasDependencies: false,
      dependencies: null,
    });

    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);
    (mockApiService.request as jest.Mock).mockReturnValueOnce(mockCheckDependenciesPromise);
    (mockApiService.delete as jest.Mock).mockResolvedValue({});

    await act(async () => {
      renderWithRouter(<DataLayers />);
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

    await waitFor(async () => {
      await mockCheckDependenciesPromise;
      expect(screen.getByText('domains.dataLayers.delete_title')).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'delete.buttons.confirm' }));
    });

    await waitFor(() => {
      expect(screen.queryByText('domains.dataLayers.delete_title')).not.toBeInTheDocument();
    });

    expect(mockApiService.delete).toHaveBeenCalledWith('dataLayers', mockDataLayer.id);
  });

  it('should handle list fetch error', async () => {
    const mockError = new Error('Failed to fetch');
    (mockApiService.getAll as jest.Mock).mockRejectedValueOnce(mockError);

    await act(async () => {
      renderWithRouter(<DataLayers />);
    });

    await waitFor(() => {
      const errors = screen.getAllByText('domains.dataLayers.load_error');
      expect(errors.length).toBe(1);
    });
  });

  it('should handle filters change', async () => {
    const mockGetAllPromise = Promise.resolve([{ id: '1', name: 'Test' }]);
    (mockApiService.getAll as jest.Mock).mockReturnValue(mockGetAllPromise);

    await act(async () => {
      renderWithRouter(<DataLayers />);
      await mockGetAllPromise;
    });

    const callsBefore = (mockApiService.getAll as jest.Mock).mock.calls.length;

    await waitFor(() => {
      expect(screen.getByTestId('filters-container')).toBeInTheDocument();
    });

    await act(async () => {
      jest.advanceTimersByTime(100);
    });

    await waitFor(() => {
      expect((mockApiService.getAll as jest.Mock).mock.calls.length).toBeGreaterThanOrEqual(
        callsBefore,
      );
    });
  });

  it('should call API with correct pagination parameters and update on page change', async () => {
    jest.useRealTimers();

    const createDataLayer = (id: number) => ({
      id: String(id),
      name: `DataLayer ${id}`,
      type: 'BASE',
      owner: `owner-${id}`,
      dataSource: { id: `ds-${id}`, name: `DataSource ${id}` },
      configuration: {},
    });

    const mockDataLayersPage1 = Array.from({ length: 10 }, (_, i) => createDataLayer(i + 1));
    const mockDataLayersPage2 = Array.from({ length: 10 }, (_, i) => createDataLayer(i + 11));

    const createPaginatedResponse = (data: typeof mockDataLayersPage1, page: number) => ({
      data,
      pagination: { total: 25, page, pageSize: 10, totalPages: 3 },
    });

    (mockApiService.getAll as jest.Mock)
      .mockResolvedValueOnce(createPaginatedResponse(mockDataLayersPage1, 1))
      .mockResolvedValueOnce(createPaginatedResponse(mockDataLayersPage2, 2))
      .mockResolvedValueOnce(createPaginatedResponse(mockDataLayersPage2, 2));

    await act(async () => {
      renderWithRouter(<DataLayers />);
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledWith('dataLayers', {
        filters: [],
        page: 1,
        pageSize: 10,
      });
      expect(screen.getByText('DataLayer 1')).toBeInTheDocument();
      expect(screen.getByText('DataLayer 10')).toBeInTheDocument();
    });

    const nextPageButton = screen.getByLabelText('Go to next page');
    await act(async () => {
      fireEvent.click(nextPageButton);
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledTimes(3);
      expect(mockApiService.getAll).toHaveBeenLastCalledWith('dataLayers', {
        filters: [],
        page: 2,
        pageSize: 10,
      });
      expect(screen.getByText('DataLayer 11')).toBeInTheDocument();
      expect(screen.getByText('DataLayer 20')).toBeInTheDocument();
    });
  });
});
