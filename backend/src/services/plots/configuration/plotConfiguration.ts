// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { ChartConfiguration, ChartType } from 'chart.js';
import buildBarChartConfig from '../generators/barChartGenerator';
import buildHistogramConfig from '../generators/histogramGenerator';
import buildPieChartConfig from '../generators/pieChartGenerator';
import buildScatterPlotConfig from '../generators/scatterGenerator';
import buildTimeSeriesConfig from '../generators/timeSeriesGenerator';

interface PlotConfiguration {
  categories?: string;
  legend?: string;
  values: string;
}

interface PlotInfo {
  name: string;
  plotType:
    | 'BAR_DIAGRAM'
    | 'PIE_CHART'
    | 'HISTOGRAM'
    | 'SCATTERPLOT'
    | 'TIME_SERIES_PLOT';
  configuration: PlotConfiguration;
}

interface ChartGeneratorResult {
  type: ChartType;
  title: string;
  labels: (string | number | Date)[];
  values: any;
  xAxisTitle?: string;
  yAxisTitle?: string;
  indexAxis?: 'x' | 'y';
}

function assembleChartConfiguration(
  result: ChartGeneratorResult
): ChartConfiguration {
  const { type, title, labels, values, xAxisTitle, yAxisTitle, indexAxis } =
    result;

  const scales =
    type === 'pie' || type === 'doughnut'
      ? undefined
      : {
          x: {
            title: {
              display: !!xAxisTitle,
              text: xAxisTitle ?? '',
            },
          },
          y: {
            beginAtZero: true,
            title: {
              display: !!yAxisTitle,
              text: yAxisTitle ?? '',
            },
          },
        };

  const tooltipConfig =
    type === 'pie' || type === 'doughnut'
      ? {
          enabled: true,
          callbacks: {
            label(context: any) {
              const label = context.label ?? '';
              const value = context.parsed;
              const { dataset } = context;
              const total = dataset.data.reduce(
                (acc: number, val: number) => acc + val,
                0
              );
              const percentage = ((value / total) * 100).toFixed(1);
              return `${label}: ${value} (${percentage}%)`;
            },
          },
        }
      : {
          enabled: true,
        };

  return {
    type,
    data: {
      labels,
      datasets: values,
    },
    options: {
      indexAxis,
      responsive: false,
      animation: false,
      maintainAspectRatio: true,
      plugins: {
        title: {
          display: true,
          text: title,
          font: {
            size: 16,
            weight: 'bold',
          },
          padding: {
            top: 10,
            bottom: 10,
          },
        },
        legend: {
          display: true,
          position: type === 'pie' ? 'right' : 'top',
        },
        tooltip: tooltipConfig,
      },
      scales,
    },
  };
}

export function buildChartConfiguration(
  plot: PlotInfo,
  data: Record<string, unknown>[]
): ChartConfiguration {
  if (!data || !Array.isArray(data) || data.length === 0) {
    throw new Error('No data available for plot');
  }

  let generatorResult: ChartGeneratorResult;

  switch (plot.plotType) {
    case 'BAR_DIAGRAM': {
      const barResult = buildBarChartConfig(plot, data);
      generatorResult = {
        type: barResult.type,
        title: barResult.title,
        labels: barResult.labels,
        values: barResult.datasets,
        xAxisTitle: barResult.xAxisTitle,
        yAxisTitle: barResult.yAxisTitle,
        indexAxis: barResult.indexAxis,
      };
      break;
    }
    case 'PIE_CHART': {
      const pieResult = buildPieChartConfig(plot, data);
      generatorResult = {
        type: pieResult.type,
        title: pieResult.title,
        labels: pieResult.labels,
        values: pieResult.datasets,
      };
      break;
    }
    case 'HISTOGRAM': {
      const histResult = buildHistogramConfig(plot, data);
      generatorResult = {
        type: histResult.type,
        title: histResult.title,
        labels: histResult.labels,
        values: histResult.datasets,
        xAxisTitle: histResult.xAxisTitle,
        yAxisTitle: histResult.yAxisTitle,
        indexAxis: histResult.indexAxis,
      };
      break;
    }
    case 'SCATTERPLOT': {
      const scatterResult = buildScatterPlotConfig(plot, data);
      generatorResult = {
        type: scatterResult.type,
        title: scatterResult.title,
        labels: scatterResult.labels,
        values: scatterResult.datasets,
        xAxisTitle: scatterResult.xAxisTitle,
        yAxisTitle: scatterResult.yAxisTitle,
      };
      break;
    }
    case 'TIME_SERIES_PLOT': {
      const timeSeriesResult = buildTimeSeriesConfig(plot, data);
      generatorResult = {
        type: timeSeriesResult.type,
        title: timeSeriesResult.title,
        labels: timeSeriesResult.labels,
        values: timeSeriesResult.datasets,
        xAxisTitle: timeSeriesResult.xAxisTitle,
        yAxisTitle: timeSeriesResult.yAxisTitle,
      };
      break;
    }
    default:
      throw new Error(`Unsupported plot type: ${plot.plotType}`);
  }

  return assembleChartConfiguration(generatorResult);
}
