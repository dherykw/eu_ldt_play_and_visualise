// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { render, screen } from '@testing-library/react';
import Plot from 'react-plotly.js';
import { ConfigurationModel, PlotType } from '../../../../src/models/plots.model';
import PlotPreview from '../../../../src/pages/Plots/PlotPreview';
import getBarDiagramData from '../../../../src/pages/Plots/utils/barDiagram/BarDiagramDataProcessor';
import getHistogramChartData from '../../../../src/pages/Plots/utils/histogram/HistrogramDataProcessor';
import getPieChartData from '../../../../src/pages/Plots/utils/pieChart/PieChartDataProcessor';
import getScatterPlotData from '../../../../src/pages/Plots/utils/scatterPlot/ScatterPlotDataProcessor';
import { DataItem } from '../../../../src/pages/Plots/utils/shared';
import getTimeSeriesPlotData from '../../../../src/pages/Plots/utils/timeSeries/TimeSeriesDataProcessor';

// Mock react-plotly.js
jest.mock('react-plotly.js', () => ({
  __esModule: true,
  default: jest.fn(({ data, layout }) => (
    <div data-testid="plotly-mock">
      <div data-testid="plotly-data">{JSON.stringify(data)}</div>
      <div data-testid="plotly-layout">{JSON.stringify(layout)}</div>
    </div>
  )),
}));

// Mock the data processor utilities
jest.mock('../../../../src/pages/Plots/utils/barDiagram/BarDiagramDataProcessor', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    title: 'Bar Chart Title',
    data: [{ x: ['A', 'B'], y: [1, 2], type: 'bar' }],
    xAxisTitle: 'X Axis',
    yAxisTitle: 'Y Axis',
  })),
}));

jest.mock('../../../../src/pages/Plots/utils/pieChart/PieChartDataProcessor', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    title: 'Pie Chart Title',
    data: [{ labels: ['A', 'B'], values: [1, 2], type: 'pie' }],
  })),
}));

jest.mock('../../../../src/pages/Plots/utils/histogram/HistrogramDataProcessor', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    title: 'Histogram Title',
    data: [{ x: [1, 2, 3], type: 'histogram' }],
    xAxisTitle: 'X Axis',
    yAxisTitle: 'Y Axis',
  })),
}));

jest.mock('../../../../src/pages/Plots/utils/scatterPlot/ScatterPlotDataProcessor', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    title: 'Scatter Plot Title',
    data: [{ x: [1, 2], y: [3, 4], type: 'scatter' }],
    xAxisTitle: 'X Axis',
    yAxisTitle: 'Y Axis',
  })),
}));

jest.mock('../../../../src/pages/Plots/utils/timeSeries/TimeSeriesDataProcessor', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    title: 'Time Series Title',
    data: [{ x: ['2023-01-01', '2023-01-02'], y: [10, 20], type: 'scatter' }],
    xAxisTitle: 'Time',
    yAxisTitle: 'Value',
  })),
}));

const mockedPlot = Plot as jest.Mock;
const mockedGetBarDiagramData = getBarDiagramData as jest.MockedFunction<typeof getBarDiagramData>;
const mockedGetPieChartData = getPieChartData as jest.MockedFunction<typeof getPieChartData>;
const mockedGetHistogramChartData = getHistogramChartData as jest.MockedFunction<
  typeof getHistogramChartData
>;
const mockedGetScatterPlotData = getScatterPlotData as jest.MockedFunction<
  typeof getScatterPlotData
>;
const mockedGetTimeSeriesPlotData = getTimeSeriesPlotData as jest.MockedFunction<
  typeof getTimeSeriesPlotData
>;

interface PlotCallArgs {
  data: unknown[];
  layout: {
    width?: number;
    height?: number;
    title?: {
      text?: string;
      font?: {
        family?: string;
        size?: number;
        color?: string;
        weight?: number;
      };
      y?: number;
      yanchor?: string;
    };
    showlegend?: boolean;
    legend?: {
      x?: number;
      xanchor?: string;
      y?: number;
      yanchor?: string;
      orientation?: string;
    };
    paper_bgcolor?: string;
    plot_bgcolor?: string;
    margin?: {
      l?: number;
      r?: number;
      t?: number;
      b?: number;
    };
    xaxis?: {
      title?: {
        text?: string;
        font?: {
          family?: string;
          size?: number;
          color?: string;
        };
      };
      tickangle?: number;
      tickfont?: { size?: number };
      automargin?: boolean;
    };
    yaxis?: {
      title?: {
        text?: string;
        font?: {
          family?: string;
          size?: number;
          color?: string;
        };
      };
      automargin?: boolean;
    };
  };
}

describe('PlotPreview Component', () => {
  const mockConfiguration: ConfigurationModel = {
    title: 'Test Chart',
    xAxis: 'category',
    yAxis: 'value',
  } as ConfigurationModel;

  const mockData: DataItem[] = [
    { category: 'A', value: 10 },
    { category: 'B', value: 20 },
  ];

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders Plot component for BAR_DIAGRAM', () => {
    render(
      <PlotPreview plotType="BAR_DIAGRAM" configuration={mockConfiguration} data={mockData} />,
    );

    expect(screen.getByTestId('plotly-mock')).toBeInTheDocument();
  });

  it('renders Plot component for PIE_CHART', () => {
    render(<PlotPreview plotType="PIE_CHART" configuration={mockConfiguration} data={mockData} />);

    expect(screen.getByTestId('plotly-mock')).toBeInTheDocument();
  });

  it('renders Plot component for HISTOGRAM', () => {
    render(<PlotPreview plotType="HISTOGRAM" configuration={mockConfiguration} data={mockData} />);

    expect(screen.getByTestId('plotly-mock')).toBeInTheDocument();
  });

  it('renders Plot component for SCATTERPLOT', () => {
    render(
      <PlotPreview plotType="SCATTERPLOT" configuration={mockConfiguration} data={mockData} />,
    );

    expect(screen.getByTestId('plotly-mock')).toBeInTheDocument();
  });

  it('renders Plot component for TIME_SERIES_PLOT', () => {
    render(
      <PlotPreview plotType="TIME_SERIES_PLOT" configuration={mockConfiguration} data={mockData} />,
    );

    expect(screen.getByTestId('plotly-mock')).toBeInTheDocument();
  });

  it('applies default width and height when not provided', () => {
    render(
      <PlotPreview plotType="BAR_DIAGRAM" configuration={mockConfiguration} data={mockData} />,
    );

    const callArgs = mockedPlot.mock.calls[0][0] as PlotCallArgs;
    expect(callArgs.layout.width).toBe(550);
    expect(callArgs.layout.height).toBe(550);
  });

  it('applies custom width and height when provided', () => {
    const customWidth = 800;
    const customHeight = 600;

    render(
      <PlotPreview
        plotType="BAR_DIAGRAM"
        configuration={mockConfiguration}
        data={mockData}
        width={customWidth}
        height={customHeight}
      />,
    );

    const callArgs = mockedPlot.mock.calls[0][0] as PlotCallArgs;
    expect(callArgs.layout.width).toBe(customWidth);
    expect(callArgs.layout.height).toBe(customHeight);
  });

  it('calls correct data processor for BAR_DIAGRAM', () => {
    render(
      <PlotPreview plotType="BAR_DIAGRAM" configuration={mockConfiguration} data={mockData} />,
    );

    expect(mockedGetBarDiagramData).toHaveBeenCalledWith(mockConfiguration, mockData);
  });

  it('calls correct data processor for PIE_CHART', () => {
    render(<PlotPreview plotType="PIE_CHART" configuration={mockConfiguration} data={mockData} />);

    expect(mockedGetPieChartData).toHaveBeenCalledWith(mockConfiguration, mockData);
  });

  it('calls correct data processor for HISTOGRAM', () => {
    render(<PlotPreview plotType="HISTOGRAM" configuration={mockConfiguration} data={mockData} />);

    expect(mockedGetHistogramChartData).toHaveBeenCalledWith(mockConfiguration, mockData);
  });

  it('calls correct data processor for SCATTERPLOT', () => {
    render(
      <PlotPreview plotType="SCATTERPLOT" configuration={mockConfiguration} data={mockData} />,
    );

    expect(mockedGetScatterPlotData).toHaveBeenCalledWith(mockConfiguration, mockData);
  });

  it('calls correct data processor for TIME_SERIES_PLOT', () => {
    render(
      <PlotPreview plotType="TIME_SERIES_PLOT" configuration={mockConfiguration} data={mockData} />,
    );

    expect(mockedGetTimeSeriesPlotData).toHaveBeenCalledWith(mockConfiguration, mockData);
  });

  it('configures plot layout correctly', () => {
    render(
      <PlotPreview plotType="BAR_DIAGRAM" configuration={mockConfiguration} data={mockData} />,
    );

    const callArgs = mockedPlot.mock.calls[0][0] as PlotCallArgs;

    expect(callArgs.layout.showlegend).toBe(true);
    expect(callArgs.layout.paper_bgcolor).toBe('#f8f9fa');
    expect(callArgs.layout.plot_bgcolor).toBe('#f8f9fa');
    expect(callArgs.layout.legend).toEqual({
      x: 1,
      xanchor: 'right',
      y: 1.05,
      yanchor: 'bottom',
      orientation: 'h',
    });
    expect(callArgs.layout.margin).toEqual({
      l: 40,
      r: 40,
      t: 120,
      b: 100,
    });
  });

  it('throws error for unsupported plot type', () => {
    const unsupportedPlotType = 'UNSUPPORTED_TYPE' as PlotType;

    expect(() => {
      render(
        <PlotPreview
          plotType={unsupportedPlotType}
          configuration={mockConfiguration}
          data={mockData}
        />,
      );
    }).toThrow('Unsupported plot type: UNSUPPORTED_TYPE');
  });

  it('configures xAxis and yAxis titles correctly', () => {
    render(
      <PlotPreview plotType="BAR_DIAGRAM" configuration={mockConfiguration} data={mockData} />,
    );

    const callArgs = mockedPlot.mock.calls[0][0] as PlotCallArgs;

    expect(callArgs.layout.xaxis?.title?.text).toBe('X Axis');
    expect(callArgs.layout.yaxis?.title?.text).toBe('Y Axis');
  });

  it('passes correct data to Plot component', () => {
    render(
      <PlotPreview plotType="BAR_DIAGRAM" configuration={mockConfiguration} data={mockData} />,
    );

    const callArgs = mockedPlot.mock.calls[0][0] as PlotCallArgs;
    expect(callArgs.data).toEqual([{ x: ['A', 'B'], y: [1, 2], type: 'bar' }]);
  });

  it('sets chart title correctly', () => {
    render(
      <PlotPreview plotType="BAR_DIAGRAM" configuration={mockConfiguration} data={mockData} />,
    );

    const callArgs = mockedPlot.mock.calls[0][0] as PlotCallArgs;

    expect(callArgs.layout.title?.text).toBe('Bar Chart Title');
  });

  it('configures title styling correctly', () => {
    render(
      <PlotPreview plotType="BAR_DIAGRAM" configuration={mockConfiguration} data={mockData} />,
    );

    const callArgs = mockedPlot.mock.calls[0][0] as PlotCallArgs;

    expect(callArgs.layout.title?.font).toEqual({
      family: 'Open Sans, sans-serif',
      size: 16,
      color: '#1d1d1dff',
      weight: 700,
    });
    expect(callArgs.layout.title?.y).toBe(0.9);
    expect(callArgs.layout.title?.yanchor).toBe('top');
  });

  it('configures axis styling correctly', () => {
    render(
      <PlotPreview plotType="BAR_DIAGRAM" configuration={mockConfiguration} data={mockData} />,
    );

    const callArgs = mockedPlot.mock.calls[0][0] as PlotCallArgs;

    expect(callArgs.layout.xaxis?.tickangle).toBe(45);
    expect(callArgs.layout.xaxis?.tickfont).toEqual({ size: 10 });
    expect(callArgs.layout.xaxis?.automargin).toBe(true);
    expect(callArgs.layout.yaxis?.automargin).toBe(true);
  });

  describe('compactMode prop', () => {
    it('applies default margins when compactMode is false', () => {
      render(
        <PlotPreview
          plotType="BAR_DIAGRAM"
          configuration={mockConfiguration}
          data={mockData}
          compactMode={false}
        />,
      );

      const callArgs = mockedPlot.mock.calls[0][0] as PlotCallArgs;
      expect(callArgs.layout.margin).toEqual({
        l: 40,
        r: 40,
        t: 120,
        b: 100,
      });
    });

    it('applies compact margins when compactMode is true', () => {
      render(
        <PlotPreview
          plotType="BAR_DIAGRAM"
          configuration={mockConfiguration}
          data={mockData}
          compactMode
        />,
      );

      const callArgs = mockedPlot.mock.calls[0][0] as PlotCallArgs;
      expect(callArgs.layout.margin).toEqual({
        l: 35,
        r: 35,
        t: 40,
        b: 40,
      });
    });

    it('shows title when compactMode is false', () => {
      render(
        <PlotPreview
          plotType="BAR_DIAGRAM"
          configuration={mockConfiguration}
          data={mockData}
          compactMode={false}
        />,
      );

      const callArgs = mockedPlot.mock.calls[0][0] as PlotCallArgs;
      expect(callArgs.layout.title).toBeDefined();
      expect(callArgs.layout.title?.text).toBe('Bar Chart Title');
    });

    it('hides title when compactMode is true', () => {
      render(
        <PlotPreview
          plotType="BAR_DIAGRAM"
          configuration={mockConfiguration}
          data={mockData}
          compactMode
        />,
      );

      const callArgs = mockedPlot.mock.calls[0][0] as PlotCallArgs;
      expect(callArgs.layout.title).toBeUndefined();
    });

    it('applies compactMode correctly with PIE_CHART', () => {
      render(
        <PlotPreview
          plotType="PIE_CHART"
          configuration={mockConfiguration}
          data={mockData}
          compactMode
        />,
      );

      const callArgs = mockedPlot.mock.calls[0][0] as PlotCallArgs;
      expect(callArgs.layout.margin).toEqual({
        l: 35,
        r: 35,
        t: 40,
        b: 40,
      });
      expect(callArgs.layout.title).toBeUndefined();
    });

    it('applies compactMode correctly with HISTOGRAM', () => {
      render(
        <PlotPreview
          plotType="HISTOGRAM"
          configuration={mockConfiguration}
          data={mockData}
          compactMode
        />,
      );

      const callArgs = mockedPlot.mock.calls[0][0] as PlotCallArgs;
      expect(callArgs.layout.margin).toEqual({
        l: 35,
        r: 35,
        t: 40,
        b: 40,
      });
      expect(callArgs.layout.title).toBeUndefined();
    });

    it('uses default compactMode value (false) when not provided', () => {
      render(
        <PlotPreview plotType="SCATTERPLOT" configuration={mockConfiguration} data={mockData} />,
      );

      const callArgs = mockedPlot.mock.calls[0][0] as PlotCallArgs;
      expect(callArgs.layout.margin).toEqual({
        l: 40,
        r: 40,
        t: 120,
        b: 100,
      });
      expect(callArgs.layout.title).toBeDefined();
    });
  });
});
