// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Transaction } from 'sequelize';
import { Instance } from '../models/instance.model.js';
import { InstanceCreationData } from '../types/instance.types.js';
import { createDocumentService } from './document.service.js';
import { sequelize } from '@config/db.js';

export async function createInstanceService(
  data: InstanceCreationData,
  transaction: Transaction
): Promise<Instance> {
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

  return instance;
}

export async function createInstanceWithDocumentService(
  data: InstanceCreationData,
  content: Buffer
): Promise<Instance> {
  const transaction = await sequelize.transaction();

  try {
    const instance = await createInstanceService(data, transaction);
    await createDocumentService(content, instance.id, transaction);
    await transaction.commit();

    return instance;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

export async function getInstanceByIdService(
  id: string
): Promise<Instance | null> {
  const instance = await Instance.findByPk(id, {
    include: [
      { association: 'report', attributes: ['name'] },
      { association: 'document', attributes: ['content'] },
    ],
  });

  return instance;
}

export async function getInstancesByReportIdService(
  reportId: string,
  includeDocument: boolean
): Promise<Instance[]> {
  const includeOptions = includeDocument
    ? [{ association: 'document', attributes: ['content'] }]
    : [];

  const instances = await Instance.findAll({
    where: { report_id: reportId },
    include: includeOptions,
    order: [['created_at', 'DESC']],
  });

  return instances;
}
