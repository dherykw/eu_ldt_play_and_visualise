// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Pablo Bruixola
 *   Fernando Navarro Páez
 */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { BREADCRUMBS } from '../../../../src/config/routes.const';
import { ApiServiceContext } from '../../../../src/context/ApiServiceContext';
import { useBreadcrumb } from '../../../../src/context/BreadcrumbContext';
import Plots from '../../../../src/pages/Plots/Plots';
import { IApiService } from '../../../../src/services/api';

jest.mock('../../../../src/pages/Plots/PlotPreview', () => ({
  __esModule: true,
  default: jest.fn(() => <div data-testid="plot-preview">Mocked Plot Preview</div>),
}));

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

describe('Plots Component', () => {
  const mockSetBreadcrumbs = jest.fn();
  const mockDataLayerId = 'test-layer-123';
  const mockDataLayerName = 'Test Data Layer';

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    (mockApiService.create as jest.Mock).mockResolvedValue({});
    (mockApiService.update as jest.Mock).mockResolvedValue({});
    (mockApiService.delete as jest.Mock).mockResolvedValue({});
    (mockApiService.request as jest.Mock).mockImplementation((url: string) => {
      if (url.includes('/check-dependencies')) {
        return Promise.resolve({ hasDependencies: false, dependencies: null });
      }
      const idMatch = /plots\/([^/]+)$/.exec(url);
      if (idMatch) {
        return Promise.resolve({ id: idMatch[1], name: 'Test Plot', dataLayerId: mockDataLayerId });
      }
      return Promise.resolve({ data: [], properties: [], errors: [] });
    });

    (useBreadcrumb as jest.Mock).mockReturnValue({ setBreadcrumbs: mockSetBreadcrumbs });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function renderWithRouter(component: React.ReactElement, initialRoute?: string) {
    const route = initialRoute ?? `/dataLayers/${mockDataLayerId}/plots`;
    return render(
      <MemoryRouter
        initialEntries={[{ pathname: route, state: { dataLayerName: mockDataLayerName } }]}
      >
        <ApiServiceContext.Provider value={mockApiService}>
          <Routes>
            <Route path="/dataLayers/:dataLayerId/plots" element={component} />
          </Routes>
        </ApiServiceContext.Provider>
      </MemoryRouter>,
    );
  }

  it('should render without crashing and display the initial page title', async () => {
    await act(async () => {
      renderWithRouter(<Plots />);
    });
    expect(screen.getByText('domains.plots.home')).toBeInTheDocument();
  });

  it('should display empty view if no data is returned', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      renderWithRouter(<Plots />);
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledTimes(1);
      expect(mockApiService.getAll).toHaveBeenCalledWith(
        `dataLayers/${mockDataLayerId}/plots`,
        expect.anything(),
      );
      expect(screen.getByText('domains.plots.no_data')).toBeInTheDocument();
    });
  });

  it('should update breadcrumbs based on component state', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      renderWithRouter(<Plots />);
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(mockSetBreadcrumbs).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            label: BREADCRUMBS.PLOTS.label,
          }),
        ]),
      );
    });
  });

  it('should transition to FORM_NEW state when handleNewPlots is called', async () => {
    const mockGetAllPromise = Promise.resolve([
      { id: '1', name: 'Test Plot', plotType: 'BAR_DIAGRAM' },
    ]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      renderWithRouter(<Plots />);
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledTimes(1);
      const createButton = screen.getByRole('button', { name: 'domains.plots.create_button' });
      expect(createButton).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'domains.plots.create_button' }));
    });

    await waitFor(() => {
      expect(screen.getByText('domains.plots.create')).toBeInTheDocument();
      expect(screen.getByText('domains.plots.sections.plotInformation')).toBeInTheDocument();
      expect(mockSetBreadcrumbs).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            label: BREADCRUMBS.PLOTS.label,
          }),
          expect.objectContaining({
            label: 'domains.plots.create',
          }),
        ]),
      );
    });
  });

  it('should transition to FORM_EDIT state when handleEditPlots is called', async () => {
    const mockPlot = {
      id: '123',
      name: 'Test Plot',
      plotType: 'BAR_DIAGRAM',
      associationType: 'ELEMENT',
    };
    const mockGetAllPromise = Promise.resolve([mockPlot]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      renderWithRouter(<Plots />);
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledTimes(1);
      const moreVertButton = screen.getByRole('button', { name: 'more' });
      expect(moreVertButton).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'more' }));
    });

    await waitFor(() => {
      const editMenuItem = screen.getByText('common.edit');
      expect(editMenuItem).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByText('common.edit'));
    });

    await waitFor(() => {
      expect(screen.getByText('domains.plots.edit')).toBeInTheDocument();
      expect(screen.getByText('domains.plots.sections.plotInformation')).toBeInTheDocument();
      expect(mockSetBreadcrumbs).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            label: BREADCRUMBS.PLOTS.label,
          }),
          expect.objectContaining({
            label: 'domains.plots.edit',
          }),
        ]),
      );
    });
  });

  it('should close mutation panel without reloading on cancel', async () => {
    const mockGetAllPromise = Promise.resolve([{ id: '1', name: 'Test Plot' }]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      renderWithRouter(<Plots />);
      await mockGetAllPromise;
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'domains.plots.create_button' }));
    });

    await waitFor(() => {
      expect(screen.getByText('domains.plots.create')).toBeInTheDocument();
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
      expect(screen.queryByText('domains.plots.sections.plotInformation')).not.toBeInTheDocument();
      expect(screen.getByText('domains.plots.home')).toBeInTheDocument();
    });

    expect((mockApiService.getAll as jest.Mock).mock.calls.length).toBe(callsBefore);
  });

  it('should open delete confirmation dialog on remove click', async () => {
    const mockPlot = {
      id: '123',
      name: 'Test Plot',
      plotType: 'BAR_DIAGRAM',
      associationType: 'ELEMENT',
    };
    const mockGetAllPromise = Promise.resolve([mockPlot]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      renderWithRouter(<Plots />);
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
      expect(screen.getByText('domains.plots.delete_title')).toBeInTheDocument();
      const deleteWrapper = screen.getByTestId('mock-pv-confirm-delete-wrapper');
      expect(deleteWrapper).toHaveTextContent('domains.plots.delete_body');
      expect(deleteWrapper).toHaveTextContent('domains.plots.delete_body_warning');
    });
  });

  it('should cancel delete operation when cancel is clicked in confirmation', async () => {
    const mockPlot = {
      id: '123',
      name: 'Test Plot',
      plotType: 'BAR_DIAGRAM',
      associationType: 'ELEMENT',
    };
    const mockGetAllPromise = Promise.resolve([mockPlot]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      renderWithRouter(<Plots />);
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
      expect(screen.getByText('domains.plots.delete_title')).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'common.cancel' }));
    });

    await waitFor(() => {
      expect(screen.queryByText('domains.plots.delete_title')).not.toBeInTheDocument();
    });

    expect(mockApiService.delete).not.toHaveBeenCalled();
  });

  it('should confirm delete operation when confirm is clicked', async () => {
    const mockPlot = {
      id: '123',
      name: 'Test Plot',
      plotType: 'BAR_DIAGRAM',
      associationType: 'ELEMENT',
    };
    const mockGetAllPromise = Promise.resolve([mockPlot]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);
    (mockApiService.delete as jest.Mock).mockResolvedValue({});

    await act(async () => {
      renderWithRouter(<Plots />);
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
      expect(screen.getByText('domains.plots.delete_title')).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'delete.buttons.confirm' }));
    });

    await waitFor(() => {
      expect(screen.queryByText('domains.plots.delete_title')).not.toBeInTheDocument();
    });

    expect(mockApiService.delete).toHaveBeenCalledWith(
      `dataLayers/${mockDataLayerId}/plots`,
      mockPlot.id,
    );
  });

  it('should use dataLayerId from URL params', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      renderWithRouter(<Plots />);
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledWith(
        `dataLayers/${mockDataLayerId}/plots`,
        expect.anything(),
      );
    });
  });

  it('should display dataLayerName in page title from location state', async () => {
    const mockGetAllPromise = Promise.resolve([]);
    (mockApiService.getAll as jest.Mock).mockReturnValueOnce(mockGetAllPromise);

    await act(async () => {
      renderWithRouter(<Plots />);
      await mockGetAllPromise;
    });

    await waitFor(() => {
      expect(screen.getByText('domains.plots.home')).toBeInTheDocument();
    });
  });

  it('should handle list fetch error', async () => {
    const mockError = new Error('Failed to fetch');
    (mockApiService.getAll as jest.Mock).mockRejectedValueOnce(mockError);

    await act(async () => {
      renderWithRouter(<Plots />);
    });

    await waitFor(() => {
      const errors = screen.getAllByText('domains.plots.load_error');
      expect(errors.length).toBe(1);
    });
  });

  it('should call API with correct pagination parameters and update on page change', async () => {
    jest.useRealTimers();

    const createPlot = (id: number) => ({
      id: String(id),
      name: `Plot ${id}`,
      plotType: 'BAR_DIAGRAM' as const,
      configuration: {},
    });

    const mockPlotsPage1 = Array.from({ length: 10 }, (_, i) => createPlot(i + 1));
    const mockPlotsPage2 = Array.from({ length: 10 }, (_, i) => createPlot(i + 11));

    const createPaginatedResponse = (data: typeof mockPlotsPage1, page: number) => ({
      data,
      pagination: { total: 25, page, pageSize: 10, totalPages: 3 },
    });

    (mockApiService.getAll as jest.Mock)
      .mockResolvedValueOnce(createPaginatedResponse(mockPlotsPage1, 1))
      .mockResolvedValueOnce(createPaginatedResponse(mockPlotsPage2, 2));

    await act(async () => {
      renderWithRouter(<Plots />);
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledWith(`dataLayers/${mockDataLayerId}/plots`, {
        filters: [],
        page: 1,
        pageSize: 10,
      });
      expect(screen.getByText('Plot 1')).toBeInTheDocument();
      expect(screen.getByText('Plot 10')).toBeInTheDocument();
    });

    const nextPageButton = screen.getByLabelText('Go to next page');
    await act(async () => {
      fireEvent.click(nextPageButton);
    });

    await waitFor(() => {
      expect(mockApiService.getAll).toHaveBeenCalledTimes(2);
      expect(mockApiService.getAll).toHaveBeenLastCalledWith(
        `dataLayers/${mockDataLayerId}/plots`,
        { filters: [], page: 2, pageSize: 10 },
      );
      expect(screen.getByText('Plot 11')).toBeInTheDocument();
      expect(screen.getByText('Plot 20')).toBeInTheDocument();
    });
  });
});
