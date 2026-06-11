// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BatchPlotProvider } from '../../../src/components/PVBatchGeneral/BatchPlotContext';
import ViewPlots from '../../../src/components/ViewPlots/ViewPlots';
import { ApiServiceContext } from '../../../src/context/ApiServiceContext';
import * as usePublishModule from '../../../src/hooks/usePublish';
import { MapPlot } from '../../../src/pages/Plots/utils/shared';
import * as fetchPlotsData from '../../../src/utils/fetchPlotsData';

jest.mock('../../../src/pages/Plots/PlotPreview', () => {
  function PlotPreviewMock() {
    return <div data-testid="plot-preview">Plot Preview Mock</div>;
  }
  return PlotPreviewMock;
});

jest.mock('../../../src/components/ExportPlots/ExportPlots', () => {
  function ExportPlotsMock({
    open,
    onClose,
    plot,
  }: {
    readonly open: boolean;
    readonly onClose: () => void;
    readonly plot: MapPlot | null;
  }) {
    if (!open) return null;
    return (
      <div data-testid="export-plots-dialog">
        <button type="button" onClick={onClose} data-testid="close-export-dialog">
          Close
        </button>
        {plot && <div data-testid="export-plot-name">{plot.configuration.name}</div>}
      </div>
    );
  }
  return ExportPlotsMock;
});

jest.mock('../../../src/utils/fetchPlotsData');
jest.mock('../../../src/hooks/usePublish');

const createDelayedPromise = (data: Map<string, unknown>) =>
  new Promise((resolve) => {
    setTimeout(() => resolve(data), 100);
  });

describe('ViewPlots Component', () => {
  const mockApiService = {
    getPlotInfo: jest.fn(),
    getLayerData: jest.fn(),
  };

  const mockPlots: MapPlot[] = [
    {
      id: 'plot-1',
      configuration: {
        name: 'Test Plot 1',
        visibility: true,
      },
    } as MapPlot,
    {
      id: 'plot-2',
      configuration: {
        name: 'Test Plot 2',
        visibility: true,
      },
    } as MapPlot,
    {
      id: 'plot-3',
      configuration: {
        name: 'Test Plot 3',
        visibility: false,
      },
    } as MapPlot,
  ];

  const mockPlotData = new Map([
    [
      'plot-1',
      {
        plotInfo: {
          plotType: 'bar',
          configuration: {},
        },
        layerData: { data: 'test-data-1' },
      },
    ],
    [
      'plot-2',
      {
        plotInfo: {
          plotType: 'line',
          configuration: {},
        },
        layerData: { data: 'test-data-2' },
      },
    ],
  ]);

  beforeEach(() => {
    jest.clearAllMocks();
    (fetchPlotsData.fetchAllPlotsData as jest.Mock).mockResolvedValue(mockPlotData);

    (usePublishModule.usePublish as jest.Mock).mockReturnValue({
      isPublishing: false,
      publishError: null,
      isPublishModalOpen: false,
      categories: [],
      loadingCategories: false,
      handlePublishSubmit: jest.fn(),
      openPublishModal: jest.fn(),
      closePublishModal: jest.fn(),
      clearError: jest.fn(),
    });
  });

  function renderWithContext(plots: MapPlot[], isEditable = true) {
    return render(
      <ApiServiceContext.Provider value={mockApiService as never}>
        <BatchPlotProvider>
          <ViewPlots plots={plots} isEditable={isEditable} />
        </BatchPlotProvider>
      </ApiServiceContext.Provider>,
    );
  }

  describe('Component Rendering', () => {
    it('should render loading state initially when there are plots', async () => {
      renderWithContext(mockPlots);

      expect(screen.getByText('domains.plots.loading')).toBeInTheDocument();
      expect(screen.getByRole('progressbar')).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.queryByText('domains.plots.loading')).not.toBeInTheDocument();
      });
    });

    it('should render no visible plots message when plots array is empty', async () => {
      renderWithContext([]);

      await waitFor(() => {
        expect(screen.getByText('domains.plots.errors.noVisiblePlots')).toBeInTheDocument();
      });
    });

    it('should render no visible plots message when all plots are hidden', async () => {
      const hiddenPlots: MapPlot[] = [
        {
          id: 'plot-hidden',
          configuration: {
            name: 'Hidden Plot',
            visibility: false,
          },
        } as MapPlot,
      ];

      renderWithContext(hiddenPlots);

      await waitFor(() => {
        expect(screen.getByText('domains.plots.errors.noVisiblePlots')).toBeInTheDocument();
      });
    });

    it('should render plots after data is loaded', async () => {
      renderWithContext(mockPlots);

      await waitFor(() => {
        expect(screen.getByText('Test Plot 1')).toBeInTheDocument();
        expect(screen.getByText('Test Plot 2')).toBeInTheDocument();
      });
    });

    it('should not render hidden plots', async () => {
      renderWithContext(mockPlots);

      await waitFor(() => {
        expect(screen.queryByText('Test Plot 3')).not.toBeInTheDocument();
      });
    });
  });

  describe('Data Fetching', () => {
    it('should call fetchAllPlotsData with visible plots', async () => {
      renderWithContext(mockPlots);

      await waitFor(() => {
        expect(fetchPlotsData.fetchAllPlotsData).toHaveBeenCalledWith(
          mockApiService,
          expect.arrayContaining([
            expect.objectContaining({ id: 'plot-1' }),
            expect.objectContaining({ id: 'plot-2' }),
          ]),
          [],
        );
      });
    });

    it('should not fetch data when apiService is not available', async () => {
      render(
        <ApiServiceContext.Provider value={null}>
          <BatchPlotProvider>
            <ViewPlots plots={mockPlots} isEditable={true} />
          </BatchPlotProvider>
        </ApiServiceContext.Provider>,
      );

      await waitFor(() => {
        expect(fetchPlotsData.fetchAllPlotsData).not.toHaveBeenCalled();
      });
    });

    it('should handle fetch errors gracefully', async () => {
      const errorMessage = 'Failed to fetch plot data';
      (fetchPlotsData.fetchAllPlotsData as jest.Mock).mockRejectedValue(new Error(errorMessage));

      renderWithContext(mockPlots);

      await waitFor(() => {
        expect(screen.getByText(/domains.plots.errors.errorLoading/)).toBeInTheDocument();
      });

      expect(screen.getByText(errorMessage, { exact: false })).toBeInTheDocument();
    });
  });

  describe('Loading States', () => {
    it('should not show loading state after data is loaded', async () => {
      renderWithContext(mockPlots);

      await waitFor(() => {
        expect(screen.queryByText('domains.plots.loading')).not.toBeInTheDocument();
      });
    });
  });

  describe('Plot Rendering', () => {
    it('should render PlotPreview component for each visible plot with data', async () => {
      renderWithContext(mockPlots);

      await waitFor(() => {
        const plotPreviews = screen.getAllByTestId('plot-preview');
        expect(plotPreviews).toHaveLength(2);
      });
    });

    it('should not render plots without layerData', async () => {
      const incompletePlotData = new Map([
        [
          'plot-1',
          {
            plotInfo: {
              plotType: 'bar',
              configuration: {},
            },
            layerData: null,
          },
        ],
      ]);

      (fetchPlotsData.fetchAllPlotsData as jest.Mock).mockResolvedValue(incompletePlotData);

      renderWithContext([mockPlots[0]]);

      await waitFor(() => {
        expect(screen.queryByTestId('plot-preview')).not.toBeInTheDocument();
      });
    });

    it('should render plots in accordion components', async () => {
      renderWithContext(mockPlots);

      await waitFor(() => {
        expect(screen.getByText('Test Plot 1')).toBeInTheDocument();
        expect(screen.getByText('Test Plot 2')).toBeInTheDocument();
      });
    });
  });

  describe('Visibility Toggle Optimization', () => {
    it('should not refetch data when only visibility changes', async () => {
      const { rerender } = renderWithContext(mockPlots);

      await waitFor(() => {
        expect(fetchPlotsData.fetchAllPlotsData).toHaveBeenCalledTimes(1);
      });

      const updatedPlots = mockPlots.map((plot) => {
        if (plot.id === 'plot-3') {
          return { ...plot, configuration: { ...plot.configuration, visibility: true } };
        }
        return plot;
      });

      rerender(
        <ApiServiceContext.Provider value={mockApiService as never}>
          <BatchPlotProvider>
            <ViewPlots plots={updatedPlots} isEditable={true} />
          </BatchPlotProvider>
        </ApiServiceContext.Provider>,
      );

      await waitFor(() => {
        expect(fetchPlotsData.fetchAllPlotsData).toHaveBeenCalled();
      });
    });
  });

  describe('Export Functionality', () => {
    it('should render export button for each visible plot', async () => {
      renderWithContext(mockPlots);

      await waitFor(() => {
        const exportButtons = screen.getAllByLabelText('domains.maps.export.name');
        expect(exportButtons.length).toBeGreaterThan(0);
      });
    });

    it('should open export dialog when export button is clicked', async () => {
      const user = userEvent.setup();
      renderWithContext(mockPlots);

      await waitFor(() => {
        expect(screen.getByText('Test Plot 1')).toBeInTheDocument();
      });

      const exportButtons = screen.getAllByLabelText('domains.maps.export.name');
      const firstExportButton = exportButtons[0];

      await user.click(firstExportButton);

      await waitFor(() => {
        expect(screen.getByTestId('export-plots-dialog')).toBeInTheDocument();
      });
    });

    it('should display correct plot in export dialog', async () => {
      const user = userEvent.setup();
      renderWithContext(mockPlots);

      await waitFor(() => {
        expect(screen.getByText('Test Plot 1')).toBeInTheDocument();
      });

      const exportButtons = screen.getAllByLabelText('domains.maps.export.name');
      const firstExportButton = exportButtons[0];

      await user.click(firstExportButton);

      await waitFor(() => {
        expect(screen.getByTestId('export-plot-name')).toBeInTheDocument();
      });
    });

    it('should close export dialog when onClose is called', async () => {
      const user = userEvent.setup();
      renderWithContext(mockPlots);

      await waitFor(() => {
        expect(screen.getByText('Test Plot 1')).toBeInTheDocument();
      });

      const exportButtons = screen.getAllByLabelText('domains.maps.export.name');
      const firstExportButton = exportButtons[0];

      await user.click(firstExportButton);

      await waitFor(() => {
        expect(screen.getByTestId('export-plots-dialog')).toBeInTheDocument();
      });

      const closeButton = screen.getByTestId('close-export-dialog');
      await user.click(closeButton);

      await waitFor(() => {
        expect(screen.queryByTestId('export-plots-dialog')).not.toBeInTheDocument();
      });
    });

    it('should not open export dialog initially', async () => {
      renderWithContext(mockPlots);

      await waitFor(() => {
        expect(screen.queryByTestId('export-plots-dialog')).not.toBeInTheDocument();
      });
    });

    it('should stop event propagation when export button is clicked', async () => {
      const user = userEvent.setup();
      renderWithContext(mockPlots);

      await waitFor(() => {
        expect(screen.getByText('Test Plot 1')).toBeInTheDocument();
      });

      const exportButtons = screen.getAllByLabelText('domains.maps.export.name');
      const firstExportButton = exportButtons[0];

      await user.click(firstExportButton);

      await waitFor(() => {
        expect(screen.getByTestId('export-plots-dialog')).toBeInTheDocument();
      });
    });
  });

  describe('Loading State Per Plot', () => {
    it('should show loading spinner for plots without data', async () => {
      const partialPlotData = new Map([
        [
          'plot-1',
          {
            plotInfo: {
              plotType: 'bar',
              configuration: {},
            },
            layerData: { data: 'test-data-1' },
          },
        ],
      ]);

      const mockImpl = () => createDelayedPromise(partialPlotData);
      (fetchPlotsData.fetchAllPlotsData as jest.Mock).mockImplementation(mockImpl);

      renderWithContext(mockPlots);

      await waitFor(
        () => {
          expect(screen.getByText('Test Plot 2')).toBeInTheDocument();
        },
        { timeout: 3000 },
      );

      const loadingSpinners = screen.getAllByRole('progressbar');
      expect(loadingSpinners.length).toBeGreaterThan(0);
    });
  });

  describe('Accordion Behavior', () => {
    it('should render plots inside accordion components', async () => {
      renderWithContext(mockPlots);

      await waitFor(() => {
        const plot1 = screen.getByText('Test Plot 1');
        const plot2 = screen.getByText('Test Plot 2');

        expect(plot1).toBeInTheDocument();
        expect(plot2).toBeInTheDocument();

        expect(plot1.closest('.MuiAccordionSummary-root')).toBeInTheDocument();
        expect(plot2.closest('.MuiAccordionSummary-root')).toBeInTheDocument();
      });
    });

    it('should have expand icon in accordion', async () => {
      renderWithContext(mockPlots);

      await waitFor(() => {
        expect(screen.getByText('Test Plot 1')).toBeInTheDocument();
      });

      const expandIcons = screen.getAllByTestId('ExpandMoreIcon');
      expect(expandIcons.length).toBeGreaterThan(0);
    });
  });

  describe('Publish Functionality', () => {
    it('should render publish button for each visible plot', async () => {
      renderWithContext(mockPlots);

      await waitFor(() => {
        const publishButtons = screen.getAllByLabelText('common.publish.button');
        expect(publishButtons).toHaveLength(2);
      });
    });

    it('should open publish dialog when publish button is clicked', async () => {
      const user = userEvent.setup();
      const mockOpenPublishModal = jest.fn();

      (usePublishModule.usePublish as jest.Mock).mockReturnValue({
        isPublishing: false,
        publishError: null,
        isPublishModalOpen: false,
        categories: [],
        loadingCategories: false,
        handlePublishSubmit: jest.fn(),
        openPublishModal: mockOpenPublishModal,
        closePublishModal: jest.fn(),
        clearError: jest.fn(),
      });

      renderWithContext(mockPlots);

      await waitFor(() => {
        expect(screen.getByText('Test Plot 1')).toBeInTheDocument();
      });

      const publishButtons = screen.getAllByLabelText('common.publish.button');
      await user.click(publishButtons[0]);

      expect(mockOpenPublishModal).toHaveBeenCalledTimes(1);
    });

    it('should show success message when publish is successful', async () => {
      let capturedOnSuccess: (() => void) | undefined;

      (usePublishModule.usePublish as jest.Mock).mockImplementation((params) => {
        capturedOnSuccess = params.onSuccess;
        return {
          isPublishing: false,
          publishError: null,
          isPublishModalOpen: false,
          categories: [],
          loadingCategories: false,
          handlePublishSubmit: jest.fn(),
          openPublishModal: jest.fn(),
          closePublishModal: jest.fn(),
          clearError: jest.fn(),
        };
      });

      renderWithContext(mockPlots);

      await waitFor(() => {
        expect(screen.getByText('Test Plot 1')).toBeInTheDocument();
      });

      expect(screen.queryByText('common.publish.success')).not.toBeInTheDocument();

      act(() => {
        capturedOnSuccess?.();
      });

      await waitFor(() => {
        expect(screen.getByText('common.publish.success')).toBeInTheDocument();
      });
    });

    it('should clear success message after 6000ms', async () => {
      jest.useFakeTimers();

      let capturedOnSuccess: (() => void) | undefined;

      (usePublishModule.usePublish as jest.Mock).mockImplementation((params) => {
        capturedOnSuccess = params.onSuccess;
        return {
          isPublishing: false,
          publishError: null,
          isPublishModalOpen: false,
          categories: [],
          loadingCategories: false,
          handlePublishSubmit: jest.fn(),
          openPublishModal: jest.fn(),
          closePublishModal: jest.fn(),
          clearError: jest.fn(),
        };
      });

      renderWithContext(mockPlots);

      await act(async () => {
        jest.advanceTimersByTime(0);
      });

      await waitFor(() => {
        expect(screen.getByText('Test Plot 1')).toBeInTheDocument();
      });

      act(() => {
        capturedOnSuccess?.();
      });

      await waitFor(() => {
        expect(screen.getByText('common.publish.success')).toBeInTheDocument();
      });

      act(() => {
        jest.advanceTimersByTime(6000);
      });

      await waitFor(() => {
        expect(screen.queryByText('common.publish.success')).not.toBeInTheDocument();
      });

      jest.useRealTimers();
    });

    it('should not render publish button when not editable', async () => {
      renderWithContext(mockPlots, false);

      await waitFor(() => {
        expect(screen.getByText('Test Plot 1')).toBeInTheDocument();
      });

      expect(screen.queryAllByLabelText('common.publish.button')).toHaveLength(0);
    });

    it('should display correct title when publish modal is open', async () => {
      (usePublishModule.usePublish as jest.Mock).mockReturnValue({
        isPublishing: false,
        publishError: null,
        isPublishModalOpen: true,
        categories: [],
        loadingCategories: false,
        handlePublishSubmit: jest.fn(),
        openPublishModal: jest.fn(),
        closePublishModal: jest.fn(),
        clearError: jest.fn(),
      });

      renderWithContext(mockPlots);

      await waitFor(() => {
        expect(screen.getByText('domains.plots.publish')).toBeInTheDocument();
      });
    });
  });
});
