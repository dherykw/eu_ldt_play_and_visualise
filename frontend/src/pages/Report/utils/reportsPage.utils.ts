// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import React from 'react';
import { CRUD_STATE as CS } from '../../../crud/crudReducer';
import type { ReportsModel } from '../../../models/reports.model';
import FormViewButtons from '../../../components/Forms/FormViewButtons';

type CrudStateType = import('../../../crud/crudReducer').CrudStateType;

interface PageTitleConfig {
  readonly status: CrudStateType;
  readonly domainKey: string;
  readonly t: (key: string) => string;
  readonly defaultTitle?: string;
  readonly onEdit?: () => void;
  readonly onDelete?: () => void;
  readonly onExport?: (id: string) => Promise<void>;
  readonly currentRecord?: ReportsModel | null;
}

export interface PageTitleResult {
  readonly pageTitle: string;
  readonly pageTitleActions: React.ReactNode;
}

export function getReportsPageTitle(config: PageTitleConfig): PageTitleResult {
  const {
    status,
    domainKey,
    t,
    defaultTitle = '',
    onEdit,
    onDelete,
    onExport,
    currentRecord,
  } = config;

  let pageTitle = defaultTitle;
  let pageTitleActions: React.ReactNode = null;

  if (status === CS.FORM_NEW || status === CS.NEW_ERROR) {
    pageTitle = t(`${domainKey}.create`);
  } else if (status === CS.FORM_EDIT || status === CS.EDIT_ERROR) {
    pageTitle = t(`${domainKey}.edit`);
  } else if (status === CS.FORM_VIEW) {
    pageTitle = t(`${domainKey}.report_details`);
    if (onEdit && onDelete && onExport && currentRecord) {
      pageTitleActions = React.createElement(FormViewButtons, {
        onEdit,
        onDelete,
        onExport: async () => {
          await onExport(currentRecord.id);
        },
      });
    }
  }

  return { pageTitle, pageTitleActions };
}

export function getReportsBreadcrumbLabel(
  status: CrudStateType,
  domainKey: string,
  reportName: string | undefined,
  t: (key: string) => string,
): string {
  if (status === CS.FORM_NEW || status === CS.NEW_ERROR) {
    return t(`${domainKey}.create`);
  }
  if (status === CS.FORM_EDIT || status === CS.EDIT_ERROR) {
    return t(`${domainKey}.edit`);
  }
  if (status === CS.FORM_VIEW) {
    return reportName ?? t('common.details');
  }
  return '';
}
