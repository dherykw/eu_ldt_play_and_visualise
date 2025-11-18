// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
const DEFAULT_COLORS = [
  'rgba(54, 162, 235, 0.7)',
  'rgba(255, 99, 132, 0.7)',
  'rgba(255, 206, 86, 0.7)',
  'rgba(75, 192, 192, 0.7)',
  'rgba(153, 102, 255, 0.7)',
  'rgba(255, 159, 64, 0.7)',
];

interface ScatterDataset {
  label: string;
  data: Array<{ x: number | string; y: number | string }>;
  backgroundColor: string;
  borderColor: string;
  pointRadius: number | number[];
  pointHoverRadius: number | number[];
}

interface ScatterResult {
  type: 'scatter';
  title: string;
  labels: never[];
  datasets: ScatterDataset[];
  xAxisTitle: string;
  yAxisTitle: string;
}

function createScatterDataByColumns(
  xColumn: string,
  yColumn: string,
  colorColumn: string | undefined,
  sizeColumn: string | undefined,
  data: Record<string, unknown>[]
): ScatterDataset[] {
  if (colorColumn) {
    const uniqueColors = [
      ...new Set(data.map((item) => String(item[colorColumn]))),
    ];

    return uniqueColors.map((colorValue, idx) => {
      const filteredData = data.filter(
        (item) => String(item[colorColumn]) === colorValue
      );

      const scatterPoints = filteredData.map((item) => ({
        x: item[xColumn] as number | string,
        y: item[yColumn] as number | string,
      }));

      let pointRadii: number | number[] = 5;
      let hoverRadii: number | number[] = 7;

      if (sizeColumn) {
        pointRadii = filteredData.map((item) => {
          const size = Number(item[sizeColumn]);
          return Number.isNaN(size) ? 5 : Math.max(3, Math.min(15, size));
        });
        hoverRadii = pointRadii.map((r: number) => r + 2);
      }

      return {
        label: colorValue,
        data: scatterPoints,
        backgroundColor: DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
        borderColor: DEFAULT_COLORS[idx % DEFAULT_COLORS.length].replace(
          '0.7',
          '1'
        ),
        pointRadius: pointRadii,
        pointHoverRadius: hoverRadii,
      };
    });
  }

  const scatterPoints = data.map((item) => ({
    x: item[xColumn] as number | string,
    y: item[yColumn] as number | string,
  }));

  let pointRadii: number | number[] = 5;
  let hoverRadii: number | number[] = 7;

  if (sizeColumn) {
    pointRadii = data.map((item) => {
      const size = Number(item[sizeColumn]);
      return Number.isNaN(size) ? 5 : Math.max(3, Math.min(15, size));
    });
    hoverRadii = pointRadii.map((r: number) => r + 2);
  }

  return [
    {
      label: 'Data Points',
      data: scatterPoints,
      backgroundColor: DEFAULT_COLORS[0],
      borderColor: DEFAULT_COLORS[0].replace('0.7', '1'),
      pointRadius: pointRadii,
      pointHoverRadius: hoverRadii,
    },
  ];
}

export default function buildScatterPlotConfig(
  plot: any,
  data: Record<string, unknown>[]
): ScatterResult {
  const { configuration } = plot;

  const xColumn = configuration.xAxis;
  const yColumn = configuration.yAxis;

  if (!xColumn || !yColumn) {
    throw new Error(
      'Both xAxis and yAxis fields are required for scatter plot'
    );
  }

  if (data.length === 0) {
    throw new Error('No data available for scatter plot');
  }

  const colorColumn = configuration.colorBy;
  const sizeColumn = configuration.sizeBy;

  const datasets = createScatterDataByColumns(
    xColumn,
    yColumn,
    colorColumn,
    sizeColumn,
    data
  );

  return {
    type: 'scatter' as const,
    title: configuration.title ?? plot.name ?? `${yColumn} vs ${xColumn}`,
    labels: [],
    datasets,
    xAxisTitle: configuration.xAxisTitle ?? xColumn,
    yAxisTitle: configuration.yAxisTitle ?? yColumn,
  };
}
