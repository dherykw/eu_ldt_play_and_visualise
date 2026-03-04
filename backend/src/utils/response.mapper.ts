// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import type { SelectResponse } from '../types/filter.type.js';

interface SequelizeEntity {
  dataValues: {
    id: string;
    name?: string;
  };
}

export function toSelectResponse(entity: SequelizeEntity): SelectResponse {
  return {
    id: entity.dataValues.id,
    name: entity.dataValues.name?.trim() ? entity.dataValues.name : '-',
  };
}
