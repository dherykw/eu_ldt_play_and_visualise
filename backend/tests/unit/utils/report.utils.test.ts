// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import sharp from 'sharp';
import {
  getFileReportName,
  generateErrorPlotImage,
  preparePlotConfigurations,
  generatePlotImages,
  generatePdf,
} from '../../../src/utils/report.utils';
import { ReportImageInput } from '../../../src/utils/PdfBuilder';
import { exportPlotAsImageService } from '../../../src/services/plotExport.service';
import { PdfBuilder } from '../../../src/utils/PdfBuilder';

vi.mock('../../../src/services/plotExport.service');
vi.mock('../../../src/utils/PdfBuilder');

afterEach(() => {
  vi.clearAllMocks();
});

describe('getFileReportName', () => {
  it('should return the correct file name for a given timestamp', () => {
    const timestamp = 1678886400000;
    const expectedFileName = 'report_1678886400000.pdf';
    const result = getFileReportName(timestamp);
    expect(result).toBe(expectedFileName);
  });

  it('should handle different timestamps correctly', () => {
    const timestamp1 = 12345;
    const expectedFileName1 = 'report_12345.pdf';
    expect(getFileReportName(timestamp1)).toBe(expectedFileName1);

    const timestamp2 = 9876543210;
    const expectedFileName2 = 'report_9876543210.pdf';
    expect(getFileReportName(timestamp2)).toBe(expectedFileName2);
  });

  it('should return a string ending with .pdf', () => {
    const timestamp = Date.now();
    const result = getFileReportName(timestamp);
    expect(result).toMatch(/\.pdf$/);
  });

  it('should return a string starting with report_', () => {
    const timestamp = Date.now();
    const result = getFileReportName(timestamp);
    expect(result).toMatch(/^report_/);
  });
});

describe('generateErrorPlotImage', () => {
  it('should generate buffer with specified dimensions', async () => {
    const width = 400;
    const height = 300;
    const buffer = await generateErrorPlotImage(width, height);

    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(0);

    // Verify it's a valid PNG by checking metadata
    const metadata = await sharp(buffer).metadata();
    expect(metadata.width).toBe(width);
    expect(metadata.height).toBe(height);
  });

  it('should return PNG format buffer', async () => {
    const buffer = await generateErrorPlotImage(100, 100);

    // PNG files start with specific magic bytes: 0x89 0x50 0x4E 0x47
    expect(buffer[0]).toBe(0x89);
    expect(buffer[1]).toBe(0x50);
    expect(buffer[2]).toBe(0x4e);
    expect(buffer[3]).toBe(0x47);
  });

  it('buffer should be valid image data', async () => {
    const buffer = await generateErrorPlotImage(200, 200);

    // Should not throw when parsing as image
    const metadata = await sharp(buffer).metadata();
    expect(metadata.format).toBe('png');
    expect(metadata.width).toBeGreaterThan(0);
    expect(metadata.height).toBeGreaterThan(0);
  });

  it('should generate different buffers for different dimensions', async () => {
    const buffer1 = await generateErrorPlotImage(100, 100);
    const buffer2 = await generateErrorPlotImage(200, 200);

    // Buffers should be different due to different dimensions
    expect(buffer1.toString('hex')).not.toBe(buffer2.toString('hex'));
  });

  it('should maintain aspect ratio from input dimensions', async () => {
    const width = 800;
    const height = 600;
    const buffer = await generateErrorPlotImage(width, height);

    const metadata = await sharp(buffer).metadata();
    expect(metadata.width).toBe(width);
    expect(metadata.height).toBe(height);
  });
});

describe('preparePlotConfigurations', () => {
  it('should return empty array when report has no plots', () => {
    const report = {
      plots: [],
      map: { plots: [] },
    } as any;

    const result = preparePlotConfigurations(report);
    expect(result).toEqual([]);
  });

  it('should return empty array when plots is undefined', () => {
    const report = {
      plots: undefined,
      map: { plots: [] },
    } as any;

    const result = preparePlotConfigurations(report);
    expect(result).toEqual([]);
  });

  it('should extract dataLayerId from plot configuration', () => {
    const report = {
      plots: ['plot-1'],
      map: {
        plots: [
          {
            id: 'plot-1',
            configuration: { dataLayerId: 'layer-123' },
          },
        ],
      },
    } as any;

    const result = preparePlotConfigurations(report);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      plotId: 'plot-1',
      dataLayerId: 'layer-123',
      hasError: false,
    });
  });

  it('should mark as error when plot configuration is missing', () => {
    const report = {
      plots: ['plot-1'],
      map: {
        plots: [],
      },
    } as any;

    const result = preparePlotConfigurations(report);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      plotId: 'plot-1',
      dataLayerId: null,
      hasError: true,
    });
  });

  it('should handle multiple plots with mixed configurations', () => {
    const report = {
      plots: ['plot-1', 'plot-2', 'plot-3'],
      map: {
        plots: [
          {
            id: 'plot-1',
            configuration: { dataLayerId: 'layer-1' },
          },
          {
            id: 'plot-2',
            configuration: { dataLayerId: 'layer-2' },
          },
        ],
      },
    } as any;

    const result = preparePlotConfigurations(report);

    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({
      plotId: 'plot-1',
      dataLayerId: 'layer-1',
      hasError: false,
    });
    expect(result[1]).toEqual({
      plotId: 'plot-2',
      dataLayerId: 'layer-2',
      hasError: false,
    });
    expect(result[2]).toEqual({
      plotId: 'plot-3',
      dataLayerId: null,
      hasError: true,
    });
  });

  it('should set dataLayerId to null for missing configurations', () => {
    const report = {
      plots: ['plot-missing'],
      map: {
        plots: [],
      },
    } as any;

    const result = preparePlotConfigurations(report);

    expect(result).toHaveLength(1);
    expect(result[0].plotId).toBe('plot-missing');
    expect(result[0].dataLayerId).toBeNull();
    expect(result[0].hasError).toBe(true);
  });

  it('should mark as error when configuration exists but dataLayerId is missing', () => {
    const report = {
      plots: ['plot-1'],
      map: {
        plots: [
          {
            id: 'plot-1',
            configuration: { otherKey: 'value' },
          },
        ],
      },
    } as any;

    const result = preparePlotConfigurations(report);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      plotId: 'plot-1',
      dataLayerId: null,
      hasError: true,
    });
  });
});

describe('generatePlotImages', () => {
  it('should return empty array when configurations are empty', async () => {
    const result = await generatePlotImages([]);
    expect(result).toEqual([]);
  });

  it('should generate plot image for valid configuration', async () => {
    const testBuffer = Buffer.from('test-image');
    vi.mocked(exportPlotAsImageService).mockResolvedValue(testBuffer);

    const configs = [
      {
        plotId: 'plot-1',
        dataLayerId: 'layer-1',
        hasError: false,
      },
    ];

    const result = await generatePlotImages(configs, 400, 300);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      buffer: testBuffer,
      dimensions: { width: 400, height: 300 },
      format: 'PNG',
    });
    expect(exportPlotAsImageService).toHaveBeenCalledWith(
      'layer-1',
      'plot-1',
      'png',
      400,
      300
    );
  });

  it('should generate error image when hasError is true', async () => {
    const configs = [
      {
        plotId: 'plot-1',
        dataLayerId: null,
        hasError: true,
      },
    ];

    const result = await generatePlotImages(configs, 400, 300);

    expect(result).toHaveLength(1);
    expect(result[0].dimensions).toEqual({ width: 400, height: 300 });
    expect(result[0].format).toBe('PNG');
    expect(result[0].buffer).toBeInstanceOf(Buffer);
    expect(exportPlotAsImageService).not.toHaveBeenCalled();
  });

  it('should generate error image when exportPlotAsImageService fails', async () => {
    vi.mocked(exportPlotAsImageService).mockRejectedValue(
      new Error('Export failed')
    );

    const configs = [
      {
        plotId: 'plot-1',
        dataLayerId: 'layer-1',
        hasError: false,
      },
    ];

    const result = await generatePlotImages(configs, 400, 300);

    expect(result).toHaveLength(1);
    expect(result[0].dimensions).toEqual({ width: 400, height: 300 });
    expect(result[0].format).toBe('PNG');
    expect(result[0].buffer).toBeInstanceOf(Buffer);
  });

  it('should handle multiple valid configurations', async () => {
    const buffer1 = Buffer.from('test-image-1');
    const buffer2 = Buffer.from('test-image-2');

    vi.mocked(exportPlotAsImageService)
      .mockResolvedValueOnce(buffer1)
      .mockResolvedValueOnce(buffer2);

    const configs = [
      {
        plotId: 'plot-1',
        dataLayerId: 'layer-1',
        hasError: false,
      },
      {
        plotId: 'plot-2',
        dataLayerId: 'layer-2',
        hasError: false,
      },
    ];

    const result = await generatePlotImages(configs, 400, 300);

    expect(result).toHaveLength(2);
    expect(result[0].buffer).toBe(buffer1);
    expect(result[1].buffer).toBe(buffer2);
    expect(exportPlotAsImageService).toHaveBeenCalledTimes(2);
  });

  it('should return images with correct dimensions', async () => {
    vi.mocked(exportPlotAsImageService).mockResolvedValue(Buffer.from('test'));

    const configs = [
      {
        plotId: 'plot-1',
        dataLayerId: 'layer-1',
        hasError: false,
      },
    ];

    const result = await generatePlotImages(configs, 800, 600);

    expect(result[0].dimensions).toEqual({ width: 800, height: 600 });
  });

  it('should use correct dataLayerId from configuration', async () => {
    vi.mocked(exportPlotAsImageService).mockResolvedValue(Buffer.from('test'));

    const configs = [
      {
        plotId: 'plot-1',
        dataLayerId: 'layer-xyz',
        hasError: false,
      },
    ];

    await generatePlotImages(configs, 400, 300);

    expect(exportPlotAsImageService).toHaveBeenCalledWith(
      'layer-xyz',
      'plot-1',
      'png',
      400,
      300
    );
  });

  it('should handle mix of valid, error-marked, and failed plots', async () => {
    const validBuffer = Buffer.from('valid-image');
    vi.mocked(exportPlotAsImageService)
      .mockResolvedValueOnce(validBuffer)
      .mockRejectedValueOnce(new Error('Export failed'));

    const configs = [
      {
        plotId: 'plot-1',
        dataLayerId: 'layer-1',
        hasError: false,
      },
      {
        plotId: 'plot-2',
        dataLayerId: null,
        hasError: true,
      },
      {
        plotId: 'plot-3',
        dataLayerId: 'layer-3',
        hasError: false,
      },
    ];

    const result = await generatePlotImages(configs, 400, 300);

    expect(result).toHaveLength(3);
    expect(result[0].buffer).toBe(validBuffer);
    expect(result[1].buffer).toBeInstanceOf(Buffer);
    expect(result[2].buffer).toBeInstanceOf(Buffer);
  });
});

describe('generatePdf', () => {
  it('should throw error when report map data is required for PDF generation', async () => {
    const report = {
      name: 'Test Report',
      map: null,
    } as any;
    const mapImage = Buffer.from('test-image');
    const mainImageDimensions = { width: 800, height: 600 };
    const reportDate = new Date();
    const secondaryImages: ReportImageInput[] = [];

    await expect(
      generatePdf(
        report,
        mapImage,
        mainImageDimensions,
        reportDate,
        secondaryImages
      )
    ).rejects.toThrow('Report map data is required for PDF generation');
  });

  it('should successfully generate and return PDF buffer', async () => {
    const mockPdfBuffer = Buffer.from('mock-pdf-data');
    const mockBuild = vi.fn().mockResolvedValue(mockPdfBuffer);
    const mockAddSecondaryImages = vi
      .fn()
      .mockReturnValue({ build: mockBuild });
    const mockAddMainImage = vi
      .fn()
      .mockReturnValue({ addSecondaryImages: mockAddSecondaryImages });
    const mockAddTitle = vi
      .fn()
      .mockReturnValue({ addMainImage: mockAddMainImage });

    vi.mocked(PdfBuilder).mockImplementation(function (this: any) {
      this.addTitle = mockAddTitle;
      return this;
    } as any);

    const report = {
      name: 'Test Report',
      map: { plots: [] },
    } as any;
    const mapImage = Buffer.from('test-image');
    const mainImageDimensions = { width: 800, height: 600 };
    const reportDate = new Date();
    const secondaryImages: ReportImageInput[] = [];

    const result = await generatePdf(
      report,
      mapImage,
      mainImageDimensions,
      reportDate,
      secondaryImages
    );

    expect(result).toBe(mockPdfBuffer);
  });
});
