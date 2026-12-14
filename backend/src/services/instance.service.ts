// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { withMunicipalScope } from '../tenancy/predicates.js';
import { sequelize } from '@config/db.js';
import { Order, Transaction } from 'sequelize';
import { Instance } from '../models/instance.model.js';
import { Report } from '../models/report.model.js';
import { FilterParams } from '../types/filter.type.js';
import {
  InstanceCreationData,
  ReportInstance,
} from '../types/instance.types.js';
import { buildQuery, buildScopedFilters } from '../utils/buildQueryFilter.js';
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

  return toReportInstance(instance);
}

export async function listInstancesService(
  filters: FilterParams[],
  userId: string,
  roles: string[],
  permissions: string[],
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
  const instanceFilter = buildQuery(filters || [], Instance);
  const scopedInstances = withMunicipalScope('instance', instanceFilter);
  const reportScopeFilter = buildScopedFilters(
    Report,
    [],
    userId,
    roles,
    permissions,
    'scope'
  );

  const queryConfig = {
    where: Reflect.ownKeys(scopedInstances).length > 0 ? scopedInstances : undefined,
    include: [
      {
        association: 'report',
        required: true,
        where: reportScopeFilter,
        attributes: ['id', 'name', 'owner_id', 'scope', 'map_id', 'restricted_read', 'restricted_write'],
        include: [
          {
            association: 'map',
            attributes: ['name'],
          },
        ],
      },
    ],
    order: [['created_at', 'DESC']] as Order,
  };

  if (page === undefined || pageSize === undefined) {
    const instances = await Instance.findAll(queryConfig);

    return instances.map((i) => toReportInstance(i));
  }

  const offset = (page - 1) * pageSize;

  const { rows, count } = await Instance.findAndCountAll({
    ...queryConfig,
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
