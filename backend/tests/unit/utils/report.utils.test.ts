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
  calculateNextRun,
} from '../../../src/utils/report.utils';
import { exportPlotAsImageService } from '../../../src/services/plotExport.service';

vi.mock('../../../src/services/plotExport.service');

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
            map_id: 'map-1',
            plot_id: 'plot-1',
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
            map_id: 'map-1',
            plot_id: 'plot-1',
            configuration: { dataLayerId: 'layer-1' },
          },
          {
            map_id: 'map-1',
            plot_id: 'plot-2',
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
            map_id: 'map-1',
            plot_id: 'plot-1',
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

describe('calculateNextRun', () => {
  it('should calculate next run date for a valid RRULE string', () => {
    const baseDate = new Date('2025-01-01T10:00:00Z');
    const rruleString = 'DTSTART:20250101T100000Z\nRRULE:FREQ=DAILY;COUNT=5';

    const result = calculateNextRun(rruleString, baseDate);

    expect(result).toBeInstanceOf(Date);
    expect(result).not.toBeNull();
    expect(result!.getTime()).toBeGreaterThan(baseDate.getTime());
  });

  it('should return null for invalid RRULE string', () => {
    const baseDate = new Date('2025-01-01T10:00:00Z');
    const invalidRruleString = 'INVALID_RRULE_STRING';

    const result = calculateNextRun(invalidRruleString, baseDate);

    expect(result).toBeNull();
  });

  it('should return next occurrence for DAILY frequency', () => {
    const baseDate = new Date('2025-01-01T10:00:00Z');
    const rruleString = 'DTSTART:20250101T100000Z\nRRULE:FREQ=DAILY;COUNT=5';

    const result = calculateNextRun(rruleString, baseDate);

    expect(result).not.toBeNull();
    // Next run should be the next day at the same time
    const expectedNextDay = new Date('2025-01-02T10:00:00Z');
    expect(result!.getUTCFullYear()).toBe(expectedNextDay.getUTCFullYear());
    expect(result!.getUTCMonth()).toBe(expectedNextDay.getUTCMonth());
    expect(result!.getUTCDate()).toBe(expectedNextDay.getUTCDate());
  });

  it('should return next occurrence for WEEKLY frequency', () => {
    const baseDate = new Date('2025-01-01T10:00:00Z');
    const rruleString = 'DTSTART:20250101T100000Z\nRRULE:FREQ=WEEKLY;COUNT=5';

    const result = calculateNextRun(rruleString, baseDate);

    expect(result).not.toBeNull();
    // Next run should be 7 days later
    const expectedNextWeek = new Date('2025-01-08T10:00:00Z');
    expect(result!.getUTCFullYear()).toBe(expectedNextWeek.getUTCFullYear());
    expect(result!.getUTCMonth()).toBe(expectedNextWeek.getUTCMonth());
    expect(result!.getUTCDate()).toBe(expectedNextWeek.getUTCDate());
  });

  it('should return next occurrence for MONTHLY frequency', () => {
    const baseDate = new Date('2025-01-01T10:00:00Z');
    const rruleString = 'DTSTART:20250101T100000Z\nRRULE:FREQ=MONTHLY;COUNT=5';

    const result = calculateNextRun(rruleString, baseDate);

    expect(result).not.toBeNull();
    // Next run should be next month on the same day
    const expectedNextMonth = new Date('2025-02-01T10:00:00Z');
    expect(result!.getUTCFullYear()).toBe(expectedNextMonth.getUTCFullYear());
    expect(result!.getUTCMonth()).toBe(expectedNextMonth.getUTCMonth());
    expect(result!.getUTCDate()).toBe(expectedNextMonth.getUTCDate());
  });

  it('should handle timezone-aware base dates', () => {
    const baseDate = new Date('2025-01-15T14:30:00Z');
    const rruleString = 'DTSTART:20250115T143000Z\nRRULE:FREQ=DAILY;COUNT=3';

    const result = calculateNextRun(rruleString, baseDate);

    expect(result).not.toBeNull();
    expect(result!.getUTCHours()).toBe(14);
    expect(result!.getUTCMinutes()).toBe(30);
  });

  it('should return null for malformed RRULE format', () => {
    const baseDate = new Date('2025-01-01T10:00:00Z');
    const malformedRrule = 'DTSTART:INVALID_DATE\nRRULE:FREQ=DAILY';

    const result = calculateNextRun(malformedRrule, baseDate);

    expect(result).toBeNull();
  });

  it('should return null for empty RRULE string', () => {
    const baseDate = new Date('2025-01-01T10:00:00Z');

    const result = calculateNextRun('', baseDate);

    expect(result).toBeNull();
  });

  it('should handle RRULE with COUNT parameter', () => {
    const baseDate = new Date('2025-01-01T10:00:00Z');
    const rruleString = 'DTSTART:20250101T100000Z\nRRULE:FREQ=DAILY;COUNT=2';

    const result = calculateNextRun(rruleString, baseDate);

    // Should return the next occurrence (2025-01-02)
    expect(result).not.toBeNull();
    expect(result!.getUTCDate()).toBe(2);
  });

  it('should handle RRULE with UNTIL parameter', () => {
    const baseDate = new Date('2025-01-01T10:00:00Z');
    const rruleString =
      'DTSTART:20250101T100000Z\nRRULE:FREQ=DAILY;UNTIL=20250110T100000Z';

    const result = calculateNextRun(rruleString, baseDate);

    expect(result).not.toBeNull();
    expect(result!.getUTCDate()).toBe(2);
  });

  it('should return null when no next occurrence exists (after UNTIL)', () => {
    const baseDate = new Date('2025-01-15T10:00:00Z');
    const rruleString =
      'DTSTART:20250101T100000Z\nRRULE:FREQ=DAILY;UNTIL=20250110T100000Z';

    const result = calculateNextRun(rruleString, baseDate);

    // Should return null because base date is after UNTIL date
    expect(result).toBeNull();
  });

  it('should handle RRULE with INTERVAL parameter', () => {
    const baseDate = new Date('2025-01-01T10:00:00Z');
    const rruleString =
      'DTSTART:20250101T100000Z\nRRULE:FREQ=DAILY;INTERVAL=2;COUNT=3';

    const result = calculateNextRun(rruleString, baseDate);

    expect(result).not.toBeNull();
    // Next occurrence should be 2 days later
    expect(result!.getUTCDate()).toBe(3);
  });

  it('should handle RRULE with BYDAY parameter', () => {
    const baseDate = new Date('2025-01-06T10:00:00Z'); // Monday
    const rruleString =
      'DTSTART:20250106T100000Z\nRRULE:FREQ=WEEKLY;BYDAY=WE;COUNT=3';

    const result = calculateNextRun(rruleString, baseDate);

    expect(result).not.toBeNull();
    // Next Wednesday should be 2 days later
    expect(result!.getUTCDate()).toBe(8);
  });

  it('should preserve UTC time values', () => {
    const baseDate = new Date('2025-01-01T23:59:59Z');
    const rruleString = 'DTSTART:20250101T235959Z\nRRULE:FREQ=DAILY;COUNT=2';

    const result = calculateNextRun(rruleString, baseDate);

    expect(result).not.toBeNull();
    expect(result!.getUTCHours()).toBe(23);
    expect(result!.getUTCMinutes()).toBe(59);
    expect(result!.getUTCSeconds()).toBe(59);
  });

  it('should handle dates at month boundaries', () => {
    const baseDate = new Date('2025-01-31T10:00:00Z');
    const rruleString = 'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY;COUNT=3';

    const result = calculateNextRun(rruleString, baseDate);

    expect(result).not.toBeNull();
    // February doesn't have 31 days, so it should handle gracefully
    expect(result).toBeInstanceOf(Date);
  });

  it('should return next occurrence excluding the base date itself', () => {
    const baseDate = new Date('2025-01-01T10:00:00Z');
    const rruleString = 'DTSTART:20250101T100000Z\nRRULE:FREQ=DAILY;COUNT=5';

    const result = calculateNextRun(rruleString, baseDate);

    expect(result).not.toBeNull();
    expect(result!.getTime()).toBeGreaterThan(baseDate.getTime());
  });

  it('should handle case-insensitive RRULE parsing', () => {
    const baseDate = new Date('2025-01-01T10:00:00Z');
    const rruleString = 'dtstart:20250101T100000Z\nrrule:freq=daily;count=5';

    const result = calculateNextRun(rruleString, baseDate);

    // rrule library may or may not handle case insensitivity, but should not crash
    expect(result === null || result instanceof Date).toBe(true);
  });

  it('should handle very large INTERVAL values', () => {
    const baseDate = new Date('2025-01-01T10:00:00Z');
    const rruleString =
      'DTSTART:20250101T100000Z\nRRULE:FREQ=DAILY;INTERVAL=365;COUNT=2';

    const result = calculateNextRun(rruleString, baseDate);

    expect(result).not.toBeNull();
    // Next occurrence should be approximately 1 year later
    expect(result!.getFullYear()).toBe(2026);
  });
});
