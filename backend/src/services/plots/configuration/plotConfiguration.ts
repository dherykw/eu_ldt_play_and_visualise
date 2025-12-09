// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import { ChartConfiguration, ChartType } from 'chart.js';
import { PlotBody as Plot } from '../../../types/plots.type.js';
import buildBarChartConfig from '../generators/barChartGenerator.js';
import buildHistogramConfig from '../generators/histogramGenerator.js';
import buildPieChartConfig from '../generators/pieChartGenerator.js';
import buildScatterPlotConfig from '../generators/scatterGenerator.js';
import buildTimeSeriesConfig from '../generators/timeSeriesGenerator.js';

interface ChartGeneratorResult {
  type: ChartType;
  title: string;
  labels: (string | number | Date)[];
  datasets: any[];
  xAxisTitle?: string;
  yAxisTitle?: string;
  indexAxis?: 'x' | 'y';
}

function selectGenerator(plotType: Plot['plotType']) {
  const generators = {
    BAR_DIAGRAM: buildBarChartConfig,
    PIE_CHART: buildPieChartConfig,
    HISTOGRAM: buildHistogramConfig,
    SCATTERPLOT: buildScatterPlotConfig,
    TIME_SERIES_PLOT: buildTimeSeriesConfig,
  };

  const generator = generators[plotType];

  if (!generator) {
    throw new Error(`Unsupported plot type: ${plotType}`);
  }

  return generator;
}

function buildTitleConfig(title: string, type: ChartType) {
  return {
    display: true,
    text: title,
    font: {
      size: 16,
      weight: 'bold' as const,
    },
    padding: {
      top: 10,
      bottom: 10,
    },
    align: type === 'pie' ? ('start' as const) : ('center' as const),
  };
}

function buildLegendConfig(type: ChartType, datasetsCount: number) {
  const isMultiSeriesChart =
    (type === 'bar' || type === 'line') && datasetsCount >= 2;
  const shouldShowLegend = type === 'pie' || isMultiSeriesChart;
  const position: 'right' | 'top' = type === 'pie' ? 'right' : 'top';

  return {
    display: shouldShowLegend,
    position,
  };
}

export function buildTooltipConfig(type: ChartType) {
  if (type === 'pie') {
    return {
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
    };
  }

  return {
    enabled: true,
  };
}

export function buildScalesConfig(
  type: ChartType,
  xAxisTitle?: string,
  yAxisTitle?: string
) {
  if (type === 'pie') {
    return undefined;
  }

  if (type === 'scatter') {
    return {
      x: {
        type: 'linear' as const,
        title: {
          display: !!xAxisTitle,
          text: xAxisTitle ?? '',
        },
      },
      y: {
        type: 'linear' as const,
        title: {
          display: !!yAxisTitle,
          text: yAxisTitle ?? '',
        },
      },
    };
  }

  return {
    x: {
      title: {
        display: !!xAxisTitle,
        text: xAxisTitle ?? '',
      },
      grid: {
        display: false,
      },
    },
    y: {
      beginAtZero: true,
      title: {
        display: !!yAxisTitle,
        text: yAxisTitle ?? '',
      },
      grid: {
        display: true,
        color: 'rgba(0, 0, 0, 0.1)',
      },
    },
  };
}

function assembleChartConfiguration(
  result: ChartGeneratorResult
): ChartConfiguration {
  const { type, title, labels, datasets, xAxisTitle, yAxisTitle, indexAxis } =
    result;

  return {
    type,
    data: {
      labels,
      datasets,
    },
    options: {
      indexAxis,
      responsive: false,
      animation: false,
      maintainAspectRatio: true,
      plugins: {
        title: buildTitleConfig(title, type),
        legend: buildLegendConfig(type, datasets.length),
        tooltip: buildTooltipConfig(type),
      },
      scales: buildScalesConfig(type, xAxisTitle, yAxisTitle),
    },
  };
}

export function buildChartConfiguration(
  plot: Plot,
  data: Record<string, unknown>[]
): ChartConfiguration {
  if (!data || !Array.isArray(data) || data.length === 0) {
    throw new Error('No data available for plot');
  }

  const generatorResult = selectGenerator(plot.plotType)(plot, data);

  return assembleChartConfiguration(generatorResult);
}
