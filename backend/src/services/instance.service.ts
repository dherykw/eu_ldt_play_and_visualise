// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { sequelize } from '@config/db.js';
import { Op, Transaction } from 'sequelize';
import { Instance } from '../models/instance.model.js';
import { FilterParams } from '../types/filter.type.js';
import {
  InstanceCreationData,
  ReportInstance,
} from '../types/instance.types.js';
import { MapScope } from '../types/map.types.js';
import { buildQuery } from '../utils/buildQueryFilter.js';
import { toReportInstance } from '../utils/instance.mapper.js';
import { createDocumentService } from './document.service.js';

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
  userId: string,
  page?: number,
  pageSize?: number
): Promise<
  | ReportInstance[]
  | {
      instances: ReportInstance[];
      total: number;
      page: number;
      pageSize: number;
    }
> {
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

  if (page === undefined || pageSize === undefined) {
    const instances = await Instance.findAll({
      where: combinedFilter,
      include: [
        {
          association: 'report',
          required: true,
          attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
        },
      ],
      order: [['created_at', 'DESC']],
    });

    return instances.map((i) => toReportInstance(i));
  }

  const offset = (page - 1) * pageSize;

  const { rows, count } = await Instance.findAndCountAll({
    where: combinedFilter,
    include: [
      {
        association: 'report',
        required: true,
        attributes: ['id', 'name', 'owner_id', 'scope', 'map_id'],
      },
    ],
    order: [['created_at', 'DESC']],
    limit: pageSize,
    offset: offset,
  });

  return {
    instances: rows.map((i) => toReportInstance(i)),
    total: count,
    page,
    pageSize,
  };
}
