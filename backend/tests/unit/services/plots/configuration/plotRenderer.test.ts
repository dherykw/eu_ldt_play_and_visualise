// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { Chart } from 'chart.js';
import { Canvas } from 'skia-canvas';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';
import * as plotConfiguration from '../../../../../src/services/plots/configuration/plotConfiguration.js';
import * as plotRegistry from '../../../../../src/services/plots/configuration/plotRegistry.js';
import { generateChartImage } from '../../../../../src/services/plots/configuration/plotRenderer.js';

vi.mock('chart.js');
vi.mock('skia-canvas');
vi.mock('../../../../../src/services/plots/configuration/plotConfiguration.js');
vi.mock('../../../../../src/services/plots/configuration/plotRegistry.js');

describe('plotRenderer', () => {
  let mockCanvas: any;
  let mockContext: any;
  let mockChart: any;
  let mockToBuffer: Mock;
  let mockDestroy: Mock;

  beforeEach(() => {
    vi.clearAllMocks();

    mockDestroy = vi.fn();
    mockToBuffer = vi.fn();

    mockContext = {
      fillRect: vi.fn(),
      clearRect: vi.fn(),
      getImageData: vi.fn(),
      putImageData: vi.fn(),
      createImageData: vi.fn(),
      setTransform: vi.fn(),
      drawImage: vi.fn(),
      save: vi.fn(),
      fillText: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      stroke: vi.fn(),
      translate: vi.fn(),
      scale: vi.fn(),
      rotate: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      measureText: vi.fn(),
      transform: vi.fn(),
      rect: vi.fn(),
      clip: vi.fn(),
    };

    mockCanvas = {
      getContext: vi.fn().mockReturnValue(mockContext),
      toBuffer: mockToBuffer,
    };

    mockChart = {
      destroy: mockDestroy,
    };

    // eslint-disable-next-line func-names
    vi.mocked(Canvas).mockImplementation(function (this: any) {
      return mockCanvas;
    } as any);

    // eslint-disable-next-line func-names
    vi.mocked(Chart).mockImplementation(function (this: any) {
      return mockChart;
    } as any);

    vi.mocked(plotRegistry.registerChartComponents).mockImplementation(vi.fn());
    vi.mocked(plotConfiguration.buildChartConfiguration).mockReturnValue({
      type: 'bar',
      data: { labels: [], datasets: [] },
      options: {},
    });
  });

  describe('generateChartImage', () => {
    const mockPlot = {
      id: 'plot1',
      type: 'bar',
      title: 'Test Plot',
    };

    const mockData = [
      { label: 'A', value: 10 },
      { label: 'B', value: 20 },
    ];

    it('should generate a PNG image by default', async () => {
      const mockBuffer = Buffer.from('mock-png-data');
      mockToBuffer.mockResolvedValue(mockBuffer);

      const result = await generateChartImage(mockPlot, mockData);

      expect(plotRegistry.registerChartComponents).toHaveBeenCalledOnce();
      expect(plotConfiguration.buildChartConfiguration).toHaveBeenCalledWith(
        mockPlot,
        mockData
      );
      expect(Canvas).toHaveBeenCalledWith(800, 600);
      expect(mockCanvas.getContext).toHaveBeenCalledWith('2d');
      expect(Chart).toHaveBeenCalled();
      expect(mockToBuffer).toHaveBeenCalledWith('png');
      expect(mockDestroy).toHaveBeenCalledOnce();
      expect(result).toBe(mockBuffer);
    });

    it('should generate a PNG image when format is explicitly specified', async () => {
      const mockBuffer = Buffer.from('mock-png-data');
      mockToBuffer.mockResolvedValue(mockBuffer);

      const result = await generateChartImage(mockPlot, mockData, 'png');

      expect(mockToBuffer).toHaveBeenCalledWith('png');
      expect(result).toBe(mockBuffer);
    });

    it('should generate a JPEG image when format is jpeg', async () => {
      const mockBuffer = Buffer.from('mock-jpeg-data');
      mockToBuffer.mockResolvedValue(mockBuffer);

      const result = await generateChartImage(mockPlot, mockData, 'jpeg');

      expect(mockToBuffer).toHaveBeenCalledWith('jpg', { quality: 0.95 });
      expect(result).toBe(mockBuffer);
    });

    it('should generate an SVG image when format is svg', async () => {
      const mockBuffer = Buffer.from('mock-svg-data');
      mockToBuffer.mockResolvedValue(mockBuffer);

      const result = await generateChartImage(mockPlot, mockData, 'svg');

      expect(mockToBuffer).toHaveBeenCalledWith('svg');
      expect(result).toBe(mockBuffer);
    });

    it('should throw an error for unsupported image format', async () => {
      await expect(
        generateChartImage(mockPlot, mockData, 'gif' as any)
      ).rejects.toThrow('Unsupported image format: gif');

      expect(mockDestroy).not.toHaveBeenCalled();
    });

    it('should destroy the chart after generating the image', async () => {
      const mockBuffer = Buffer.from('mock-data');
      mockToBuffer.mockResolvedValue(mockBuffer);

      await generateChartImage(mockPlot, mockData);

      expect(mockDestroy).toHaveBeenCalledOnce();
    });

    it('should destroy the chart even if toBuffer fails', async () => {
      mockToBuffer.mockRejectedValue(new Error('Buffer generation failed'));

      await expect(generateChartImage(mockPlot, mockData)).rejects.toThrow(
        'Buffer generation failed'
      );

      expect(mockDestroy).not.toHaveBeenCalled();
    });

    it('should create canvas with default dimensions (800x600)', async () => {
      const mockBuffer = Buffer.from('mock-data');
      mockToBuffer.mockResolvedValue(mockBuffer);

      await generateChartImage(mockPlot, mockData);

      expect(Canvas).toHaveBeenCalledWith(800, 600);
    });

    it('should pass the chart configuration to Chart constructor', async () => {
      const mockConfig = {
        type: 'line' as const,
        data: { labels: ['X', 'Y'], datasets: [{ data: [1, 2] }] },
        options: { responsive: false },
      };

      vi.mocked(plotConfiguration.buildChartConfiguration).mockReturnValue(
        mockConfig as any
      );
      mockToBuffer.mockResolvedValue(Buffer.from('data'));

      await generateChartImage(mockPlot, mockData);

      expect(Chart).toHaveBeenCalledWith(mockContext, mockConfig);
    });

    it('should call registerChartComponents before building configuration', async () => {
      const callOrder: string[] = [];

      vi.mocked(plotRegistry.registerChartComponents).mockImplementation(() => {
        callOrder.push('register');
      });

      vi.mocked(plotConfiguration.buildChartConfiguration).mockImplementation(
        () => {
          callOrder.push('build');
          return {
            type: 'bar',
            data: { labels: [], datasets: [] },
            options: {},
          };
        }
      );

      mockToBuffer.mockResolvedValue(Buffer.from('data'));

      await generateChartImage(mockPlot, mockData);

      expect(callOrder).toEqual(['register', 'build']);
    });

    it('should handle empty data array', async () => {
      const mockBuffer = Buffer.from('mock-data');
      mockToBuffer.mockResolvedValue(mockBuffer);

      const result = await generateChartImage(mockPlot, []);

      expect(plotConfiguration.buildChartConfiguration).toHaveBeenCalledWith(
        mockPlot,
        []
      );
      expect(result).toBe(mockBuffer);
    });

    it('should handle complex plot configurations', async () => {
      const complexPlot = {
        id: 'complex-plot',
        type: 'line',
        title: 'Complex Plot',
        xAxis: { field: 'date' },
        yAxis: { field: 'value' },
        options: { scales: { y: { beginAtZero: true } } },
      };

      const mockBuffer = Buffer.from('mock-data');
      mockToBuffer.mockResolvedValue(mockBuffer);

      const result = await generateChartImage(complexPlot, mockData);

      expect(plotConfiguration.buildChartConfiguration).toHaveBeenCalledWith(
        complexPlot,
        mockData
      );
      expect(result).toBe(mockBuffer);
    });
  });
});
