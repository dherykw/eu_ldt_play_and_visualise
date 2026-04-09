// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */

import { getStringValue } from "../../utils.js";
import {
  DEFAULT_COLORS,
  DataRecord,
  ScatterDataset,
  ScatterPoint,
} from "../core.js";

const MIN_POINT_RADIUS = 3;
const MAX_POINT_RADIUS = 15;
const DEFAULT_POINT_RADIUS = 5;
const HOVER_RADIUS_OFFSET = 2;

export function createScatterPoints(
  data: DataRecord[],
  xColumn: string,
  yColumn: string,
): ScatterPoint[] {
  return data
    .map((item) => {
      const xVal = Number(item[xColumn]);
      const yVal = Number(item[yColumn]);

      if (Number.isNaN(xVal) || Number.isNaN(yVal)) {
        return null;
      }

      return { x: xVal, y: yVal };
    })
    .filter((point): point is ScatterPoint => point !== null);
}

export function calculatePointRadii(
  data: DataRecord[],
  sizeColumn: string | undefined,
): { pointRadius: number | number[]; hoverRadius: number | number[] } {
  if (!sizeColumn) {
    return {
      pointRadius: DEFAULT_POINT_RADIUS,
      hoverRadius: DEFAULT_POINT_RADIUS + HOVER_RADIUS_OFFSET,
    };
  }

  const pointRadius = data.map((item) => {
    const size = Number(item[sizeColumn]);
    return Number.isNaN(size)
      ? DEFAULT_POINT_RADIUS
      : Math.max(MIN_POINT_RADIUS, Math.min(MAX_POINT_RADIUS, size));
  });

  const hoverRadius = pointRadius.map((r: number) => r + HOVER_RADIUS_OFFSET);

  return { pointRadius, hoverRadius };
}

function getBorderColor(backgroundColor: string): string {
  return backgroundColor.replace("0.7", "1");
}

export function createScatterDatasets(
  data: DataRecord[],
  xColumn: string,
  yColumn: string,
  colorColumn: string | undefined,
  sizeColumn: string | undefined,
): ScatterDataset[] {
  if (colorColumn) {
    const uniqueColors = [
      ...new Set(
        data.map((item) => {
          const value = item[colorColumn];
          return getStringValue(value);
        }),
      ),
    ];

    return uniqueColors.map((colorValue, idx) => {
      const filteredData = data.filter((item) => {
        const value = item[colorColumn];
        return getStringValue(value) === colorValue;
      });

      const scatterPoints = createScatterPoints(filteredData, xColumn, yColumn);

      const { pointRadius, hoverRadius } = calculatePointRadii(
        filteredData,
        sizeColumn,
      );

      const backgroundColor = DEFAULT_COLORS[idx % DEFAULT_COLORS.length];

      return {
        label: colorValue,
        data: scatterPoints,
        backgroundColor,
        borderColor: getBorderColor(backgroundColor),
        pointRadius,
        pointHoverRadius: hoverRadius,
      };
    });
  }

  const scatterPoints = createScatterPoints(data, xColumn, yColumn);
  const { pointRadius, hoverRadius } = calculatePointRadii(data, sizeColumn);
  const backgroundColor = DEFAULT_COLORS[0];

  return [
    {
      label: "Data Points",
      data: scatterPoints,
      backgroundColor,
      borderColor: getBorderColor(backgroundColor),
      pointRadius,
      pointHoverRadius: hoverRadius,
    },
  ];
}
