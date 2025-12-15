// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 *   Fernando Navarro Páez
 */
import React from 'react';
import Mutations from '../../components/Forms/Mutations';
import { PlotsFormData as DSFormData, PlotsModel } from '../../models/plots.model';
import { PlotsFormAdapter } from './PlotsForm';

interface PlotsMutationsProps {
  readonly recordToManage?: PlotsModel;
  readonly onFormSubmit: (formData: DSFormData) => Promise<void> | void;
  readonly onClosePanel: () => void;
  readonly isParentLoading?: boolean;
  readonly onFormChange?: (formData: DSFormData) => void;
  readonly isFormOpen: boolean;
  readonly formTitle: string;
}

function MunMutations({
  recordToManage,
  onFormSubmit,
  onClosePanel,
  isParentLoading,
  onFormChange,
  isFormOpen,
  formTitle,
}: PlotsMutationsProps): React.ReactElement {
  const handleSubmission = (formData: DSFormData): Promise<void> | void => onFormSubmit(formData);

  const isOpen = isFormOpen;

  return (
    <Mutations<DSFormData, PlotsModel>
      FormComponent={PlotsFormAdapter}
      initialData={recordToManage}
      onSubmit={handleSubmission}
      isLoading={isParentLoading ?? false}
      isOpen={isOpen}
      onRequestClose={onClosePanel}
      onChange={onFormChange ?? MunMutations.defaultProps.onFormChange}
      formTitle={formTitle}
    />
  );
}

MunMutations.defaultProps = {
  recordToManage: undefined,
  isParentLoading: false,
  onFormChange: () => {},
};

export default MunMutations;
