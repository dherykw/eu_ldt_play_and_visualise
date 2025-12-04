// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Op, Transaction } from 'sequelize';
import { Report } from '../models/report.model.js';
import { ILogger } from './tasks-manager/createLogger.js';
import { getMapByIdService } from '../services/map.service.js';
import { generateReportFileService } from '../services/report-file.service.js';
import { createInstanceService } from '../services/instance.service.js';
import { createDocumentService } from '../services/document.service.js';
import { sequelize } from '@config/db.js';
import { calculateNextRun } from './report.utils.js';
import { MapResponse } from './maps.mapper.js';

export const MAX_TASK_INTERVAL_SECONDS = 90;
const QUERY_LOOKAHEAD_SECONDS = 10;
const NEXT_CALCULATION_BUFFER_SECONDS = 5;

export async function findReportsDueForExecution(
  currentTime: Date,
  lookaheadSeconds: number
): Promise<Report[]> {
  const targetTime = new Date(currentTime.getTime() + lookaheadSeconds * 1000);
  const query = {
    where: {
      next_run: {
        [Op.lte]: targetTime,
        [Op.ne]: null,
      },
    },
  };

  const reports = await Report.findAll(query);

  return reports;
}

export async function updateReportNextRun(
  reportId: string,
  frequency: string,
  baseTime: Date,
  transaction?: Transaction
): Promise<void> {
  const nextRun = calculateNextRun(frequency, baseTime);

  await Report.update(
    { next_run: nextRun },
    {
      where: { id: reportId },
      transaction,
    }
  );
}

export async function processReportInstanceGeneration(
  report: Report,
  logger: ILogger,
  currentTime: Date
): Promise<void> {
  try {
    let mapData: MapResponse | null;
    try {
      mapData = await getMapByIdService((report as any).map_id);
    } catch (error) {
      logger.error(
        `Failed to fetch map for report ${(report as any).id}: ${error instanceof Error ? error.message : String(error)}`
      );
      await updateReportNextRun(
        (report as any).id,
        (report as any).frecuency,
        (report as any).next_run ?? currentTime
      );
      return;
    }

    if (!mapData) {
      logger.error(`Map not found for report ${(report as any).id}`);
      await updateReportNextRun(
        (report as any).id,
        (report as any).frecuency,
        (report as any).next_run ?? currentTime
      );
      return;
    }

    let pdfBuffer: Buffer;
    try {
      pdfBuffer = await generateReportFileService(
        mapData,
        (report as any).id,
        currentTime
      );
    } catch (error) {
      logger.error(
        `Failed to generate PDF for report ${(report as any).id}: ${error instanceof Error ? error.message : String(error)}`
      );
      await updateReportNextRun(
        (report as any).id,
        (report as any).frecuency,
        (report as any).next_run ?? currentTime
      );
      return;
    }

    const transaction = await sequelize.transaction();

    try {
      const instance = await createInstanceService(
        { report_id: (report as any).id },
        transaction
      );

      await createDocumentService(pdfBuffer, instance.id, transaction);

      await updateReportNextRun(
        (report as any).id,
        (report as any).frecuency,
        (report as any).next_run ?? currentTime,
        transaction
      );

      await transaction.commit();

      logger.info(
        `Successfully generated instance for report ${(report as any).id}`
      );
    } catch (error) {
      await transaction.rollback();

      logger.error(
        `Failed to process report ${(report as any).id}: ${error instanceof Error ? error.message : String(error)}`
      );

      await updateReportNextRun(
        (report as any).id,
        (report as any).frecuency,
        (report as any).next_run ?? currentTime
      );
    }
  } catch (error) {
    logger.error(
      `Unexpected error processing report ${(report as any).id}: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

export async function processScheduledReports(
  logger: ILogger,
  currentTime: Date
): Promise<void> {
  try {
    const reports = await findReportsDueForExecution(
      currentTime,
      QUERY_LOOKAHEAD_SECONDS
    );

    logger.info(`Found ${reports.length} reports due for execution`);

    for (const report of reports) {
      await processReportInstanceGeneration(report, logger, currentTime);
    }
  } catch (error) {
    logger.error(
      `Failed to process scheduled reports: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

export async function getNextScheduledRun(): Promise<Date | null> {
  const report = await Report.findOne({
    where: {
      next_run: {
        [Op.ne]: null,
      },
    },
    order: [['next_run', 'ASC']],
    attributes: ['next_run'],
    limit: 1,
  });

  return (report as any)?.next_run ?? null;
}

export function calculateNextExecutionInterval(
  nextRun: Date | null,
  currentTime: Date,
  bufferSeconds: number,
  maxIntervalSeconds: number
): number {
  if (nextRun === null) {
    return maxIntervalSeconds;
  }

  const interval =
    (nextRun.getTime() - currentTime.getTime()) / 1000 - bufferSeconds;

  if (interval > maxIntervalSeconds) {
    return maxIntervalSeconds;
  }

  if (interval <= 0) {
    return 1;
  }

  return interval;
}

export async function executeScheduledInstanceGeneration(
  logger: ILogger
): Promise<{ nextIntervalSeconds: number; error: string | null }> {
  try {
    const processingTime = new Date();

    await processScheduledReports(logger, processingTime);

    const nextRun = await getNextScheduledRun();

    const calculationTime = new Date();

    const nextIntervalSeconds = calculateNextExecutionInterval(
      nextRun,
      calculationTime,
      NEXT_CALCULATION_BUFFER_SECONDS,
      MAX_TASK_INTERVAL_SECONDS
    );

    logger.info(
      `Next scheduled instance generation in ${nextIntervalSeconds} seconds`
    );

    return {
      nextIntervalSeconds,
      error: null,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    logger.error(
      `Critical error in scheduled instance generation: ${errorMessage}`
    );

    return {
      nextIntervalSeconds: MAX_TASK_INTERVAL_SECONDS,
      error: errorMessage,
    };
  }
}
