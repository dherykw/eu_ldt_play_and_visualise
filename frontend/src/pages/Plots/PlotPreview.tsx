import Plot from 'react-plotly.js';
import { ConfigurationModel } from '../../models/dataLayers.model';
import { PlotType } from '../../models/plots.model';
import getBarDiagramData from './utils/barDiagram/BarDiagramDataProcessor';
import getHistogramChartData from './utils/histogram/HistrogramDataProcessor';
import getPieChartData from './utils/pieChart/PieChartDataProcessor';
import getScatterPlotData from './utils/scatterPlot/ScatterPlotDataProcessor';
import { DataItem, PlotSeriesData } from './utils/shared';
import getTimeSeriesPlotData from './utils/timeSeries/TimeSeriesDataProcessor';

interface PlotPreviewProps {
  readonly plotType: PlotType;
  readonly configuration: ConfigurationModel;
  readonly data: DataItem[];
  readonly width?: number;
  readonly height?: number;
}

export default function PlotPreview({
  plotType,
  configuration,
  data,
  width = 500,
  height = 450,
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
      data={plotData}
      layout={{
        width,
        height,
        title: { text: title || '' },
        showlegend: true,
        paper_bgcolor: '#f8f9fa',
        plot_bgcolor: '#f8f9fa',
        xaxis: {
          title: {
            text: xAxisTitle,
            font: {
              family: 'Open Sans, sans-serif',
              size: 14,
              color: '#7f7f7f',
            },
          },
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
        },
      }}
    />
  );
}

PlotPreview.defaultProps = {
  width: 400,
  height: 400,
};
