import { render, screen } from '@testing-library/react';
import { ConfigurationModel } from '../../../../src/models/dataLayers.model';
import { PlotType } from '../../../../src/models/plots.model';
import PlotPreview from '../../../../src/pages/Plots/PlotPreview';
import * as plotsUtils from '../../../../src/pages/Plots/plots.utils';

jest.mock('react-plotly.js', () =>
  jest.fn(({ data, layout }) => (
  <div data-testid="plot-component">
      <div data-testid="plot-data">{JSON.stringify(data)}</div>
      <div data-testid="plot-layout">{JSON.stringify(layout)}</div>
    </div>
)));
jest.mock('../../../../src/pages/Plots/plots.utils');

const mockedPlotsUtils = plotsUtils as jest.Mocked<typeof plotsUtils>;

describe('PlotPreview', () => {
  const mockConfiguration: ConfigurationModel = {
    title: 'Test Plot',
    categories: 'Category',
    values: '["Value1", "Value2"]',
  };

  const mockData = [
    { Category: 'A', Value1: 10, Value2: 20 },
    { Category: 'B', Value1: 15, Value2: 25 },
    { Category: 'C', Value1: 30, Value2: 35 },
  ];

  const defaultProps = {
    plotType: 'BAR_DIAGRAM' as PlotType,
    configuration: mockConfiguration,
    data: mockData,
    width: 400,
    height: 400,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('BAR_DIAGRAM rendering', () => {
    it('should render bar diagram with correct data', () => {
      const mockBarData = {
        title: 'Test Bar Chart',
        data: [
          {
            type: 'bar' as const,
            name: 'Value1',
            x: ['A', 'B', 'C'],
            y: [10, 15, 30],
            marker: { color: '#87CEFA' },
          },
          {
            type: 'bar' as const,
            name: 'Value2',
            x: ['A', 'B', 'C'],
            y: [20, 25, 35],
            marker: { color: '#FFB6C1' },
          },
        ],
      };

      mockedPlotsUtils.getBarDiagramData.mockReturnValue(mockBarData);

      render(
        <PlotPreview
          plotType={defaultProps.plotType}
          configuration={defaultProps.configuration}
          data={defaultProps.data}
          width={defaultProps.width}
          height={defaultProps.height}
        />,
      );

      expect(mockedPlotsUtils.getBarDiagramData).toHaveBeenCalledWith(mockConfiguration, mockData);
      expect(screen.getByTestId('plot-component')).toBeInTheDocument();

      const plotData = JSON.parse(screen.getByTestId('plot-data').textContent || '[]');
      expect(plotData).toEqual(mockBarData.data);
    });

    it('should render with custom width and height', () => {
      const mockBarData = {
        title: 'Test Bar Chart',
        data: [],
      };

      mockedPlotsUtils.getBarDiagramData.mockReturnValue(mockBarData);

      render(
        <PlotPreview
          plotType={defaultProps.plotType}
          configuration={defaultProps.configuration}
          data={defaultProps.data}
          width={600}
          height={500}
        />,
      );

      const plotLayout = JSON.parse(screen.getByTestId('plot-layout').textContent || '{}');
      expect(plotLayout.width).toBe(600);
      expect(plotLayout.height).toBe(500);
      expect(plotLayout.title.text).toBe('Test Bar Chart');
      expect(plotLayout.showlegend).toBe(true);
    });
  });

  describe('PIE_CHART rendering', () => {
    it('should render pie chart with correct data', () => {
      const mockPieData = {
        title: 'Test Pie Chart',
        data: [
          {
            type: 'pie' as const,
            labels: ['A', 'B', 'C'],
            values: [10, 15, 30],
            marker: { colors: ['#87CEFA', '#FFB6C1', '#90EE90'] },
          },
        ],
      };

      mockedPlotsUtils.getPieChartData.mockReturnValue(mockPieData);

      render(
        <PlotPreview
          plotType="PIE_CHART"
          configuration={defaultProps.configuration}
          data={defaultProps.data}
          width={defaultProps.width}
          height={defaultProps.height}
        />,
      );

      expect(mockedPlotsUtils.getPieChartData).toHaveBeenCalledWith(mockConfiguration, mockData);
      expect(screen.getByTestId('plot-component')).toBeInTheDocument();

      const plotData = JSON.parse(screen.getByTestId('plot-data').textContent || '[]');
      expect(plotData).toEqual(mockPieData.data);
    });
  });

  describe('Unsupported plot types', () => {
    it('should handle HISTOGRAM plot type (not implemented)', () => {
      render(
        <PlotPreview
          plotType="HISTOGRAM"
          configuration={defaultProps.configuration}
          data={defaultProps.data}
          width={defaultProps.width}
          height={defaultProps.height}
        />,
      );

      expect(screen.getByTestId('plot-component')).toBeInTheDocument();
      const plotData = JSON.parse(screen.getByTestId('plot-data').textContent || '[]');
      expect(plotData).toEqual([]);
    });

    it('should handle SCATTERPLOT plot type (not implemented)', () => {
      render(
        <PlotPreview
          plotType="SCATTERPLOT"
          configuration={defaultProps.configuration}
          data={defaultProps.data}
          width={defaultProps.width}
          height={defaultProps.height}
        />,
      );

      expect(screen.getByTestId('plot-component')).toBeInTheDocument();
      const plotData = JSON.parse(screen.getByTestId('plot-data').textContent || '[]');
      expect(plotData).toEqual([]);
    });

    it('should handle TIME_SERIES_PLOT plot type (not implemented)', () => {
      render(
        <PlotPreview
          plotType="TIME_SERIES_PLOT"
          configuration={defaultProps.configuration}
          data={defaultProps.data}
          width={defaultProps.width}
          height={defaultProps.height}
        />,
      );

      expect(screen.getByTestId('plot-component')).toBeInTheDocument();
      const plotData = JSON.parse(screen.getByTestId('plot-data').textContent || '[]');
      expect(plotData).toEqual([]);
    });

    it('should throw error for completely unsupported plot type', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      expect(() =>
        render(
        <PlotPreview
            plotType={'INVALID_TYPE' as PlotType}
            configuration={defaultProps.configuration}
            data={defaultProps.data}
            width={defaultProps.width}
            height={defaultProps.height}
          />,
      ),
      ).toThrow('Unsupported plot type: INVALID_TYPE');

      consoleSpy.mockRestore();
    });
  });

  describe('Layout configuration', () => {
    it('should render with default dimensions when not specified', () => {
      const mockBarData = {
        title: 'Test Chart',
        data: [],
      };

      mockedPlotsUtils.getBarDiagramData.mockReturnValue(mockBarData);

      render(
        <PlotPreview plotType="BAR_DIAGRAM" configuration={mockConfiguration} data={mockData} />,
      );

      const plotLayout = JSON.parse(screen.getByTestId('plot-layout').textContent || '{}');
      expect(plotLayout.width).toBe(400);
      expect(plotLayout.height).toBe(400);
    });

    it('should handle empty title in configuration', () => {
      const configWithoutTitle = { ...mockConfiguration, title: '' };
      const mockBarData = {
        title: '',
        data: [],
      };

      mockedPlotsUtils.getBarDiagramData.mockReturnValue(mockBarData);

      render(
        <PlotPreview
          plotType={defaultProps.plotType}
          configuration={configWithoutTitle}
          data={defaultProps.data}
          width={defaultProps.width}
          height={defaultProps.height}
        />,
      );

      const plotLayout = JSON.parse(screen.getByTestId('plot-layout').textContent || '{}');
      expect(plotLayout.title.text).toBe('');
    });

    it('should handle undefined title in configuration', () => {
      const mockBarData = {
        title: '',
        data: [],
      };

      mockedPlotsUtils.getBarDiagramData.mockReturnValue(mockBarData);

      render(
        <PlotPreview
          plotType={defaultProps.plotType}
          configuration={defaultProps.configuration}
          data={defaultProps.data}
          width={defaultProps.width}
          height={defaultProps.height}
        />,
      );

      const plotLayout = JSON.parse(screen.getByTestId('plot-layout').textContent || '{}');
      expect(plotLayout.title.text).toBe('');
    });
  });

  describe('Edge cases', () => {
    it('should handle empty data array', () => {
      const mockBarData = {
        title: 'Test Chart',
        data: [],
      };

      mockedPlotsUtils.getBarDiagramData.mockReturnValue(mockBarData);

      render(
        <PlotPreview
          plotType={defaultProps.plotType}
          configuration={defaultProps.configuration}
          data={[]}
          width={defaultProps.width}
          height={defaultProps.height}
        />,
      );

      expect(mockedPlotsUtils.getBarDiagramData).toHaveBeenCalledWith(mockConfiguration, []);
      expect(screen.getByTestId('plot-component')).toBeInTheDocument();
    });

    it('should handle empty configuration', () => {
      const emptyConfig: ConfigurationModel = {};
      const mockBarData = {
        title: '',
        data: [],
      };

      mockedPlotsUtils.getBarDiagramData.mockReturnValue(mockBarData);

      render(
        <PlotPreview
          plotType={defaultProps.plotType}
          configuration={emptyConfig}
          data={defaultProps.data}
          width={defaultProps.width}
          height={defaultProps.height}
        />,
      );

      expect(mockedPlotsUtils.getBarDiagramData).toHaveBeenCalledWith(emptyConfig, mockData);
      expect(screen.getByTestId('plot-component')).toBeInTheDocument();
    });
  });
});
