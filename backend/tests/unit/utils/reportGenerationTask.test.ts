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
  executeScheduledInstanceGeneration,
  MAX_TASK_INTERVAL_SECONDS,
} from '../../../src/utils/reportGenerationTask';
import { Report } from '../../../src/models/report.model';
import { ILogger } from '../../../src/utils/tasks-manager/createLogger';
import { getMapByIdService } from '../../../src/services/map.service';
import { createInstanceService } from '../../../src/services/instance.service';
import { createDocumentService } from '../../../src/services/document.service';
import { generateReportFileService } from '../../../src/services/report.service';
import { sequelize } from '../../../src/config/db';

vi.mock('../../../src/models/report.model');
vi.mock('../../../src/services/map.service');
vi.mock('../../../src/services/report.service');
vi.mock('../../../src/services/instance.service');
vi.mock('../../../src/services/document.service');
vi.mock('../../../src/config/db');

afterEach(() => {
  vi.clearAllMocks();
});

describe('findReportsDueForExecution', () => {
  it('should retrieve reports due in lookahead window', async () => {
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

  it('should calculate correct lookahead deadline', async () => {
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
  it('should set next_run to null for invalid rrule', async () => {
    const reportId = 'report-1';
    const frequency = 'INVALID_RRULE_FORMAT';
    const baseTime = new Date('2025-01-31T10:00:00Z');
    const nextRunTime = new Date('2025-02-28T10:00:00Z');

    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await updateReportNextRun(reportId, frequency, baseTime, nextRunTime);

    expect(Report.update).toHaveBeenCalledWith(
      { next_run: null },
      expect.objectContaining({
        where: { id: reportId },
      })
    );
  });

  it('should include transaction when provided', async () => {
    const reportId = 'report-1';
    const frequency = 'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY';
    const baseTime = new Date('2025-01-31T10:00:00Z');
    const nextRunTime = new Date('2025-02-28T10:00:00Z');
    const mockTransaction = {} as any;

    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await updateReportNextRun(
      reportId,
      frequency,
      baseTime,
      nextRunTime,
      mockTransaction
    );

    expect(Report.update).toHaveBeenCalledWith(
      expect.any(Object),
      expect.objectContaining({
        transaction: mockTransaction,
      })
    );
  });

  it('should calculate next run in future when base date is in the past', async () => {
    const reportId = 'report-1';
    const frequency =
      'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY;BYMONTHDAY=-1';
    const pastCurrentDate = new Date('2022-01-31T10:00:00Z');
    const pastNextRun = new Date('2022-02-28T10:00:00Z');

    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await updateReportNextRun(
      reportId,
      frequency,
      pastCurrentDate,
      pastNextRun
    );

    const actualNextRun = vi.mocked(Report.update).mock.calls[0][0]
      .next_run as Date;

    expect(actualNextRun.toISOString()).toBe('2025-02-28T10:00:00.000Z');
  });
});

describe('processReportInstanceGeneration', () => {
  const mockLogger: ILogger = {
    info: vi.fn(),
    error: vi.fn(),
  };
  const mockTransaction = {
    commit: vi.fn(),
    rollback: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should complete full generation pipeline on success', async () => {
    const currentTime = new Date('2025-01-31T10:00:00Z');
    const nextRunTime = new Date('2025-02-28T10:00:00Z');
    const mockReport = {
      map_id: 'map-1',
      id: 'report-1',
      frecuency: 'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY',
      next_run: nextRunTime,
    } as any;

    const mockMapData = { id: 'map-1' };
    const mockPdfBuffer = Buffer.from('pdf-content');
    const mockInstance = { id: 'instance-1' };

    vi.mocked(sequelize.transaction).mockResolvedValue(mockTransaction as any);
    vi.mocked(getMapByIdService).mockResolvedValue(mockMapData as any);
    vi.mocked(generateReportFileService).mockResolvedValue(mockPdfBuffer);
    vi.mocked(createInstanceService).mockResolvedValue(mockInstance as any);
    vi.mocked(createDocumentService).mockResolvedValue({} as any);
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    const result = await processReportInstanceGeneration(
      mockReport,
      mockLogger,
      currentTime,
      nextRunTime
    );

    expect(result).toBe(true);
    expect(getMapByIdService).toHaveBeenCalledWith('map-1');
    expect(generateReportFileService).toHaveBeenCalledWith(
      mockMapData,
      'report-1',
      expect.any(Date)
    );
    expect(createInstanceService).toHaveBeenCalled();
    expect(createDocumentService).toHaveBeenCalled();
    expect(mockTransaction.commit).toHaveBeenCalled();
  });

  it('should log error when map fetch fails', async () => {
    const currentTime = new Date('2025-01-31T10:00:00Z');
    const nextRunTime = new Date('2025-02-28T10:00:00Z');
    const mockReport = {
      map_id: 'map-1',
      id: 'report-1',
      frecuency: 'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY',
      next_run: nextRunTime,
    } as any;

    const mapError = new Error('Map not found');
    vi.mocked(getMapByIdService).mockRejectedValue(mapError);
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await processReportInstanceGeneration(
      mockReport,
      mockLogger,
      currentTime,
      nextRunTime
    );

    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.stringContaining('Failed to fetch map')
    );
    expect(Report.update).toHaveBeenCalled();
  });

  it('should handle null map data gracefully', async () => {
    const currentTime = new Date('2025-01-31T10:00:00Z');
    const nextRunTime = new Date('2025-02-28T10:00:00Z');
    const mockReport = {
      map_id: 'map-1',
      id: 'report-1',
      frecuency: 'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY',
      next_run: nextRunTime,
    } as any;

    vi.mocked(getMapByIdService).mockResolvedValue(null);
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await processReportInstanceGeneration(
      mockReport,
      mockLogger,
      currentTime,
      nextRunTime
    );

    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.stringContaining('Map not found')
    );
    expect(Report.update).toHaveBeenCalled();
  });

  it('should handle PDF generation errors', async () => {
    const currentTime = new Date('2025-01-31T10:00:00Z');
    const nextRunTime = new Date('2025-02-28T10:00:00Z');
    const mockReport = {
      map_id: 'map-1',
      id: 'report-1',
      frecuency: 'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY',
      next_run: nextRunTime,
    } as any;

    const mockMapData = { id: 'map-1' };
    const pdfError = new Error('PDF generation failed');

    vi.mocked(getMapByIdService).mockResolvedValue(mockMapData as any);
    vi.mocked(generateReportFileService).mockRejectedValue(pdfError);
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await processReportInstanceGeneration(
      mockReport,
      mockLogger,
      currentTime,
      nextRunTime
    );

    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.stringContaining('Failed to generate PDF')
    );
    expect(Report.update).toHaveBeenCalled();
  });

  it('should handle instance creation failure', async () => {
    const currentTime = new Date('2025-01-31T10:00:00Z');
    const nextRunTime = new Date('2025-02-28T10:00:00Z');
    const mockReport = {
      map_id: 'map-1',
      id: 'report-1',
      frecuency: 'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY',
      next_run: nextRunTime,
    } as any;

    const mockMapData = { id: 'map-1' };
    const mockPdfBuffer = Buffer.from('pdf-content');
    const instanceError = new Error('Instance creation failed');

    vi.mocked(sequelize.transaction).mockResolvedValue(mockTransaction as any);
    vi.mocked(getMapByIdService).mockResolvedValue(mockMapData as any);
    vi.mocked(generateReportFileService).mockResolvedValue(mockPdfBuffer);
    vi.mocked(createInstanceService).mockRejectedValue(instanceError);
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await processReportInstanceGeneration(
      mockReport,
      mockLogger,
      currentTime,
      nextRunTime
    );

    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.stringContaining('Failed to process report')
    );
    expect(mockTransaction.rollback).toHaveBeenCalled();
    expect(Report.update).toHaveBeenCalled();
  });
});

describe('processScheduledReports', () => {
  const mockLogger: ILogger = {
    info: vi.fn(),
    error: vi.fn(),
  };

  it('should process all reports and return count', async () => {
    const mockReports = [
      {
        id: 'report-1',
        map_id: 'map-1',
        frecuency: 'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY',
      },
      {
        id: 'report-2',
        map_id: 'map-2',
        frecuency: 'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY',
      },
    ] as any;

    vi.mocked(Report.findAll).mockResolvedValue(mockReports);
    vi.mocked(getMapByIdService).mockResolvedValue(null);
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    const currentTime = new Date('2025-01-01T10:00:00Z');

    const result = await processScheduledReports(mockLogger, currentTime);

    expect(Report.findAll).toHaveBeenCalled();
    expect(result.found).toBe(2);
  });

  it('should handle database errors gracefully', async () => {
    const error = new Error('Database error');
    vi.mocked(Report.findAll).mockRejectedValue(error);

    const currentTime = new Date('2025-01-01T10:00:00Z');

    const result = await processScheduledReports(mockLogger, currentTime);

    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.stringContaining('Failed to find reports due for execution')
    );
    expect(result.found).toBe(0);
  });

  it('should return correct count of reports', async () => {
    const mockReports = Array.from({ length: 5 }, (_, i) => ({
      id: `report-${i}`,
    }));

    vi.mocked(Report.findAll).mockResolvedValue(mockReports as any);
    vi.mocked(getMapByIdService).mockResolvedValue(null);
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    const result = await processScheduledReports(
      mockLogger,
      new Date('2025-01-01T10:00:00Z')
    );

    expect(result.found).toBe(5);
  });

  it('should increment processedCount when reports are successfully processed', async () => {
    const mockReports = [
      {
        id: 'report-1',
        map_id: 'map-1',
        frecuency: 'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY',
        next_run: new Date('2025-02-28T10:00:00Z'),
      },
      {
        id: 'report-2',
        map_id: 'map-2',
        frecuency: 'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY',
        next_run: new Date('2025-02-28T10:00:00Z'),
      },
    ] as any;

    const mockMapData = { id: 'map-1' };
    const mockPdfBuffer = Buffer.from('pdf-content');
    const mockInstance = { id: 'instance-1' };
    const mockTransaction = {
      commit: vi.fn(),
      rollback: vi.fn(),
    };

    vi.mocked(Report.findAll).mockResolvedValue(mockReports);
    vi.mocked(sequelize.transaction).mockResolvedValue(mockTransaction as any);
    vi.mocked(getMapByIdService).mockResolvedValue(mockMapData as any);
    vi.mocked(generateReportFileService).mockResolvedValue(mockPdfBuffer);
    vi.mocked(createInstanceService).mockResolvedValue(mockInstance as any);
    vi.mocked(createDocumentService).mockResolvedValue({} as any);
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    const currentTime = new Date('2025-01-01T10:00:00Z');

    const result = await processScheduledReports(mockLogger, currentTime);

    expect(result.found).toBe(2);
    expect(result.processed).toBe(2);
  });
});

describe('getNextScheduledRun', () => {
  it('should return earliest next_run date', async () => {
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

  it('should query with correct order and limit', async () => {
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

describe('executeScheduledInstanceGeneration', () => {
  const mockLogger: ILogger = {
    info: vi.fn(),
    error: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should return max interval when no reports due', async () => {
    vi.mocked(Report.findAll).mockResolvedValue([]);
    vi.mocked(Report.findOne).mockResolvedValue(null);

    const result = await executeScheduledInstanceGeneration(mockLogger);

    expect(result.nextIntervalSeconds).toBe(MAX_TASK_INTERVAL_SECONDS);
    expect(result.error).toBeNull();
  });

  it('should process reports and calculate next run', async () => {
    const mockReports = [
      {
        id: 'report-1',
        map_id: 'map-1',
        frecuency: 'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY',
        next_run: new Date(),
      },
    ] as any;

    vi.mocked(Report.findAll).mockResolvedValue(mockReports);
    vi.mocked(Report.findOne).mockResolvedValue(null);
    vi.mocked(getMapByIdService).mockResolvedValue(null);
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await executeScheduledInstanceGeneration(mockLogger);

    expect(Report.findAll).toHaveBeenCalled();
  });

  it('should return error when next run query fails', async () => {
    const error = new Error('Database connection failed');
    const mockReports = [
      {
        id: 'report-1',
        map_id: 'map-1',
        frecuency: 'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY',
        next_run: new Date(),
      },
    ] as any;

    vi.mocked(Report.findAll).mockResolvedValue(mockReports);
    vi.mocked(Report.findOne).mockRejectedValue(error);
    vi.mocked(getMapByIdService).mockResolvedValue(null);
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    const result = await executeScheduledInstanceGeneration(mockLogger);

    expect(result.error).toBe(`Error: Database connection failed`);
    expect(result.nextIntervalSeconds).toBe(MAX_TASK_INTERVAL_SECONDS);
    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.stringContaining('Error in scheduled instance generation')
    );
  });

  it('should log info after processing reports', async () => {
    const mockReports = [
      {
        id: 'report-1',
        map_id: 'map-1',
        frecuency: 'DTSTART:20250131T100000Z\nRRULE:FREQ=MONTHLY',
        next_run: new Date(),
      },
    ] as any;

    vi.mocked(Report.findAll).mockResolvedValue(mockReports);
    vi.mocked(Report.findOne).mockResolvedValue(null);
    vi.mocked(getMapByIdService).mockResolvedValue(null);
    vi.mocked(Report.update).mockResolvedValue([1] as any);

    await executeScheduledInstanceGeneration(mockLogger);

    expect(mockLogger.info).toHaveBeenCalled();
  });

  it('should return positive interval and null error', async () => {
    vi.mocked(Report.findAll).mockResolvedValue([]);
    vi.mocked(Report.findOne).mockResolvedValue(null);

    const result = await executeScheduledInstanceGeneration(mockLogger);

    expect(result.nextIntervalSeconds).toBeGreaterThan(0);
    expect(result.error).toBeNull();
  });
});
