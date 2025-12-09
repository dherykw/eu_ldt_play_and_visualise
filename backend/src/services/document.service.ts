// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { Transaction } from 'sequelize';
import { Document } from '../models/document.model.js';

export async function createDocumentService(
  content: Buffer,
  instance_id: string,
  transaction: Transaction
): Promise<Document> {
  if (!content || content.length === 0) {
    throw new Error('Document content cannot be empty');
  }

  if (!instance_id) {
    throw new Error('instance_id is required');
  }

  const document = await Document.create(
    {
      content,
      instance_id,
    },
    {
      transaction,
    }
  );

  return document;
}

export async function getDocumentByIdService(
  id: string
): Promise<Document | null> {
  const document = await Document.findByPk(id);

  return document;
}
