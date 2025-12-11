// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import React from 'react';
import { ReportsFormAdapter } from './ReportsForm/ReportsForm';
import { ReportsModel, ReportsFormData as DSFormData } from '../../models/reports.model';
import ReportsFormManager from './ReportsForm/ReportsFormManager';

interface ReportsMutationsProps {
  readonly recordToManage?: ReportsModel;
  readonly onFormSubmit: (formData: DSFormData) => Promise<void> | void;
  readonly onClosePanel: () => void;
  readonly isParentLoading?: boolean;
  readonly onFormChange?: (formData: DSFormData) => void;
  readonly isFormOpen: boolean;
  readonly formMode?: 'edit' | 'view';
  readonly onSwitchToEdit?: () => void;
  readonly onRemove?: (record: ReportsModel) => void;
}

function ReportsMutations({
  recordToManage,
  onFormSubmit,
  onClosePanel,
  isParentLoading,
  onFormChange,
  isFormOpen,
  formMode,
  onSwitchToEdit,
  onRemove,
}: ReportsMutationsProps): React.ReactElement {
  const handleSubmission = (formData: DSFormData): Promise<void> | void => onFormSubmit(formData);

  const isOpen = isFormOpen;

  return (
    <ReportsFormManager<DSFormData, ReportsModel>
      FormComponent={ReportsFormAdapter}
      initialData={recordToManage}
      onSubmit={handleSubmission}
      isLoading={isParentLoading ?? false}
      isOpen={isOpen}
      onRequestClose={onClosePanel}
      onChange={onFormChange ?? ReportsMutations.defaultProps.onFormChange}
      formMode={formMode}
      onSwitchToEdit={onSwitchToEdit}
      onRemove={onRemove}
    />
  );
}

ReportsMutations.defaultProps = {
  recordToManage: undefined,
  isParentLoading: false,
  onFormChange: () => {},
  formMode: 'edit',
  onSwitchToEdit: undefined,
  onRemove: undefined,
};

export default ReportsMutations;
