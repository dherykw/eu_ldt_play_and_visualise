// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { TFunction } from 'i18next';
import { CrudViewProps } from '../../../crud/CrudView';
import { ReportsModel, ReportsFormData } from '../../../models/reports.model';
import { IFilter } from '../../../config/interfaces';

type ReportsCrudHandlers = {
  onToggleFilters: () => void;
  onFiltersChange: (filters: IFilter[]) => void;
  onNew: () => void;
  onSave: (data: ReportsFormData) => void;
  onFormChange: (data: ReportsFormData) => void;
  onClosePanel: () => void;
  onConfirmRemove: () => void;
  onCancelRemove: () => void;
  onEdit: (record: ReportsModel) => void;
  onRemove: (record: ReportsModel) => void;
  onDetails: (record: ReportsModel) => void;
  onInstanceHistory: (record: ReportsModel) => void;
};

export const getReportsCrudViewHandlers = (
  handlers: ReportsCrudHandlers,
): CrudViewProps<ReportsModel, ReportsFormData>['handlers'] => ({
  onToggleFilters: handlers.onToggleFilters,
  onFiltersChange: handlers.onFiltersChange,
  onNew: handlers.onNew,
  onSave: handlers.onSave,
  onFormChange: handlers.onFormChange,
  onClosePanel: handlers.onClosePanel,
  onConfirmRemove: handlers.onConfirmRemove,
  onCancelRemove: handlers.onCancelRemove,
  listActions: {
    onEdit: handlers.onEdit,
    onRemove: handlers.onRemove,
    onDetails: handlers.onDetails,
    onInstanceHistory: handlers.onInstanceHistory,
  },
});

export const getReportsCrudViewText = (
  domainKey: string,
  t: TFunction,
  includeInstancesWarning = false,
): CrudViewProps<ReportsModel, ReportsFormData>['text'] => ({
  domain: domainKey.split('.')[1],
  deleteTitle: t(`${domainKey}.delete_title`),
  deleteBody: (
    <>
      <div>{t(`${domainKey}.delete_body`)}</div>
      <div>
        {includeInstancesWarning
          ? t(`${domainKey}.delete_body_warning_instances`)
          : t(`${domainKey}.delete_body_warning`)}
      </div>
    </>
  ),
});

export const shouldHidePageTitle = (status: string): boolean => status === 'FORM_VIEW';
