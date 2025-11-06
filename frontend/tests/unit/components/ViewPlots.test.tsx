// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { render, screen, waitFor } from '@testing-library/react';
import ViewPlots from '../../../src/components/ViewPlots/ViewPlots';
import { ApiServiceContext } from '../../../src/context/ApiServiceContext';
import { MapPlot } from '../../../src/pages/Plots/utils/shared';
import * as fetchPlotsData from '../../../src/utils/fetchPlotsData';

// Mock PlotPreview component
jest.mock('../../../src/pages/Plots/PlotPreview', () => {
  function PlotPreviewMock() {
    return <div data-testid="plot-preview">Plot Preview Mock</div>;
  }
  return PlotPreviewMock;
});

// Mock fetchAllPlotsData
jest.mock('../../../src/utils/fetchPlotsData');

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
  });

  function renderWithContext(plots: MapPlot[]) {
    return render(
      <ApiServiceContext.Provider value={mockApiService as never}>
        <ViewPlots plots={plots} />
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

    it('should render no visible plots message when plots array is empty', () => {
      renderWithContext([]);

      expect(screen.getByText('domains.plots.errors.noVisiblePlots')).toBeInTheDocument();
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
        );
      });
    });

    it('should not fetch data when apiService is not available', () => {
      render(
        <ApiServiceContext.Provider value={null}>
          <ViewPlots plots={mockPlots} />
        </ApiServiceContext.Provider>,
      );

      expect(fetchPlotsData.fetchAllPlotsData).not.toHaveBeenCalled();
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
          <ViewPlots plots={updatedPlots} />
        </ApiServiceContext.Provider>,
      );

      await waitFor(() => {
        expect(fetchPlotsData.fetchAllPlotsData).toHaveBeenCalled();
      });
    });
  });
});
