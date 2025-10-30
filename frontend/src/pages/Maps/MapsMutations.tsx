// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 */
import React from 'react';
import { MapsFormAdapter } from './MapsForms/MapsForm';
import { MapsModel, MapsFormData as DSFormData } from '../../models/maps.model';
import MapsFormManager from './MapsForms/MapsFormManager';

interface MapsMutationsProps {
  readonly recordToManage?: MapsModel;
  readonly onFormSubmit: (formData: DSFormData) => Promise<void> | void;
  readonly onClosePanel: () => void;
  readonly isParentLoading?: boolean;
  readonly onFormChange?: (formData: DSFormData) => void;
  readonly isFormOpen: boolean;
}

function MapsMutations({
  recordToManage,
  onFormSubmit,
  onClosePanel,
  isParentLoading,
  onFormChange,
  isFormOpen,
}: MapsMutationsProps): React.ReactElement {
  const handleSubmission = (formData: DSFormData): Promise<void> | void => onFormSubmit(formData);

  const isOpen = isFormOpen;

  return (
    <MapsFormManager<DSFormData, MapsModel>
      FormComponent={MapsFormAdapter}
      initialData={recordToManage}
      onSubmit={handleSubmission}
      isLoading={isParentLoading ?? false}
      isOpen={isOpen}
      onRequestClose={onClosePanel}
      onChange={onFormChange ?? MapsMutations.defaultProps.onFormChange}
    />
  );
}

MapsMutations.defaultProps = {
  recordToManage: undefined,
  isParentLoading: false,
  onFormChange: () => {},
};

export default MapsMutations;
