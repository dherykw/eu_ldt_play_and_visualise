// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Op } from 'sequelize';
import {
  findReportsDueForExecution,
  updateReportNextRun,
  processReportInstanceGeneration,
  processScheduledReports,
  getNextScheduledRun,
  calculateNextExecutionInterval,
  executeScheduledInstanceGeneration,
  MAX_TASK_INTERVAL_SECONDS,
} from '../../../src/utils/reportGenerationTask';
import { Report } from '../../../src/models/report.model';
import { ILogger } from '../../../src/utils/tasks-manager/createLogger';
import { getMapByIdService } from '../../../src/services/map.service';
import { generateReportFileService } from '../../../src/services/report-file.service';
import { createInstanceService } from '../../../src/services/instance.service';
import { createDocumentService } from '../../../src/services/document.service';
import { calculateNextRun } from '../../../src/utils/report.utils';

vi.mock('../../../src/models/report.model');
vi.mock('../../../src/services/map.service');
vi.mock('../../../src/services/report-file.service');
vi.mock('../../../src/services/instance.service');
vi.mock('../../../src/services/document.service');
vi.mock('@config/db');
vi.mock('../../../src/utils/report.utils');

afterEach(() => {
  vi.clearAllMocks();
});

describe('findReportsDueForExecution', () => {
  it('should query reports with next_run in lookahead window', async () => {
    const currentTime = new Date('2025-01-01T10:00:00Z');
    const lookaheadSeconds = 10;
    const mockReports = [
      { id: 'report-1', next_run: new Date('2025-01-01T10:00:05Z') },
    ];

    vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

    const result = await findReportsDueForExecution(
      currentTime,
      lookaheadSeconds
    );

    expect(result).toEqual(mockReports);
    expect(Report.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          next_run: expect.objectContaining({
            [Op.lte]: expect.any(Date),
            [Op.ne]: null,
          }),
        }),
      })
    );
  });

  it('should return empty array when no reports are due', async () => {
    const currentTime = new Date('2025-01-01T10:00:00Z');
    const lookaheadSeconds = 10;

    vi.mocked(Report.findAll).mockResolvedValue([]);

    const result = await findReportsDueForExecution(
      currentTime,
      lookaheadSeconds
    );

    expect(result).toEqual([]);
  });

  it('should calculate correct lookahead time', async () => {
    const currentTime = new Date('2025-01-01T10:00:00Z');
    const lookaheadSeconds = 10;

    vi.mocked(Report.findAll).mockResolvedValue([]);

    await findReportsDueForExecution(currentTime, lookaheadSeconds);

    const expectedTargetTime = new Date(
      currentTime.getTime() + lookaheadSeconds * 1000
    );
    expect(Report.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          next_run: expect.objectContaining({
            [Op.lte]: expectedTargetTime,
          }),
        }),
      })
    );
  });

  it('should handle multiple reports', async () => {
    const currentTime = new Date('2025-01-01T10:00:00Z');
    const mockReports = [
      { id: 'report-1' },
      { id: 'report-2' },
      { id: 'report-3' },
    ];

    vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

    const result = await findReportsDueForExecution(currentTime, 10);

    expect(result).toHaveLength(3);
  });
});

describe('updateReportNextRun', () => {
  it('should update report with calculated next run', async () => {
    const reportId = 'report-1';
    const frequency = 'FREQ=DAILY';
    const baseTime = new Date('2025-01-01T10:00:00Z');
    const nextRunDate = new Date('2025-01-02T10:00:00Z');

    vi.mocked(calculateNextRun).mockReturnValue(nextRunDate);
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await updateReportNextRun(reportId, frequency, baseTime);

    expect(calculateNextRun).toHaveBeenCalledWith(frequency, baseTime);
    expect(Report.update).toHaveBeenCalledWith(
      { next_run: nextRunDate },
      expect.objectContaining({
        where: { id: reportId },
        transaction: undefined,
      })
    );
  });

  it('should update report with null when next run is null', async () => {
    const reportId = 'report-1';
    const frequency = 'INVALID';
    const baseTime = new Date('2025-01-01T10:00:00Z');

    vi.mocked(calculateNextRun).mockReturnValue(null);
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await updateReportNextRun(reportId, frequency, baseTime);

    expect(Report.update).toHaveBeenCalledWith(
      { next_run: null },
      expect.objectContaining({
        where: { id: reportId },
      })
    );
  });

  it('should pass transaction when provided', async () => {
    const reportId = 'report-1';
    const frequency = 'FREQ=DAILY';
    const baseTime = new Date('2025-01-01T10:00:00Z');
    const mockTransaction = {} as any;

    vi.mocked(calculateNextRun).mockReturnValue(
      new Date('2025-01-02T10:00:00Z')
    );
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await updateReportNextRun(reportId, frequency, baseTime, mockTransaction);

    expect(Report.update).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        transaction: mockTransaction,
      })
    );
  });
});

describe('processReportInstanceGeneration', () => {
  const mockLogger: ILogger = {
    info: vi.fn(),
    error: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should complete full flow on success', async () => {
    const mockReport = {
      map_id: 'map-1',
      id: 'report-1',
      frecuency: 'FREQ=DAILY',
      next_run: new Date('2025-01-01T10:00:00Z'),
    } as any;

    const mockMapData = { id: 'map-1' };
    const mockPdfBuffer = Buffer.from('pdf-content');
    const mockInstance = { id: 'instance-1' };

    vi.mocked(getMapByIdService).mockResolvedValue(mockMapData as any);
    vi.mocked(generateReportFileService).mockResolvedValue(mockPdfBuffer);
    vi.mocked(createInstanceService).mockResolvedValue(mockInstance as any);
    vi.mocked(createDocumentService).mockResolvedValue({} as any);
    vi.mocked(calculateNextRun).mockReturnValue(
      new Date('2025-01-02T10:00:00Z')
    );

    await processReportInstanceGeneration(
      mockReport,
      mockLogger,
      new Date('2025-01-01T10:00:00Z')
    );

    expect(getMapByIdService).toHaveBeenCalledWith('map-1');
    expect(generateReportFileService).toHaveBeenCalledWith(
      mockMapData,
      'report-1',
      expect.any(Date)
    );
    expect(createInstanceService).toHaveBeenCalled();
    expect(createDocumentService).toHaveBeenCalled();
    expect(mockLogger.info).toHaveBeenCalled();
  });

  it('should handle map fetch failure', async () => {
    const mockReport = {
      map_id: 'map-1',
      id: 'report-1',
      frecuency: 'FREQ=DAILY',
      next_run: new Date('2025-01-01T10:00:00Z'),
    } as any;

    const mapError = new Error('Map not found');
    vi.mocked(getMapByIdService).mockRejectedValue(mapError);
    vi.mocked(calculateNextRun).mockReturnValue(
      new Date('2025-01-02T10:00:00Z')
    );
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await processReportInstanceGeneration(
      mockReport,
      mockLogger,
      new Date('2025-01-01T10:00:00Z')
    );

    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.stringContaining('Failed to fetch map')
    );
    expect(Report.update).toHaveBeenCalled();
  });

  it('should handle null map data', async () => {
    const mockReport = {
      map_id: 'map-1',
      id: 'report-1',
      frecuency: 'FREQ=DAILY',
      next_run: new Date('2025-01-01T10:00:00Z'),
    } as any;

    vi.mocked(getMapByIdService).mockResolvedValue(null);
    vi.mocked(calculateNextRun).mockReturnValue(
      new Date('2025-01-02T10:00:00Z')
    );
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await processReportInstanceGeneration(
      mockReport,
      mockLogger,
      new Date('2025-01-01T10:00:00Z')
    );

    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.stringContaining('Map not found')
    );
    expect(Report.update).toHaveBeenCalled();
  });

  it('should handle PDF generation failure', async () => {
    const mockReport = {
      map_id: 'map-1',
      id: 'report-1',
      frecuency: 'FREQ=DAILY',
      next_run: new Date('2025-01-01T10:00:00Z'),
    } as any;

    const mockMapData = { id: 'map-1' };
    const pdfError = new Error('PDF generation failed');

    vi.mocked(getMapByIdService).mockResolvedValue(mockMapData as any);
    vi.mocked(generateReportFileService).mockRejectedValue(pdfError);
    vi.mocked(calculateNextRun).mockReturnValue(
      new Date('2025-01-02T10:00:00Z')
    );
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await processReportInstanceGeneration(
      mockReport,
      mockLogger,
      new Date('2025-01-01T10:00:00Z')
    );

    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.stringContaining('Failed to generate PDF')
    );
    expect(Report.update).toHaveBeenCalled();
  });

  it('should rollback transaction on instance creation failure', async () => {
    const mockReport = {
      map_id: 'map-1',
      id: 'report-1',
      frecuency: 'FREQ=DAILY',
      next_run: new Date('2025-01-01T10:00:00Z'),
    } as any;

    const mockMapData = { id: 'map-1' };
    const mockPdfBuffer = Buffer.from('pdf-content');
    const instanceError = new Error('Instance creation failed');

    vi.mocked(getMapByIdService).mockResolvedValue(mockMapData as any);
    vi.mocked(generateReportFileService).mockResolvedValue(mockPdfBuffer);
    vi.mocked(createInstanceService).mockRejectedValue(instanceError);
    vi.mocked(calculateNextRun).mockReturnValue(
      new Date('2025-01-02T10:00:00Z')
    );
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await processReportInstanceGeneration(
      mockReport,
      mockLogger,
      new Date('2025-01-01T10:00:00Z')
    );

    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.stringContaining('Failed to process report')
    );
    expect(Report.update).toHaveBeenCalled();
  });
});

describe('processScheduledReports', () => {
  const mockLogger: ILogger = {
    info: vi.fn(),
    error: vi.fn(),
  };

  it('should process all reports due for execution', async () => {
    const mockReports = [
      { id: 'report-1', map_id: 'map-1', frecuency: 'FREQ=DAILY' },
      { id: 'report-2', map_id: 'map-2', frecuency: 'FREQ=WEEKLY' },
    ] as any;

    vi.mocked(Report.findAll).mockResolvedValue(mockReports);
    vi.mocked(getMapByIdService).mockResolvedValue(null);
    vi.mocked(calculateNextRun).mockReturnValue(new Date());
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    const currentTime = new Date('2025-01-01T10:00:00Z');

    await processScheduledReports(mockLogger, currentTime);

    expect(Report.findAll).toHaveBeenCalled();
    expect(mockLogger.info).toHaveBeenCalledWith(
      expect.stringContaining('Found 2 reports')
    );
  });

  it('should handle processing errors gracefully', async () => {
    const error = new Error('Database error');
    vi.mocked(Report.findAll).mockRejectedValue(error);

    const currentTime = new Date('2025-01-01T10:00:00Z');

    await processScheduledReports(mockLogger, currentTime);

    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.stringContaining('Failed to process scheduled reports')
    );
  });

  it('should log number of reports found', async () => {
    const mockReports = Array.from({ length: 5 }, (_, i) => ({
      id: `report-${i}`,
    }));

    vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);

    await processScheduledReports(mockLogger, new Date('2025-01-01T10:00:00Z'));

    expect(mockLogger.info).toHaveBeenCalledWith(
      expect.stringContaining('Found 5 reports')
    );
  });
});

describe('getNextScheduledRun', () => {
  it('should return next scheduled run date', async () => {
    const nextRunDate = new Date('2025-01-02T10:00:00Z');
    const mockReport = {
      next_run: nextRunDate,
    };

    vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

    const result = await getNextScheduledRun();

    expect(result).toBe(nextRunDate);
    expect(Report.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          next_run: {
            [Op.ne]: null,
          },
        }),
        order: [['next_run', 'ASC']],
        attributes: ['next_run'],
        limit: 1,
      })
    );
  });

  it('should return null when no reports are scheduled', async () => {
    vi.mocked(Report.findOne).mockResolvedValue(null);

    const result = await getNextScheduledRun();

    expect(result).toBeNull();
  });

  it('should query earliest next_run in ascending order', async () => {
    const mockReport = {
      next_run: new Date('2025-01-02T10:00:00Z'),
    };

    vi.mocked(Report.findOne).mockResolvedValue(mockReport as any);

    await getNextScheduledRun();

    expect(Report.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        order: [['next_run', 'ASC']],
      })
    );
  });

  it('should exclude null next_run values', async () => {
    vi.mocked(Report.findOne).mockResolvedValue(null);

    await getNextScheduledRun();

    expect(Report.findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          next_run: {
            [Op.ne]: null,
          },
        }),
      })
    );
  });
});

describe('calculateNextExecutionInterval', () => {
  it('should return max interval when no next run', () => {
    const currentTime = new Date('2025-01-01T10:00:00Z');

    const result = calculateNextExecutionInterval(null, currentTime, 5, 300);

    expect(result).toBe(300);
  });

  it('should calculate interval correctly', () => {
    const currentTime = new Date('2025-01-01T10:00:00Z');
    const nextRun = new Date('2025-01-01T10:01:00Z');

    const result = calculateNextExecutionInterval(nextRun, currentTime, 5, 300);

    expect(result).toBe(55); // 60 - 5 buffer
  });

  it('should cap interval at max value', () => {
    const currentTime = new Date('2025-01-01T10:00:00Z');
    const nextRun = new Date('2025-01-01T10:10:00Z');

    const result = calculateNextExecutionInterval(nextRun, currentTime, 5, 300);

    expect(result).toBeLessThanOrEqual(300);
  });

  it('should return 1 second minimum when interval is zero or negative', () => {
    const currentTime = new Date('2025-01-01T10:00:00Z');
    const nextRun = new Date('2025-01-01T09:59:50Z');

    const result = calculateNextExecutionInterval(nextRun, currentTime, 5, 300);

    expect(result).toBe(1);
  });

  it('should apply buffer correctly', () => {
    const currentTime = new Date('2025-01-01T10:00:00Z');
    const nextRun = new Date('2025-01-01T10:01:00Z');
    const buffer = 10;

    const result = calculateNextExecutionInterval(
      nextRun,
      currentTime,
      buffer,
      300
    );

    expect(result).toBe(50); // 60 - 10 buffer
  });

  it('should handle large intervals', () => {
    const currentTime = new Date('2025-01-01T10:00:00Z');
    const nextRun = new Date('2025-02-01T10:00:00Z');

    const result = calculateNextExecutionInterval(nextRun, currentTime, 5, 300);

    expect(result).toBe(300); // Should cap at max
  });

  it('should handle fractional seconds correctly', () => {
    const currentTime = new Date('2025-01-01T10:00:00.000Z');
    const nextRun = new Date('2025-01-01T10:00:30.500Z');

    const result = calculateNextExecutionInterval(nextRun, currentTime, 5, 300);

    expect(result).toBeCloseTo(25.5, 1);
  });
});

describe('executeScheduledInstanceGeneration', () => {
  const mockLogger: ILogger = {
    info: vi.fn(),
    error: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return next interval on success', async () => {
    const nextRunDate = new Date('2025-01-01T10:01:00Z');

    vi.mocked(Report.findAll).mockResolvedValue([]);
    vi.mocked(Report.findOne).mockResolvedValue({
      next_run: nextRunDate,
    } as any);

    const result = await executeScheduledInstanceGeneration(mockLogger);

    expect(result.nextIntervalSeconds).toBeGreaterThan(0);
    expect(result.error).toBeNull();
  });

  it('should return max interval when no reports scheduled', async () => {
    vi.mocked(Report.findAll).mockResolvedValue([]);
    vi.mocked(Report.findOne).mockResolvedValue(null);

    const result = await executeScheduledInstanceGeneration(mockLogger);

    expect(result.nextIntervalSeconds).toBe(MAX_TASK_INTERVAL_SECONDS);
    expect(result.error).toBeNull();
  });

  it('should process reports before calculating next run', async () => {
    const mockReports = [
      {
        id: 'report-1',
        map_id: 'map-1',
        frecuency: 'FREQ=DAILY',
        next_run: new Date(),
      },
    ] as any;

    vi.mocked(Report.findAll).mockResolvedValue(mockReports);
    vi.mocked(Report.findOne).mockResolvedValue(null);
    vi.mocked(getMapByIdService).mockResolvedValue(null);
    vi.mocked(calculateNextRun).mockReturnValue(new Date());
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await executeScheduledInstanceGeneration(mockLogger);

    expect(Report.findAll).toHaveBeenCalled();
  });

  it('should return error message on critical failure', async () => {
    const error = new Error('Database connection failed');
    vi.mocked(Report.findAll).mockResolvedValue([]);
    vi.mocked(Report.findOne).mockRejectedValue(error);

    const result = await executeScheduledInstanceGeneration(mockLogger);

    expect(result.error).toBe(error.message);
    expect(result.nextIntervalSeconds).toBe(MAX_TASK_INTERVAL_SECONDS);
    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.stringContaining('Critical error')
    );
  });

  it('should log next execution time', async () => {
    const nextRunDate = new Date('2025-01-01T10:01:00Z');

    vi.mocked(Report.findAll).mockResolvedValue([]);
    vi.mocked(Report.findOne).mockResolvedValue({
      next_run: nextRunDate,
    } as any);

    await executeScheduledInstanceGeneration(mockLogger);

    expect(mockLogger.info).toHaveBeenCalledWith(
      expect.stringContaining('Next scheduled instance generation')
    );
  });

  it('should use fresh timestamps for accurate interval calculation', async () => {
    const nextRunDate = new Date(Date.now() + 60000);

    vi.mocked(Report.findAll).mockResolvedValue([]);
    vi.mocked(Report.findOne).mockResolvedValue({
      next_run: nextRunDate,
    } as any);

    const result = await executeScheduledInstanceGeneration(mockLogger);

    expect(result.nextIntervalSeconds).toBeGreaterThan(0);
    expect(result.nextIntervalSeconds).toBeLessThanOrEqual(300);
  });
});
