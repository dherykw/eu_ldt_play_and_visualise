// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 *   Fernando Navarro Páez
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
  readonly formTitle: string;
}

function ReportsMutations({
  recordToManage,
  onFormSubmit,
  onClosePanel,
  isParentLoading,
  onFormChange,
  isFormOpen,
  formTitle,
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
      formTitle={formTitle}
    />
  );
}

ReportsMutations.defaultProps = {
  recordToManage: undefined,
  isParentLoading: false,
  onFormChange: () => {},
};

export default ReportsMutations;
