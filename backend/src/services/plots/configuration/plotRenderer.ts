// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Chart, ChartConfiguration } from 'chart.js';
import { Canvas } from 'skia-canvas';
import { buildChartConfiguration } from './plotConfiguration.js';
import { registerChartComponents } from './plotRegistry.js';

export type ImageFormat = 'png' | 'jpeg' | 'svg';

async function renderChartToBuffer(
  config: ChartConfiguration,
  format: ImageFormat = 'png',
  width: number = 800,
  height: number = 600
): Promise<Buffer> {
  const canvas = new Canvas(width, height);
  const ctx = canvas.getContext('2d');

  const chart = new Chart(ctx as any, config);

  let buffer: Buffer;

  switch (format) {
    case 'png':
      buffer = await canvas.toBuffer('png');
      break;

    case 'jpeg':
      buffer = await canvas.toBuffer('jpg', { quality: 0.95 });
      break;

    case 'svg':
      buffer = await canvas.toBuffer('svg');
      break;

    default:
      throw new Error(`Unsupported image format: ${format}`);
  }

  chart.destroy();

  return buffer;
}

export async function generateChartImage(
  plot: any,
  data: Record<string, unknown>[],
  format?: ImageFormat,
  width?: number,
  height?: number
): Promise<Buffer> {
  registerChartComponents();

  const chartConfig = buildChartConfiguration(plot, data);

  return renderChartToBuffer(chartConfig, format ?? 'png', width, height);
}
