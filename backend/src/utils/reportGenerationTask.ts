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
  currentDateUtc: Date,
  nextRunDateUtc: Date,
  transaction?: Transaction
): Promise<void> {
  const nextRun = calculateNextRun(frequency, currentDateUtc, nextRunDateUtc);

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
  currentDateUtc: Date,
  nextRunDateUtc: Date
): Promise<boolean> {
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
        currentDateUtc,
        nextRunDateUtc
      );
      return false;
    }

    if (!mapData) {
      logger.error(`Map not found for report ${(report as any).id}`);
      await updateReportNextRun(
        (report as any).id,
        (report as any).frecuency,
        (report as any).next_run ?? currentDateUtc,
        nextRunDateUtc
      );
      return false;
    }

    let pdfBuffer: Buffer;
    try {
      pdfBuffer = await generateReportFileService(
        mapData,
        (report as any).id,
        currentDateUtc
      );
    } catch (error) {
      logger.error(
        `Failed to generate PDF for report ${(report as any).id}: ${error instanceof Error ? error.message : String(error)}`
      );
      await updateReportNextRun(
        (report as any).id,
        (report as any).frecuency,
        currentDateUtc,
        nextRunDateUtc
      );
      return false;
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
        currentDateUtc,
        nextRunDateUtc,
        transaction
      );

      await transaction.commit();

      return true;
    } catch (error) {
      await transaction.rollback();

      logger.error(
        `Failed to process report ${(report as any).id}: ${error instanceof Error ? error.message : String(error)}`
      );

      await updateReportNextRun(
        (report as any).id,
        (report as any).frecuency,
        currentDateUtc,
        (report as any).next_run
      );
      return false;
    }
  } catch (error) {
    logger.error(
      `Unexpected error processing report ${(report as any).id}: ${error instanceof Error ? error.message : String(error)}`
    );
    return false;
  }
}

export async function processScheduledReports(
  logger: ILogger,
  currentTime: Date
): Promise<{ found: number; processed: number }> {
  let reports: Report[] = [];
  let processedCount = 0;

  try {
    reports = await findReportsDueForExecution(
      currentTime,
      QUERY_LOOKAHEAD_SECONDS
    );
  } catch (error) {
    logger.error(
      `Failed to find reports due for execution: ${error instanceof Error ? error.message : String(error)}`
    );
    return {
      found: 0,
      processed: 0,
    };
  }

  for (const report of reports) {
    try {
      const success = await processReportInstanceGeneration(
        report,
        logger,
        currentTime,
        (report as any).next_run
      );
      if (success) {
        processedCount++;
      }
    } catch (error) {
      logger.error(
        `Error processing individual report: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  return {
    found: reports.length,
    processed: processedCount,
  };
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

export async function executeScheduledInstanceGeneration(
  logger: ILogger
): Promise<{ nextIntervalSeconds: number; error: string | null }> {
  try {
    const processingTime = new Date();

    const { found, processed } = await processScheduledReports(
      logger,
      processingTime
    );

    if (found > 0) {
      const nextRun = await getNextScheduledRun();
      const nextRunInfo = nextRun ? ` - Next: ${nextRun.toISOString()}` : '';
      const message = `${processed}/${found} reports processed${nextRunInfo}`;
      logger.info(message);
    }

    return {
      nextIntervalSeconds: MAX_TASK_INTERVAL_SECONDS,
      error: null,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    logger.error(`Error in scheduled instance generation: ${errorMessage}`);

    return {
      nextIntervalSeconds: MAX_TASK_INTERVAL_SECONDS,
      error: errorMessage,
    };
  }
}
