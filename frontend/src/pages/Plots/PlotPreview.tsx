/* eslint-disable @typescript-eslint/indent */
// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js';
import { Bar, Line, Pie, Scatter } from 'react-chartjs-2';
import { ConfigurationModel, PlotType } from '../../models/plots.model';
import getBarDiagramData, { BarDiagramResult } from './utils/barDiagram/BarDiagramDataProcessor';
import getHistogramChartData, { HistogramResult } from './utils/histogram/HistrogramDataProcessor';
import getPieChartData, { PieChartResult } from './utils/pieChart/PieChartDataProcessor';
import getScatterPlotData, {
  ScatterPlotResult,
} from './utils/scatterPlot/ScatterPlotDataProcessor';
import { DataItem } from './utils/shared';
import getTimeSeriesPlotData, {
  TimeSeriesResult,
} from './utils/timeSeries/TimeSeriesDataProcessor';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
);

interface PlotPreviewProps {
  readonly plotType: PlotType;
  readonly configuration: ConfigurationModel;
  readonly data: DataItem[];
  readonly width?: number;
  readonly height?: number;
  readonly compactMode?: boolean;
  readonly color?: string;
}

type PlotResult =
  | BarDiagramResult
  | PieChartResult
  | HistogramResult
  | ScatterPlotResult
  | TimeSeriesResult;

function renderChart(
  plotResult: PlotResult,
  chartData: { labels: (string | number)[]; datasets: unknown[] },
  options: Record<string, unknown>,
) {
  switch (plotResult.type) {
    case 'bar':
      return <Bar data={chartData as never} options={options as never} />;
    case 'pie':
      return <Pie data={chartData as never} options={options as never} />;
    case 'line':
      return <Line data={chartData as never} options={options as never} />;
    case 'scatter':
      return <Scatter data={chartData as never} options={options as never} />;
    default:
      return null;
  }
}

function PlotPreview({
  plotType,
  configuration,
  data,
  width = 550,
  height = 550,
  compactMode = false,
  color,
}: PlotPreviewProps) {
  let plotResult: PlotResult;

  switch (plotType) {
    case 'BAR_DIAGRAM':
      plotResult = getBarDiagramData(configuration, data);
      break;
    case 'PIE_CHART':
      plotResult = getPieChartData(configuration, data);
      break;
    case 'HISTOGRAM':
      plotResult = getHistogramChartData(configuration, data);
      break;
    case 'SCATTERPLOT':
      plotResult = getScatterPlotData(configuration, data);
      break;
    case 'TIME_SERIES_PLOT':
      plotResult = getTimeSeriesPlotData(configuration, data);
      break;
    default:
      throw new Error(`Unsupported plot type: ${plotType}`);
  }

  const chartData = {
    labels: plotResult.labels.map((label) => {
      if (label instanceof Date) {
        return label.toISOString();
      }
      return label;
    }),
    datasets: plotResult.datasets,
  };

  const showLegend = plotType !== 'HISTOGRAM';

  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: showLegend,
        position: 'top' as const,
      },
      title: {
        display: !compactMode,
        text: plotResult.title || '',
        font: {
          family: 'Open Sans, sans-serif',
          size: 16,
          weight: 'bold' as const,
        },
      },
    },
  };

  const indexAxisValue = 'indexAxis' in plotResult ? plotResult.indexAxis : 'x';

  const options = {
    ...commonOptions,
    ...(plotResult.type === 'bar' || plotResult.type === 'line'
      ? {
          indexAxis: indexAxisValue ?? 'x',
          scales: {
            x: {
              title: {
                display: true,
                text: plotResult.xAxisTitle || '',
                font: {
                  family: 'Open Sans, sans-serif',
                  size: 14,
                },
              },
              ticks: {
                autoSkip: true,
                maxRotation: 45,
                minRotation: 0,
              },
            },
            y: {
              title: {
                display: true,
                text: plotResult.yAxisTitle || '',
                font: {
                  family: 'Open Sans, sans-serif',
                  size: 14,
                },
              },
            },
          },
        }
      : {}),
    ...(plotResult.type === 'scatter'
      ? {
          scales: {
            x: {
              title: {
                display: true,
                text: plotResult.xAxisTitle || '',
              },
            },
            y: {
              title: {
                display: true,
                text: plotResult.yAxisTitle || '',
              },
            },
          },
        }
      : {}),
  };

  const chartStyle = {
    width: `${width}px`,
    height: `${height}px`,
    backgroundColor: color ?? '#f8f9fa',
    padding: compactMode ? '10px' : '20px',
  };

  return (
    <div data-testid="plot-preview" style={chartStyle}>
      {renderChart(plotResult, chartData, options)}
    </div>
  );
}

PlotPreview.defaultProps = {
  width: 550,
  height: 550,
  compactMode: false,
  color: undefined,
};

export default PlotPreview;
