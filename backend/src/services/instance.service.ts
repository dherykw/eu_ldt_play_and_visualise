// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Op, Transaction } from 'sequelize';
import { Instance } from '../models/instance.model.js';
import {
  InstanceCreationData,
  ReportInstance,
} from '../types/instance.types.js';
import { FilterParams } from '../types/filter.type.js';
import { MapScope } from '../types/map.types.js';
import { createDocumentService } from './document.service.js';
import { sequelize } from '@config/db.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import { toReportInstance } from '../utils/instance.mapper.js';

export async function createInstanceService(
  data: InstanceCreationData,
  transaction: Transaction
): Promise<ReportInstance> {
  if (!data.report_id) {
    throw new Error('report_id is required');
  }

  const instance = await Instance.create(
    {
      report_id: data.report_id,
    },
    {
      transaction,
    }
  );

  return toReportInstance(instance);
}

export async function createInstanceWithDocumentService(
  data: InstanceCreationData,
  content: Buffer
): Promise<ReportInstance> {
  const transaction = await sequelize.transaction();

  try {
    const instance = await createInstanceService(data, transaction);
    await createDocumentService(content, instance.id, transaction);
    await transaction.commit();

    const fullInstance = await Instance.findByPk(instance.id, {
      include: [
        {
          association: 'report',
          attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
        },
        {
          association: 'document',
          attributes: ['id', 'content', 'created_at'],
        },
      ],
    });

    return toReportInstance(fullInstance!);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function getInstanceByIdService(
  id: string,
  userId: string
): Promise<ReportInstance | null> {
  const instance = await Instance.findByPk(id, {
    include: [
      {
        association: 'report',
        attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
      },
      {
        association: 'document',
        attributes: ['id', 'content', 'created_at'],
      },
    ],
  });

  if (!instance) {
    return null;
  }

  const reportInstance = toReportInstance(instance);

  if (reportInstance.report?.scope === MapScope.PRIVATE) {
    if (reportInstance.report.owner_id !== userId) {
      const error = new Error('Access denied to this instance');
      (error as any).statusCode = 403;
      throw error;
    }
  }

  return reportInstance;
}

export async function listInstancesService(
  filters: FilterParams[],
  userId: string
): Promise<ReportInstance[]> {
  const filter = buildQuery(filters || [], Instance);

  const permissionFilter = {
    [Op.or]: [
      {
        '$report.scope$': MapScope.PUBLIC,
      },
      {
        '$report.scope$': MapScope.RESTRICTED,
      },
      {
        [Op.and]: [
          { '$report.scope$': MapScope.PRIVATE },
          { '$report.owner_id$': userId },
        ],
      },
    ],
  };

  const combinedFilter =
    filters && filters.length > 0
      ? { [Op.and]: [filter, permissionFilter] }
      : permissionFilter;

  const instances = await Instance.findAll({
    where: combinedFilter,
    include: [
      {
        association: 'report',
        required: true,
        attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
        include: [
          {
            association: 'map',
            attributes: ['name'],
          },
        ],
      },
    ],
    order: [['created_at', 'DESC']],
  });

  return instances.map((i) => toReportInstance(i));
}
