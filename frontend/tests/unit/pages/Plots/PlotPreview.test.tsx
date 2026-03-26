// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { render, screen } from '@testing-library/react';
import { ConfigurationModel, PlotType } from '../../../../src/models/plots.model';
import PlotPreview from '../../../../src/pages/Plots/PlotPreview';
import getBarDiagramData from '../../../../src/pages/Plots/utils/barDiagram/BarDiagramDataProcessor';

// Mock react-chartjs-2 components
jest.mock('react-chartjs-2', () => ({
  Bar: jest.fn(({ data, options }) => (
    <div data-testid="Bar">{JSON.stringify({ data, options })}</div>
  )),
  Pie: jest.fn(({ data, options }) => (
    <div data-testid="Pie">{JSON.stringify({ data, options })}</div>
  )),
  Line: jest.fn(({ data, options }) => (
    <div data-testid="Line">{JSON.stringify({ data, options })}</div>
  )),
  Scatter: jest.fn(({ data, options }) => (
    <div data-testid="Scatter">{JSON.stringify({ data, options })}</div>
  )),
}));

// Mock data processors
jest.mock('../../../../src/pages/Plots/utils/barDiagram/BarDiagramDataProcessor', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    type: 'bar',
    title: 'Bar Chart Title',
    labels: ['A', 'B'],
    datasets: [{ label: 'Dataset 1', data: [1, 2], backgroundColor: 'blue' }],
    xAxisTitle: 'X Axis',
    yAxisTitle: 'Y Axis',
    indexAxis: 'x',
  })),
}));

jest.mock('../../../../src/pages/Plots/utils/pieChart/PieChartDataProcessor', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    type: 'pie',
    title: 'Pie Chart Title',
    labels: ['A', 'B'],
    datasets: [{ label: 'Dataset 1', data: [3, 4], backgroundColor: ['red', 'green'] }],
  })),
}));

jest.mock('../../../../src/pages/Plots/utils/histogram/HistrogramDataProcessor', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    type: 'bar',
    title: 'Histogram Title',
    labels: ['Low', 'High'],
    datasets: [{ label: 'Dataset 1', data: [5, 6], backgroundColor: 'orange' }],
    xAxisTitle: 'X Axis',
    yAxisTitle: 'Y Axis',
    indexAxis: 'x',
  })),
}));

jest.mock('../../../../src/pages/Plots/utils/scatterPlot/ScatterPlotDataProcessor', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    type: 'scatter',
    title: 'Scatter Plot Title',
    labels: ['Point 1', 'Point 2'],
    datasets: [
      {
        label: 'Dataset 1',
        data: [
          { x: 1, y: 2 },
          { x: 3, y: 4 },
        ],
        backgroundColor: 'purple',
      },
    ],
    xAxisTitle: 'X Axis',
    yAxisTitle: 'Y Axis',
  })),
}));

jest.mock('../../../../src/pages/Plots/utils/timeSeries/TimeSeriesDataProcessor', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    type: 'line',
    title: 'Time Series Title',
    labels: ['2023-01-01', '2023-01-02'],
    datasets: [{ label: 'Dataset 1', data: [7, 8], backgroundColor: 'black' }],
    xAxisTitle: 'Time',
    yAxisTitle: 'Value',
  })),
}));

jest.mock('../../../../src/pages/Plots/utils/validatePlotConfiguration', () => ({
  __esModule: true,
  default: jest.fn(() => ({ valid: true })),
}));

const mockConfiguration: ConfigurationModel = {
  title: 'Test Chart',
  xAxis: 'category',
  yAxis: 'value',
} as ConfigurationModel;

const mockData = [
  { category: 'A', value: 10 },
  { category: 'B', value: 20 },
];

describe('PlotPreview Component', () => {
  it.each`
    plotType              | testId
    ${'BAR_DIAGRAM'}      | ${'Bar'}
    ${'PIE_CHART'}        | ${'Pie'}
    ${'HISTOGRAM'}        | ${'Bar'}
    ${'SCATTERPLOT'}      | ${'Scatter'}
    ${'TIME_SERIES_PLOT'} | ${'Line'}
  `('renders Plot component for $plotType', ({ plotType, testId }) => {
    render(
      <PlotPreview
        plotType={plotType as PlotType}
        configuration={mockConfiguration}
        data={mockData}
      />,
    );
    expect(screen.getByTestId(testId)).toBeInTheDocument();
  });

  it('throws error for unsupported plot type', () => {
    const unsupportedType = 'UNSUPPORTED' as PlotType;
    expect(() => {
      render(
        <PlotPreview
          plotType={unsupportedType}
          configuration={mockConfiguration}
          data={mockData}
        />,
      );
    }).toThrow(`Unsupported plot type: ${unsupportedType}`);
  });

  it('passes width and height props to style correctly with defaults', () => {
    const { rerender, container } = render(
      <PlotPreview plotType="BAR_DIAGRAM" configuration={mockConfiguration} data={mockData} />,
    );
    const div = container.firstChild as HTMLElement;
    expect(div.style.width).toBe('100%');
    expect(div.style.height).toBe('100%');

    rerender(
      <PlotPreview
        plotType="BAR_DIAGRAM"
        configuration={mockConfiguration}
        data={mockData}
        width={800}
        height={600}
      />,
    );
    expect(div.style.width).toBe('800px');
    expect(div.style.height).toBe('600px');
  });

  it('passes background color style correctly when color prop given', () => {
    const color = '#abcdef';
    const expectedRgb = 'rgb(171, 205, 239)';

    const { container } = render(
      <PlotPreview
        plotType="BAR_DIAGRAM"
        configuration={mockConfiguration}
        data={mockData}
        color={color}
      />,
    );
    const div = container.firstChild as HTMLElement;

    expect(div.style.backgroundColor).toBe(expectedRgb);
  });

  it('correctly maps Date labels to ISO strings', () => {
    const mockedGetBarDiagramData = jest.mocked(getBarDiagramData);
    mockedGetBarDiagramData.mockReturnValueOnce({
      type: 'bar',
      title: 'Date Labels',
      labels: [new Date('2023-01-01'), 'Label2'] as (string | number)[],
      datasets: [{ label: 'ds', data: [1, 2], backgroundColor: 'blue' }],
      xAxisTitle: '',
      yAxisTitle: '',
      indexAxis: 'x',
    });

    render(
      <PlotPreview plotType="BAR_DIAGRAM" configuration={mockConfiguration} data={mockData} />,
    );
    const barDiv = screen.getByTestId('Bar');
    const props = JSON.parse(barDiv.textContent ?? '{}');
    expect(props.data.labels).toEqual(['2023-01-01T00:00:00.000Z', 'Label2']);
  });
});
