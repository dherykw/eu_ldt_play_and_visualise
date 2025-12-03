// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildChartConfiguration,
  buildScalesConfig,
  buildTooltipConfig,
} from '../../../../../src/services/plots/configuration/plotConfiguration';
import * as barChartGenerator from '../../../../../src/services/plots/generators/barChartGenerator';
import * as histogramGenerator from '../../../../../src/services/plots/generators/histogramGenerator';
import * as pieChartGenerator from '../../../../../src/services/plots/generators/pieChartGenerator';
import * as scatterGenerator from '../../../../../src/services/plots/generators/scatterGenerator';
import * as timeSeriesGenerator from '../../../../../src/services/plots/generators/timeSeriesGenerator';
import {
  PlotAssociationType,
  PlotType,
} from '../../../../../src/types/plots.type';

vi.mock(
  '../../../../../src/services/plots/generators/barChartGenerator',
  () => ({
    default: vi.fn(),
  })
);
vi.mock(
  '../../../../../src/services/plots/generators/histogramGenerator',
  () => ({
    default: vi.fn(),
  })
);
vi.mock(
  '../../../../../src/services/plots/generators/pieChartGenerator',
  () => ({
    default: vi.fn(),
  })
);
vi.mock(
  '../../../../../src/services/plots/generators/scatterGenerator',
  () => ({
    default: vi.fn(),
  })
);
vi.mock(
  '../../../../../src/services/plots/generators/timeSeriesGenerator',
  () => ({
    default: vi.fn(),
  })
);

describe('buildChartConfiguration', () => {
  const mockPlot = {
    name: 'Test Plot',
    associationType: PlotAssociationType.LAYER,
    plotType: PlotType.BAR_DIAGRAM,
    configuration: {
      categoryField: 'category',
      valueFields: ['value1'],
      title: 'Test Chart',
    },
  };

  const mockData = [
    { category: 'A', value1: 10 },
    { category: 'B', value1: 20 },
    { category: 'C', value1: 15 },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('error handling', () => {
    it('should throw error when data is null', () => {
      expect(() => {
        buildChartConfiguration(mockPlot, null as any);
      }).toThrow('No data available for plot');
    });

    it('should throw error when data is undefined', () => {
      expect(() => {
        buildChartConfiguration(mockPlot, undefined as any);
      }).toThrow('No data available for plot');
    });

    it('should throw error when data is not an array', () => {
      expect(() => {
        buildChartConfiguration(mockPlot, { invalid: 'data' } as any);
      }).toThrow('No data available for plot');
    });

    it('should throw error when data is an empty array', () => {
      expect(() => {
        buildChartConfiguration(mockPlot, []);
      }).toThrow('No data available for plot');
    });

    it('should throw error for unsupported plot type', () => {
      const invalidPlot = {
        ...mockPlot,
        plotType: 'INVALID_TYPE' as any,
      };

      expect(() => {
        buildChartConfiguration(invalidPlot, mockData);
      }).toThrow('Unsupported plot type: INVALID_TYPE');
    });
  });

  describe('BAR_DIAGRAM configuration', () => {
    it('should call bar chart generator and return valid configuration', () => {
      const mockGeneratorResult = {
        type: 'bar' as const,
        title: 'Test Bar Chart',
        labels: ['A', 'B', 'C'],
        datasets: [
          {
            label: 'Value 1',
            data: [10, 20, 15],
            backgroundColor: '#3498db',
            borderColor: '#2980b9',
            borderWidth: 1,
          },
        ],
        xAxisTitle: 'Category',
        yAxisTitle: 'Value',
      };

      vi.mocked(barChartGenerator.default).mockReturnValue(mockGeneratorResult);

      const result = buildChartConfiguration(mockPlot, mockData);

      expect(barChartGenerator.default).toHaveBeenCalledWith(
        mockPlot,
        mockData
      );
      expect(result.type).toBe('bar');
      expect(result.data.labels).toEqual(['A', 'B', 'C']);
      expect(result.data.datasets).toHaveLength(1);
      expect(result.options?.plugins?.title).toBeDefined();
      expect(result.options?.plugins?.title?.text).toBe('Test Bar Chart');
      expect(result.options?.plugins?.legend).toBeDefined();
      expect(result.options?.scales).toBeDefined();
    });

    it('should configure horizontal bar chart when indexAxis is y', () => {
      const mockGeneratorResult = {
        type: 'bar' as const,
        title: 'Horizontal Bar Chart',
        labels: ['A', 'B', 'C'],
        datasets: [
          {
            label: 'Value',
            data: [10, 20, 15],
            backgroundColor: '#3498db',
            borderColor: '#2980b9',
            borderWidth: 1,
          },
        ],
        xAxisTitle: 'Value',
        yAxisTitle: 'Category',
        indexAxis: 'y' as const,
      };

      vi.mocked(barChartGenerator.default).mockReturnValue(mockGeneratorResult);

      const result = buildChartConfiguration(mockPlot, mockData);

      expect(result.options?.indexAxis).toBe('y');
    });
  });

  describe('PIE_CHART configuration', () => {
    it('should call pie chart generator and return valid configuration', () => {
      const piePlot = {
        ...mockPlot,
        plotType: PlotType.PIE_CHART,
      };

      const mockGeneratorResult = {
        type: 'pie' as const,
        title: 'Test Pie Chart',
        labels: ['A', 'B', 'C'],
        datasets: [
          {
            label: 'Distribution',
            data: [10, 20, 15],
            backgroundColor: ['#3498db', '#e74c3c', '#2ecc71'],
            borderColor: ['#ffffff', '#ffffff', '#ffffff'],
            borderWidth: 2,
          },
        ],
      };

      vi.mocked(pieChartGenerator.default).mockReturnValue(mockGeneratorResult);

      const result = buildChartConfiguration(piePlot, mockData);

      expect(pieChartGenerator.default).toHaveBeenCalledWith(piePlot, mockData);
      expect(result.type).toBe('pie');
      expect(result.options?.plugins?.legend?.position).toBe('right');
      expect(result.options?.plugins?.tooltip?.callbacks?.label).toBeDefined();
      expect(result.options?.scales).toBeUndefined();
    });

    it('should configure tooltip with percentage for pie chart', () => {
      const piePlot = {
        ...mockPlot,
        plotType: PlotType.PIE_CHART,
      };

      const mockGeneratorResult = {
        type: 'pie' as const,
        title: 'Test Pie Chart',
        labels: ['A', 'B', 'C'],
        datasets: [
          {
            label: 'Distribution',
            data: [10, 20, 15],
            backgroundColor: ['#3498db', '#e74c3c', '#2ecc71'],
            borderColor: ['#ffffff', '#ffffff', '#ffffff'],
            borderWidth: 2,
          },
        ],
      };

      vi.mocked(pieChartGenerator.default).mockReturnValue(mockGeneratorResult);

      const result = buildChartConfiguration(piePlot, mockData);

      expect(result.options?.plugins?.tooltip?.enabled).toBe(true);
      expect(result.options?.plugins?.tooltip?.callbacks?.label).toBeTypeOf(
        'function'
      );
    });

    it('should execute pie chart tooltip callback and format percentage correctly', () => {
      const piePlot = {
        ...mockPlot,
        plotType: PlotType.PIE_CHART,
      };

      const mockGeneratorResult = {
        type: 'pie' as const,
        title: 'Test Pie Chart',
        labels: ['Category A', 'Category B', 'Category C'],
        datasets: [
          {
            label: 'Distribution',
            data: [10, 20, 15],
            backgroundColor: ['#3498db', '#e74c3c', '#2ecc71'],
            borderColor: ['#ffffff', '#ffffff', '#ffffff'],
            borderWidth: 2,
          },
        ],
      };

      vi.mocked(pieChartGenerator.default).mockReturnValue(mockGeneratorResult);

      const result = buildChartConfiguration(piePlot, mockData);
      const tooltipCallback = result.options?.plugins?.tooltip?.callbacks
        ?.label as any;

      // Test the tooltip callback with a sample context
      const mockContext = {
        label: 'Category A',
        parsed: 10,
        dataset: {
          data: [10, 20, 15],
        },
      };

      const formattedLabel = tooltipCallback?.(mockContext);
      expect(formattedLabel).toBe('Category A: 10 (22.2%)');
    });

    it('should not include scales for pie chart', () => {
      const piePlot = {
        ...mockPlot,
        plotType: PlotType.PIE_CHART,
      };

      const mockGeneratorResult = {
        type: 'pie' as const,
        title: 'Test Pie Chart',
        labels: ['A', 'B', 'C'],
        datasets: [
          {
            label: 'Distribution',
            data: [10, 20, 15],
            backgroundColor: ['#3498db', '#e74c3c', '#2ecc71'],
            borderColor: ['#ffffff', '#ffffff', '#ffffff'],
            borderWidth: 2,
          },
        ],
      };

      vi.mocked(pieChartGenerator.default).mockReturnValue(mockGeneratorResult);

      const result = buildChartConfiguration(piePlot, mockData);

      expect(result.options?.scales).toBeUndefined();
    });
  });

  describe('HISTOGRAM configuration', () => {
    it('should call histogram generator and return valid configuration', () => {
      const histogramPlot = {
        ...mockPlot,
        plotType: PlotType.HISTOGRAM,
      };

      const mockGeneratorResult = {
        type: 'bar' as const,
        title: 'Test Histogram',
        labels: ['0-10', '10-20', '20-30'],
        datasets: [
          {
            label: 'Frequency',
            data: [5, 8, 3],
            backgroundColor: '#3498db',
            borderColor: '#2980b9',
            borderWidth: 1,
            barPercentage: 1,
            categoryPercentage: 1,
          },
        ],
        xAxisTitle: 'Range',
        yAxisTitle: 'Frequency',
      };

      vi.mocked(histogramGenerator.default).mockReturnValue(
        mockGeneratorResult
      );

      const result = buildChartConfiguration(histogramPlot, mockData);

      expect(histogramGenerator.default).toHaveBeenCalledWith(
        histogramPlot,
        mockData
      );
      expect(result.type).toBe('bar');
      expect(
        (result.options?.scales?.y as unknown as { beginAtZero: boolean })
          ?.beginAtZero
      ).toBe(true);
    });
  });

  describe('SCATTERPLOT configuration', () => {
    it('should call scatter generator and return valid configuration', () => {
      const scatterPlot = {
        ...mockPlot,
        plotType: PlotType.SCATTERPLOT,
      };

      const mockGeneratorResult = {
        type: 'scatter' as const,
        title: 'Test Scatter Plot',
        labels: [],
        datasets: [
          {
            label: 'Data Points',
            data: [
              { x: 1, y: 2 },
              { x: 2, y: 3 },
              { x: 3, y: 5 },
            ],
            backgroundColor: '#3498db',
            borderColor: '#2980b9',
            pointRadius: 5,
            pointHoverRadius: 7,
          },
        ],
        xAxisTitle: 'X Value',
        yAxisTitle: 'Y Value',
      };

      vi.mocked(scatterGenerator.default).mockReturnValue(mockGeneratorResult);

      const result = buildChartConfiguration(scatterPlot, mockData);

      expect(scatterGenerator.default).toHaveBeenCalledWith(
        scatterPlot,
        mockData
      );
      expect(result.type).toBe('scatter');
      expect(result.options?.scales?.x?.type).toBe('linear');
      expect(result.options?.scales?.y?.type).toBe('linear');
    });

    it('should configure scales with axis titles for scatter plot', () => {
      const scatterPlot = {
        ...mockPlot,
        plotType: PlotType.SCATTERPLOT,
      };

      const timeSeriesMockData = [
        { date: '2024-01-01', value: 10 },
        { date: '2024-01-02', value: 15 },
        { date: '2024-01-03', value: 12 },
      ];

      const mockGeneratorResult = {
        type: 'scatter' as const,
        title: 'Scatter with Titles',
        labels: [],
        datasets: [
          {
            label: 'Points',
            data: [{ x: 1, y: 2 }],
            backgroundColor: '#3498db',
            borderColor: '#2980b9',
            pointRadius: 5,
            pointHoverRadius: 7,
          },
        ],
        xAxisTitle: 'Custom X',
        yAxisTitle: 'Custom Y',
      };

      vi.mocked(scatterGenerator.default).mockReturnValue(mockGeneratorResult);

      const result = buildChartConfiguration(scatterPlot, timeSeriesMockData);
      const scales = result.options?.scales as any;

      expect(scales?.x?.title?.display).toBe(true);
      expect(scales?.x?.title?.text).toBe('Custom X');
      expect(scales?.y?.title?.display).toBe(true);
      expect(scales?.y?.title?.text).toBe('Custom Y');
    });
  });

  describe('TIME_SERIES_PLOT configuration', () => {
    it('should call time series generator and return valid configuration', () => {
      const timeSeriesPlot = {
        ...mockPlot,
        plotType: PlotType.TIME_SERIES_PLOT,
      };

      const mockGeneratorResult = {
        type: 'line' as const,
        title: 'Test Time Series',
        labels: ['2024-01-01', '2024-01-02', '2024-01-03'],
        datasets: [
          {
            label: 'Value over time',
            data: [10, 15, 12],
            borderColor: '#3498db',
            backgroundColor: 'rgba(52, 152, 219, 0.1)',
            fill: true,
            tension: 0.4,
            borderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
          },
        ],
        xAxisTitle: 'Date',
        yAxisTitle: 'Value',
      };

      vi.mocked(timeSeriesGenerator.default).mockReturnValue(
        mockGeneratorResult
      );

      const result = buildChartConfiguration(timeSeriesPlot, mockData);

      expect(timeSeriesGenerator.default).toHaveBeenCalledWith(
        timeSeriesPlot,
        mockData
      );
      expect(result.type).toBe('line');
      expect(result.data.labels).toHaveLength(3);
    });
  });

  describe('chart options configuration', () => {
    beforeEach(() => {
      const mockGeneratorResult = {
        type: 'bar' as const,
        title: 'Test Chart',
        labels: ['A', 'B'],
        datasets: [
          {
            label: 'Data',
            data: [10, 20],
            backgroundColor: '#3498db',
            borderColor: '#2980b9',
            borderWidth: 1,
          },
        ],
        xAxisTitle: 'X',
        yAxisTitle: 'Y',
      };

      vi.mocked(barChartGenerator.default).mockReturnValue(mockGeneratorResult);
    });

    it('should set responsive to false', () => {
      const result = buildChartConfiguration(mockPlot, mockData);
      expect(result.options?.responsive).toBe(false);
    });

    it('should disable animation', () => {
      const result = buildChartConfiguration(mockPlot, mockData);
      expect(result.options?.animation).toBe(false);
    });

    it('should maintain aspect ratio', () => {
      const result = buildChartConfiguration(mockPlot, mockData);
      expect(result.options?.maintainAspectRatio).toBe(true);
    });

    it('should configure title with correct styling', () => {
      const result = buildChartConfiguration(mockPlot, mockData);
      const title = result.options?.plugins?.title;

      expect(title?.display).toBe(true);
      expect((title?.font as unknown as { size: number })?.size).toBe(16);
      expect((title?.font as unknown as { weight: string })?.weight).toBe(
        'bold'
      );
      expect(
        (title?.padding as unknown as { top: number; bottom: number })?.top
      ).toBe(10);
      expect(
        (title?.padding as unknown as { top: number; bottom: number })?.bottom
      ).toBe(10);
    });

    it('should show legend for bar chart with multiple datasets', () => {
      const mockGeneratorResult = {
        type: 'bar' as const,
        title: 'Test Chart',
        labels: ['A', 'B'],
        datasets: [
          {
            label: 'Series 1',
            data: [10, 20],
            backgroundColor: '#3498db',
            borderColor: '#2980b9',
            borderWidth: 1,
          },
          {
            label: 'Series 2',
            data: [15, 25],
            backgroundColor: '#e74c3c',
            borderColor: '#c0392b',
            borderWidth: 1,
          },
        ],
        xAxisTitle: 'X',
        yAxisTitle: 'Y',
      };

      vi.mocked(barChartGenerator.default).mockReturnValue(mockGeneratorResult);

      const result = buildChartConfiguration(mockPlot, mockData);
      const legend = result.options?.plugins?.legend;

      expect(legend?.display).toBe(true);
      expect(legend?.position).toBe('top');
    });

    it('should configure scales with grid settings for non-pie charts', () => {
      const result = buildChartConfiguration(mockPlot, mockData);
      const scales = result.options?.scales;

      expect(scales?.x?.grid?.display).toBe(false);
      expect(scales?.y?.grid?.display).toBe(true);
      expect(scales?.y?.grid?.color).toBe('rgba(0, 0, 0, 0.1)');
      expect(
        (scales?.y as unknown as { beginAtZero: boolean })?.beginAtZero
      ).toBe(true);
    });

    it('should show axis titles when provided', () => {
      const result = buildChartConfiguration(mockPlot, mockData);
      const scales = result.options?.scales;

      expect(
        (scales?.x as unknown as { title: { display: boolean; text: string } })
          ?.title?.display
      ).toBe(true);
      expect(
        (scales?.x as unknown as { title: { display: boolean; text: string } })
          ?.title?.text
      ).toBe('X');
      expect(
        (scales?.y as unknown as { title: { display: boolean; text: string } })
          ?.title?.display
      ).toBe(true);
      expect(
        (scales?.y as unknown as { title: { display: boolean; text: string } })
          ?.title?.text
      ).toBe('Y');
    });

    it('should hide axis titles when not provided', () => {
      const mockGeneratorResult = {
        type: 'bar' as const,
        title: 'Test Chart',
        labels: ['A', 'B'],
        datasets: [
          {
            label: 'Data',
            data: [10, 20],
            backgroundColor: '#3498db',
            borderColor: '#2980b9',
            borderWidth: 1,
          },
        ],
        xAxisTitle: '',
        yAxisTitle: '',
      };

      vi.mocked(barChartGenerator.default).mockReturnValue(mockGeneratorResult);

      const result = buildChartConfiguration(mockPlot, mockData);
      const scales = result.options?.scales;

      expect(
        (scales?.x as unknown as { title: { display: boolean } })?.title
          ?.display
      ).toBe(false);
      expect(
        (scales?.y as unknown as { title: { display: boolean } })?.title
          ?.display
      ).toBe(false);
    });
  });

  describe('legend visibility', () => {
    it('should hide legend for bar chart with single dataset', () => {
      const mockGeneratorResult = {
        type: 'bar' as const,
        title: 'Single Series Bar Chart',
        labels: ['A', 'B', 'C'],
        datasets: [
          {
            label: 'Value',
            data: [10, 20, 15],
            backgroundColor: ['#3498db', '#e74c3c', '#2ecc71'],
            borderColor: ['#2980b9', '#c0392b', '#27ae60'],
            borderWidth: 1,
          },
        ],
        xAxisTitle: 'Category',
        yAxisTitle: 'Value',
      };

      vi.mocked(barChartGenerator.default).mockReturnValue(mockGeneratorResult);

      const result = buildChartConfiguration(mockPlot, mockData);
      const legend = result.options?.plugins?.legend;

      expect(legend?.display).toBe(false);
    });

    it('should hide legend for histogram (always single dataset)', () => {
      const histogramPlot = {
        ...mockPlot,
        plotType: PlotType.HISTOGRAM,
      };

      const mockGeneratorResult = {
        type: 'bar' as const,
        title: 'Test Histogram',
        labels: ['0-10', '10-20', '20-30'],
        datasets: [
          {
            label: 'Frequency',
            data: [5, 8, 3],
            backgroundColor: '#3498db',
            borderColor: '#2980b9',
            borderWidth: 1,
            barPercentage: 1,
            categoryPercentage: 1,
          },
        ],
        xAxisTitle: 'Range',
        yAxisTitle: 'Frequency',
      };

      vi.mocked(histogramGenerator.default).mockReturnValue(
        mockGeneratorResult
      );

      const result = buildChartConfiguration(histogramPlot, mockData);
      const legend = result.options?.plugins?.legend;

      expect(legend?.display).toBe(false);
    });

    it('should show legend for pie chart', () => {
      const piePlot = {
        ...mockPlot,
        plotType: PlotType.PIE_CHART,
      };

      const mockGeneratorResult = {
        type: 'pie' as const,
        title: 'Test Pie Chart',
        labels: ['A (22.2%)', 'B (44.4%)', 'C (33.3%)'],
        datasets: [
          {
            label: 'Distribution',
            data: [10, 20, 15],
            backgroundColor: ['#3498db', '#e74c3c', '#2ecc71'],
            borderColor: ['#ffffff', '#ffffff', '#ffffff'],
            borderWidth: 2,
          },
        ],
      };

      vi.mocked(pieChartGenerator.default).mockReturnValue(mockGeneratorResult);

      const result = buildChartConfiguration(piePlot, mockData);
      const legend = result.options?.plugins?.legend;

      expect(legend?.display).toBe(true);
      expect(legend?.position).toBe('right');
    });

    it('should hide legend for scatter plot', () => {
      const scatterPlot = {
        ...mockPlot,
        plotType: PlotType.SCATTERPLOT,
      };

      const mockGeneratorResult = {
        type: 'scatter' as const,
        title: 'Test Scatter Plot',
        labels: [],
        datasets: [
          {
            label: 'Data Points',
            data: [
              { x: 1, y: 2 },
              { x: 2, y: 3 },
              { x: 3, y: 5 },
            ],
            backgroundColor: '#3498db',
            borderColor: '#2980b9',
            pointRadius: 5,
            pointHoverRadius: 7,
          },
        ],
        xAxisTitle: 'X Value',
        yAxisTitle: 'Y Value',
      };

      vi.mocked(scatterGenerator.default).mockReturnValue(mockGeneratorResult);

      const result = buildChartConfiguration(scatterPlot, mockData);
      const legend = result.options?.plugins?.legend;

      expect(legend?.display).toBe(false);
    });

    it('should hide legend for scatter plot even with multiple series (colorBy)', () => {
      const scatterPlot = {
        ...mockPlot,
        plotType: PlotType.SCATTERPLOT,
        configuration: {
          xAxis: 'x',
          yAxis: 'y',
          colorBy: 'category',
        },
      };

      const mockGeneratorResult = {
        type: 'scatter' as const,
        title: 'Scatter with Categories',
        labels: [],
        datasets: [
          {
            label: 'Category A',
            data: [{ x: 1, y: 2 }],
            backgroundColor: '#3498db',
            borderColor: '#2980b9',
            pointRadius: 5,
            pointHoverRadius: 7,
          },
          {
            label: 'Category B',
            data: [{ x: 2, y: 3 }],
            backgroundColor: '#e74c3c',
            borderColor: '#c0392b',
            pointRadius: 5,
            pointHoverRadius: 7,
          },
        ],
        xAxisTitle: 'X',
        yAxisTitle: 'Y',
      };

      vi.mocked(scatterGenerator.default).mockReturnValue(mockGeneratorResult);

      const result = buildChartConfiguration(scatterPlot, mockData);
      const legend = result.options?.plugins?.legend;

      expect(legend?.display).toBe(false);
    });

    it('should hide legend for time series plot with single series', () => {
      const timeSeriesPlot = {
        ...mockPlot,
        plotType: PlotType.TIME_SERIES_PLOT,
      };

      const mockGeneratorResult = {
        type: 'line' as const,
        title: 'Test Time Series',
        labels: ['2024-01-01', '2024-01-02', '2024-01-03'],
        datasets: [
          {
            label: 'Value over time',
            data: [10, 15, 12],
            borderColor: '#3498db',
            backgroundColor: 'rgba(52, 152, 219, 0.1)',
            fill: false,
            tension: 0.4,
            borderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
          },
        ],
        xAxisTitle: 'Date',
        yAxisTitle: 'Value',
      };

      vi.mocked(timeSeriesGenerator.default).mockReturnValue(
        mockGeneratorResult
      );

      const result = buildChartConfiguration(timeSeriesPlot, mockData);
      const legend = result.options?.plugins?.legend;

      expect(legend?.display).toBe(false);
    });

    it('should show legend for time series with multiple series', () => {
      const timeSeriesPlot = {
        ...mockPlot,
        plotType: PlotType.TIME_SERIES_PLOT,
        configuration: {
          categories: 'date',
          values: ['value1', 'value2'],
        },
      };

      const mockGeneratorResult = {
        type: 'line' as const,
        title: 'Multi-Series Time Series',
        labels: ['2024-01-01', '2024-01-02'],
        datasets: [
          {
            label: 'Series 1',
            data: [10, 15],
            borderColor: '#3498db',
            backgroundColor: 'rgba(52, 152, 219, 0.1)',
            fill: false,
            tension: 0.4,
            borderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
          },
          {
            label: 'Series 2',
            data: [12, 18],
            borderColor: '#e74c3c',
            backgroundColor: 'rgba(231, 76, 60, 0.1)',
            fill: false,
            tension: 0.4,
            borderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
          },
        ],
        xAxisTitle: 'Date',
        yAxisTitle: 'Value',
      };

      vi.mocked(timeSeriesGenerator.default).mockReturnValue(
        mockGeneratorResult
      );

      const result = buildChartConfiguration(timeSeriesPlot, mockData);
      const legend = result.options?.plugins?.legend;

      expect(legend?.display).toBe(true);
      expect(legend?.position).toBe('top');
    });
  });

  describe('edge cases', () => {
    it('should handle data with single item', () => {
      const singleItemData = [{ category: 'A', value1: 10 }];

      const mockGeneratorResult = {
        type: 'bar' as const,
        title: 'Single Item',
        labels: ['A'],
        datasets: [
          {
            label: 'Value',
            data: [10],
            backgroundColor: '#3498db',
            borderColor: '#2980b9',
            borderWidth: 1,
          },
        ],
        xAxisTitle: 'Category',
        yAxisTitle: 'Value',
      };

      vi.mocked(barChartGenerator.default).mockReturnValue(mockGeneratorResult);

      const result = buildChartConfiguration(mockPlot, singleItemData);

      expect(result.data.labels).toHaveLength(1);
      expect(result.data.datasets[0].data).toHaveLength(1);
    });

    it('should handle large datasets', () => {
      const largeData = Array.from({ length: 1000 }, (_, i) => ({
        category: `Cat${i}`,
        value1: i * 10,
      }));

      const mockGeneratorResult = {
        type: 'bar' as const,
        title: 'Large Dataset',
        labels: largeData.map((item) => item.category),
        datasets: [
          {
            label: 'Value',
            data: largeData.map((item) => item.value1),
            backgroundColor: '#3498db',
            borderColor: '#2980b9',
            borderWidth: 1,
          },
        ],
        xAxisTitle: 'Category',
        yAxisTitle: 'Value',
      };

      vi.mocked(barChartGenerator.default).mockReturnValue(mockGeneratorResult);

      const result = buildChartConfiguration(mockPlot, largeData);

      expect(result.data.labels).toHaveLength(1000);
      expect(result.data.datasets[0].data).toHaveLength(1000);
    });
  });
});

describe('buildScalesConfig', () => {
  it('should return undefined for pie charts', () => {
    const result = buildScalesConfig('pie');
    expect(result).toBeUndefined();
  });

  it('should configure scatter plot with both axis titles', () => {
    const result = buildScalesConfig('scatter', 'X Axis', 'Y Axis') as any;
    expect(result.x.type).toBe('linear');
    expect(result.x.title.display).toBe(true);
    expect(result.x.title.text).toBe('X Axis');
    expect(result.y.type).toBe('linear');
    expect(result.y.title.display).toBe(true);
    expect(result.y.title.text).toBe('Y Axis');
  });

  it('should configure scatter plot without x axis title', () => {
    const result = buildScalesConfig('scatter', undefined, 'Y Axis') as any;
    expect(result.x.title.display).toBe(false);
    expect(result.x.title.text).toBe('');
    expect(result.y.title.display).toBe(true);
    expect(result.y.title.text).toBe('Y Axis');
  });

  it('should configure scatter plot without y axis title', () => {
    const result = buildScalesConfig('scatter', 'X Axis', undefined) as any;
    expect(result.x.title.display).toBe(true);
    expect(result.x.title.text).toBe('X Axis');
    expect(result.y.title.display).toBe(false);
    expect(result.y.title.text).toBe('');
  });

  it('should configure scatter plot without any axis titles', () => {
    const result = buildScalesConfig('scatter', undefined, undefined) as any;
    expect(result.x.title.display).toBe(false);
    expect(result.x.title.text).toBe('');
    expect(result.y.title.display).toBe(false);
    expect(result.y.title.text).toBe('');
  });

  it('should configure bar chart with both axis titles', () => {
    const result = buildScalesConfig('bar', 'Categories', 'Values') as any;
    expect(result.x.title.display).toBe(true);
    expect(result.x.title.text).toBe('Categories');
    expect(result.x.grid.display).toBe(false);
    expect(result.y.beginAtZero).toBe(true);
    expect(result.y.title.display).toBe(true);
    expect(result.y.title.text).toBe('Values');
    expect(result.y.grid.display).toBe(true);
    expect(result.y.grid.color).toBe('rgba(0, 0, 0, 0.1)');
  });

  it('should configure bar chart without x axis title', () => {
    const result = buildScalesConfig('bar', undefined, 'Values') as any;
    expect(result.x.title.display).toBe(false);
    expect(result.x.title.text).toBe('');
    expect(result.y.title.display).toBe(true);
    expect(result.y.title.text).toBe('Values');
  });

  it('should configure bar chart without y axis title', () => {
    const result = buildScalesConfig('bar', 'Categories', undefined) as any;
    expect(result.x.title.display).toBe(true);
    expect(result.x.title.text).toBe('Categories');
    expect(result.y.title.display).toBe(false);
    expect(result.y.title.text).toBe('');
  });

  it('should configure bar chart without any axis titles', () => {
    const result = buildScalesConfig('bar', undefined, undefined) as any;
    expect(result.x.title.display).toBe(false);
    expect(result.x.title.text).toBe('');
    expect(result.y.title.display).toBe(false);
    expect(result.y.title.text).toBe('');
    expect(result.y.beginAtZero).toBe(true);
    expect(result.y.grid.display).toBe(true);
  });
});

describe('buildTooltipConfig', () => {
  it('should configure tooltip with percentage for pie chart', () => {
    const config = buildTooltipConfig('pie') as any;
    expect(config.enabled).toBe(true);
    expect(config.callbacks.label).toBeDefined();

    const mockContext = {
      label: 'Slice A',
      parsed: 10,
      dataset: { data: [10, 20, 15] },
    };
    const label = config.callbacks.label(mockContext);
    expect(label).toBe('Slice A: 10 (22.2%)');
  });

  it('should handle null label in pie chart tooltip', () => {
    const config = buildTooltipConfig('pie') as any;
    const mockContext = {
      label: null,
      parsed: 5,
      dataset: { data: [10, 20, 15] },
    };
    const label = config.callbacks.label(mockContext);
    expect(label).toBe(': 5 (11.1%)');
  });

  it('should configure basic tooltip for non-pie charts', () => {
    const config = buildTooltipConfig('bar');
    expect(config.enabled).toBe(true);
    expect((config as any).callbacks).toBeUndefined();
  });
});
