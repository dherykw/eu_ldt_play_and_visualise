// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import type { CrudPageConfig } from './types';

export function createCrudPageConfig<TModel extends { id: string }, TFormData>(
  config: CrudPageConfig<TModel, TFormData>,
): CrudPageConfig<TModel, TFormData> {
  return {
    viewMode: 'list',
    hasKanbanView: false,
    pagination: {
      enableServerPagination: true,
      initialPage: 1,
      initialPageSize: 10,
    },
    ...config,
  };
}
