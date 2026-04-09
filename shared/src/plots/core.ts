// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */

export const DEFAULT_COLORS = [
  "rgba(54, 162, 235, 0.7)",
  "rgba(255, 99, 132, 0.7)",
  "rgba(255, 206, 86, 0.7)",
  "rgba(75, 192, 192, 0.7)",
  "rgba(153, 102, 255, 0.7)",
  "rgba(255, 159, 64, 0.7)",
];

export interface ScatterPoint {
  x: number;
  y: number;
}

export interface ScatterDataset {
  label: string;
  data: ScatterPoint[];
  backgroundColor: string;
  borderColor: string;
  pointRadius: number | number[];
  pointHoverRadius: number | number[];
}

export type DataRecord = Record<string, unknown>;

export interface HistogramResult<T = unknown> {
  type: "bar";
  title: string;
  labels: string[];
  datasets: T[];
  xAxisTitle: string;
  yAxisTitle: string;
  indexAxis?: "x" | "y";
}

export interface PieChartResult<T = unknown> {
  type: "pie";
  title: string;
  labels: (string | number)[];
  datasets: T[];
}

export interface TimeSeriesResult<T = unknown> {
  type: "line";
  title: string;
  labels: (string | Date)[];
  datasets: T[];
  xAxisTitle: string;
  yAxisTitle: string;
}
