// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import React from 'react';
import { DataSourceModel } from '../../models/datasources.model';
import { DataSourceFormAdapter, DataSourceFormData as DSFormData } from './DataSourceForm';
import Mutations from '../../components/Forms/Mutations';

interface DataSourceMutationsProps {
  readonly recordToManage?: DataSourceModel;
  readonly onFormSubmit: (formData: DSFormData) => Promise<void> | void;
  readonly onClosePanel: () => void;
  readonly isParentLoading?: boolean;
  readonly onFormChange?: (formData: DSFormData) => void;
  readonly isFormOpen: boolean;
  readonly formTitle: string;
}

function DataSourceMutations({
  recordToManage,
  onFormSubmit,
  onClosePanel,
  isParentLoading,
  onFormChange,
  isFormOpen,
  formTitle,
}: DataSourceMutationsProps): React.ReactElement {
  const handleSubmission = (formData: DSFormData): Promise<void> | void => onFormSubmit(formData);

  const isOpen = isFormOpen;

  return (
    <Mutations<DSFormData, DataSourceModel>
      FormComponent={DataSourceFormAdapter}
      initialData={recordToManage}
      onSubmit={handleSubmission}
      isLoading={isParentLoading ?? false}
      isOpen={isOpen}
      onRequestClose={onClosePanel}
      onChange={onFormChange ?? DataSourceMutations.defaultProps.onFormChange}
      formTitle={formTitle}
    />
  );
}

DataSourceMutations.defaultProps = {
  recordToManage: undefined,
  isParentLoading: false,
  onFormChange: () => {},
};

export default DataSourceMutations;
