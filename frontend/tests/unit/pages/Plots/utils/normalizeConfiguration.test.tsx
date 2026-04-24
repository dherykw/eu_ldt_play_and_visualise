// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { normalizeConfiguration } from '../../../../../src/pages/Plots/utils/shared';

describe('normalizeConfiguration', () => {
  it('should convert values array to first element string', () => {
    const result = normalizeConfiguration({
      values: ['cdi'] as unknown as string,
      frequencyType: 'ABSOLUTE',
      histogramStyle: 'VERTICAL',
      interval: '5',
    });

    expect(result.values).toBe('cdi');
    expect(result.frequencyType).toBe('ABSOLUTE');
    expect(result.histogramStyle).toBe('VERTICAL');
    expect(result.interval).toBe('5');
  });

  it('should use the first element when values array has multiple items', () => {
    const result = normalizeConfiguration({
      values: ['cdi', 'other'] as unknown as string,
    });

    expect(result.values).toBe('cdi');
  });

  it('should return empty string when values is an empty array', () => {
    const result = normalizeConfiguration({
      values: [] as unknown as string,
    });

    expect(result.values).toBe('');
  });

  it('should not modify string values', () => {
    const result = normalizeConfiguration({
      values: 'cdi',
    });

    expect(result.values).toBe('cdi');
  });

  it('should handle undefined config', () => {
    const result = normalizeConfiguration(undefined);

    expect(result.values).toBeUndefined();
  });

  it('should preserve other configuration fields', () => {
    const result = normalizeConfiguration({
      values: ['cdi'] as unknown as string,
      xAxisTitle: 'X',
      yAxisTitle: 'Y',
    });

    expect(result.values).toBe('cdi');
    expect(result.xAxisTitle).toBe('X');
    expect(result.yAxisTitle).toBe('Y');
  });
});
