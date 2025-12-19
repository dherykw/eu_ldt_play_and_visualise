// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { CRUD_STATE as CS } from '../../../crud/crudReducer';

type CrudStateType = import('../../../crud/crudReducer').CrudStateType;

interface PageTitleConfig {
  readonly status: CrudStateType;
  readonly domainKey: string;
  readonly t: (key: string) => string;
  readonly defaultTitle?: string;
}

export function getReportsPageTitle(config: PageTitleConfig): string {
  const { status, domainKey, t, defaultTitle = '' } = config;

  if (status === CS.FORM_NEW || status === CS.NEW_ERROR || status === CS.SAVING_NEW) {
    return t(`${domainKey}.create`);
  }
  if (status === CS.FORM_EDIT || status === CS.EDIT_ERROR || status === CS.SAVING_EDIT) {
    return t(`${domainKey}.edit`);
  }
  if (status === CS.FORM_VIEW) {
    return t(`${domainKey}.report_details`);
  }

  return defaultTitle;
}

export function getReportsBreadcrumbLabel(
  status: CrudStateType,
  domainKey: string,
  reportName: string | undefined,
  t: (key: string) => string,
): string {
  if (status === CS.FORM_NEW || status === CS.NEW_ERROR || status === CS.SAVING_NEW) {
    return t(`${domainKey}.create`);
  }
  if (status === CS.FORM_EDIT || status === CS.EDIT_ERROR || status === CS.SAVING_EDIT) {
    return t(`${domainKey}.edit`);
  }
  if (status === CS.FORM_VIEW) {
    return reportName ?? t('common.details');
  }
  return '';
}
