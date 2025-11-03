// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { describe, expect, it } from 'vitest';
import { toPlotResponse } from '../../../src/utils/plots.mapper';

describe('plot.mapper', () => {
  describe('toPlotResponse', () => {
    it('should correctly map plot to PlotResponse', () => {
      const mockPlot = {
        id: 'plot-123',
        owner_id: 'owner-456',
        name: 'Test Plot',
        association_type: 'ELEMENT',
        plot_type: 'BAR_DIAGRAM',
        configuration: {
          xAxis: 'time',
          yAxis: 'value',
        },
      };

      const result = toPlotResponse(mockPlot);

      expect(result).toEqual({
        id: 'plot-123',
        owner: 'owner-456',
        name: 'Test Plot',
        associationType: 'ELEMENT',
        plotType: 'BAR_DIAGRAM',
        configuration: {
          xAxis: 'time',
          yAxis: 'value',
        },
      });
    });

    it('should correctly map plot with different association and plot types', () => {
      const mockPlot = {
        id: 'plot-789',
        owner_id: 'owner-999',
        name: 'Pie Chart Plot',
        association_type: 'LAYER',
        plot_type: 'PIE_CHART',
        configuration: {
          segments: 5,
        },
      };

      const result = toPlotResponse(mockPlot);

      expect(result).toEqual({
        id: 'plot-789',
        owner: 'owner-999',
        name: 'Pie Chart Plot',
        associationType: 'LAYER',
        plotType: 'PIE_CHART',
        configuration: {
          segments: 5,
        },
      });
    });

    it('should handle empty configuration object', () => {
      const mockPlot = {
        id: 'plot-456',
        owner_id: 'owner-123',
        name: 'Empty Config Plot',
        association_type: 'SCENARIO',
        plot_type: 'HISTOGRAM',
        configuration: {},
      };

      const result = toPlotResponse(mockPlot);

      expect(result).toEqual({
        id: 'plot-456',
        owner: 'owner-123',
        name: 'Empty Config Plot',
        associationType: 'SCENARIO',
        plotType: 'HISTOGRAM',
        configuration: {},
      });
    });
  });
});
