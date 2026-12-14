// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { literal } from 'sequelize';
import { validate } from 'uuid';
import { municipalityMembershipEnabled } from '../services/municipality-membership.service.js';
import { Op, Transaction } from 'sequelize';
import { sequelize } from '@config/db.js';
import { Report } from '../models/report.model.js';
import { Instance } from '../models/instance.model.js';
import { ILogger } from './tasks-manager/createLogger.js';
import { getMapByIdService } from '../services/map.service.js';
import { createInstanceService } from '../services/instance.service.js';
import { createDocumentService } from '../services/document.service.js';
import { generateReportFileService } from '../services/report.service.js';
import { calculateNextRun } from './calculateNextRun.js';
import { MapResponse } from './maps.mapper.js';

export const MAX_TASK_INTERVAL_SECONDS = 30;

export async function findReportsDueForExecution(
  currentTime: Date,
  municipalities?: string[],
): Promise<Report[]> {
  const allowed = municipalities?.filter(validate).map((id) => `'${id}'::uuid`).join(', ');
  const query = {
    where: {
      ...(municipalityMembershipEnabled() && {
        id: { [Op.in]: literal(`(SELECT r.id FROM report r WHERE
          ${municipalities ? `NOT EXISTS (SELECT 1 FROM municipality_map mm WHERE mm.map_id = r.map_id
            AND mm.municipality_id NOT IN (${allowed || 'NULL::uuid'}))
            AND EXISTS (SELECT 1 FROM municipality_map mm WHERE mm.map_id = r.map_id AND mm.municipality_id IN (${allowed || 'NULL::uuid'})) AND` : ''}
          EXISTS (SELECT 1 FROM municipality_map mm WHERE mm.map_id = r.map_id)
          AND NOT EXISTS (SELECT 1 FROM municipality_map mm WHERE mm.map_id = r.map_id
            AND NOT EXISTS (SELECT 1 FROM user_municipality um
              WHERE um.user_id = r.owner_id AND um.municipality_id = mm.municipality_id)))`) },
      }),
      next_run: {
        [Op.lte]: currentTime,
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
  const lastInstance = await Instance.findOne({
    where: { report_id: reportId },
    order: [['created_at', 'DESC']],
    attributes: ['created_at'],
    limit: 1,
    transaction,
  });

  const lastRunDateUtc = lastInstance?.created_at ?? null;

  const nextRun = calculateNextRun(
    frequency,
    currentDateUtc,
    nextRunDateUtc,
    lastRunDateUtc
  );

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
      mapData = await getMapByIdService(report.map_id);
    } catch (error) {
      logger.error(
        `Failed to fetch map for report ${report.id}: ${String(error)}`
      );
      await updateReportNextRun(
        report.id,
        report.frecuency,
        currentDateUtc,
        nextRunDateUtc
      );
      return false;
    }

    if (!mapData) {
      logger.error(`Map not found for report ${report.id}`);
      await updateReportNextRun(
        report.id,
        report.frecuency,
        report.next_run ?? currentDateUtc,
        nextRunDateUtc
      );
      return false;
    }

    let pdfBuffer: Buffer;
    try {
      pdfBuffer = await generateReportFileService(
        mapData,
        report.id,
        currentDateUtc
      );
    } catch (error) {
      logger.error(
        `Failed to generate PDF for report ${report.id}: ${String(error)}`
      );
      await updateReportNextRun(
        report.id,
        report.frecuency,
        currentDateUtc,
        nextRunDateUtc
      );
      return false;
    }

    const transaction = await sequelize.transaction();

    try {
      const instance = await createInstanceService(
        { report_id: report.id },
        transaction
      );

      await createDocumentService(pdfBuffer, instance.id, transaction);

      await updateReportNextRun(
        report.id,
        report.frecuency,
        currentDateUtc,
        nextRunDateUtc,
        transaction
      );

      await transaction.commit();

      return true;
    } catch (error) {
      await transaction.rollback();

      logger.error(`Failed to process report ${report.id}: ${String(error)}`);

      await updateReportNextRun(
        report.id,
        report.frecuency,
        currentDateUtc,
        report.next_run ?? currentDateUtc
      );
      return false;
    }
  } catch (error) {
    logger.error(
      `Unexpected error processing report ${report.id}: ${String(error)}`
    );
    return false;
  }
}

export async function processScheduledReports(
  logger: ILogger,
  currentTime: Date,
  municipalities?: string[],
): Promise<{ found: number; processed: number }> {
  let reports: Report[] = [];
  let processedCount = 0;

  try {
    reports = await findReportsDueForExecution(currentTime, municipalities);
  } catch (error) {
    logger.error(`Failed to find reports due for execution: ${String(error)}`);
    return {
      found: 0,
      processed: 0,
    };
  }

  for (const report of reports) {
    const success = await processReportInstanceGeneration(
      report,
      logger,
      currentTime,
      report.next_run ?? currentTime
    );
    if (success) {
      processedCount++;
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

  return report?.next_run ?? null;
}

export async function executeScheduledInstanceGeneration(
  logger: ILogger,
  municipalities?: string[],
): Promise<{ nextIntervalSeconds: number; error: string | null }> {
  try {
    const processingTime = new Date();

    const { found, processed } = await processScheduledReports(
      logger,
      processingTime,
      municipalities,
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
    logger.error(`Error in scheduled instance generation: ${String(error)}`);

    return {
      nextIntervalSeconds: MAX_TASK_INTERVAL_SECONDS,
      error: String(error),
    };
  }
}
