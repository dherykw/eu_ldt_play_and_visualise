// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import Plot from 'react-plotly.js';
import { ConfigurationModel, PlotType } from '../../models/plots.model';
import getBarDiagramData, { BarSeriesData } from './utils/barDiagram/BarDiagramDataProcessor';
import getHistogramChartData, {
  HistogramSeriesData,
} from './utils/histogram/HistrogramDataProcessor';
import getPieChartData, { PieSeriesData } from './utils/pieChart/PieChartDataProcessor';
import getScatterPlotData, {
  ScatterSeriesData,
} from './utils/scatterPlot/ScatterPlotDataProcessor';
import { DataItem } from './utils/shared';
import getTimeSeriesPlotData, { TimeSeriesData } from './utils/timeSeries/TimeSeriesDataProcessor';

interface PlotPreviewProps {
  readonly plotType: PlotType;
  readonly configuration: ConfigurationModel;
  readonly data: DataItem[];
  readonly width?: number;
  readonly height?: number;
  readonly compactMode?: boolean;
  readonly color?: string;
}

type PlotSeriesData =
  | BarSeriesData
  | PieSeriesData
  | HistogramSeriesData
  | ScatterSeriesData
  | TimeSeriesData;

export default function PlotPreview({
  plotType,
  configuration,
  data,
  width = 550,
  height = 550,
  compactMode = false,
  color,
}: PlotPreviewProps) {
  let title = '';
  let plotData: PlotSeriesData[] = [];
  let xAxisTitle = '';
  let yAxisTitle = '';

  switch (plotType) {
    case 'BAR_DIAGRAM':
      ({ title, data: plotData, xAxisTitle, yAxisTitle } = getBarDiagramData(configuration, data));
      break;
    case 'PIE_CHART':
      ({ title, data: plotData } = getPieChartData(configuration, data));
      break;
    case 'HISTOGRAM':
      ({
        title,
        data: plotData,
        xAxisTitle,
        yAxisTitle,
      } = getHistogramChartData(configuration, data));
      break;
    case 'SCATTERPLOT':
      ({ title, data: plotData, xAxisTitle, yAxisTitle } = getScatterPlotData(configuration, data));
      break;
    case 'TIME_SERIES_PLOT':
      ({
        title,
        data: plotData,
        xAxisTitle,
        yAxisTitle,
      } = getTimeSeriesPlotData(configuration, data));
      break;
    default:
      throw new Error(`Unsupported plot type: ${plotType}`);
  }

  return (
    <Plot
      data-testid="plot-preview"
      data={plotData}
      layout={{
        width,
        height,
        ...(!compactMode && {
          title: {
            text: title || '',
            y: 0.9,
            yanchor: 'top',
            font: {
              family: 'Open Sans, sans-serif',
              size: 16,
              color: '#1d1d1dff',
              weight: 700,
            },
          },
        }),
        showlegend: true,
        legend: {
          x: 1,
          xanchor: 'right',
          y: 1.05,
          yanchor: 'bottom',
          orientation: 'h',
        },
        paper_bgcolor: color ?? '#f8f9fa',
        plot_bgcolor: color ?? '#f8f9fa',
        margin: {
          l: compactMode ? 35 : 40,
          r: compactMode ? 35 : 40,
          t: compactMode ? 40 : 120,
          b: compactMode ? 40 : 100,
        },
        xaxis: {
          title: {
            text: xAxisTitle,
            font: {
              family: 'Open Sans, sans-serif',
              size: 14,
              color: '#7f7f7f',
            },
          },
          tickangle: 45,
          tickfont: { size: 10 },
          automargin: true,
        },
        yaxis: {
          title: {
            text: yAxisTitle,
            font: {
              family: 'Open Sans, sans-serif',
              size: 14,
              color: '#7f7f7f',
            },
          },
          automargin: true,
        },
      }}
      config={{ displayModeBar: !compactMode }}
    />
  );
}

PlotPreview.defaultProps = {
  width: 400,
  height: 400,
  compactMode: false,
  color: '',
};
