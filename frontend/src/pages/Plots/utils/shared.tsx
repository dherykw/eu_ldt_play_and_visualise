import { BarSeriesData } from './barDiagram/BarDiagramDataProcessor';
import { HistogramSeriesData } from './histogram/HistrogramDataProcessor';
import { PieSeriesData } from './pieChart/PieChartDataProcessor';
import { ScatterSeriesData } from './scatterPlot/ScatterPlotDataProcessor';
import { TimeSeriesData } from './timeSeries/TimeSeriesDataProcessor';

export enum PlotType {
  BAR_DIAGRAM = 'BAR_DIAGRAM',
  PIE_CHART = 'PIE_CHART',
  HISTOGRAM = 'HISTOGRAM',
  SCATTERPLOT = 'SCATTERPLOT',
  TIME_SERIES_PLOT = 'TIME_SERIES_PLOT',
}

export interface DataItem {
  [key: string]: string | number;
}

export type PlotSeriesData =
  | BarSeriesData
  | PieSeriesData
  | HistogramSeriesData
  | ScatterSeriesData
  | TimeSeriesData;

export const DEFAULT_COLORS = ['#87CEFA', '#FFB6C1', '#90EE90', '#FFD700'];

export function convertValuesToArray(values: string | string[]): string[] {
  let result: string[] = [];

  // If it's already an array, return it directly
  if (Array.isArray(values)) {
    return values;
  }

  // If it's not a string or is empty, return empty array
  if (!values || typeof values !== 'string' || values.trim() === '') {
    return result;
  }

  try {
    const valuesArray = JSON.parse(values);
    result = Array.isArray(valuesArray) ? valuesArray : [];
  } catch {
    const trimmed = values.trim();

    if (!trimmed.startsWith('[') && !trimmed.startsWith('"')) {
      result = [trimmed];
    } else {
      result = [];
    }
  }

  return result;
}
