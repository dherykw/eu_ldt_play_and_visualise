import React from 'react';
import {
  MunicipalitiesFormAdapter,
  MunicipalitiesFormData as DSFormData,
} from './MunicipalitiesForm';
import Mutations from '../../components/Forms/Mutations';
import { MunicipalitiesModel } from '../../models/municipalities.model';

interface MunicipalitiesMutationsProps {
  recordToManage?: MunicipalitiesModel;
  onFormSubmit: (formData: DSFormData) => Promise<void> | void;
  onClosePanel: () => void;
  isParentLoading?: boolean;
  onFormChange?: (formData: DSFormData) => void;
  isFormOpen: boolean;
}

function MunMutations({
  recordToManage,
  onFormSubmit,
  onClosePanel,
  isParentLoading,
  onFormChange,
  isFormOpen,
}: MunicipalitiesMutationsProps): React.ReactElement {
  const handleSubmission = (formData: DSFormData): Promise<void> | void => onFormSubmit(formData);

  const isOpen = isFormOpen;

  return (
    <Mutations<DSFormData, MunicipalitiesModel>
      FormComponent={MunicipalitiesFormAdapter}
      initialData={recordToManage}
      onSubmit={handleSubmission}
      isLoading={isParentLoading || false}
      isOpen={isOpen}
      onRequestClose={onClosePanel}
      onChange={onFormChange || MunMutations.defaultProps.onFormChange}
    />
  );
}

MunMutations.defaultProps = {
  recordToManage: undefined,
  isParentLoading: false,
  onFormChange: () => {},
};

export default MunMutations;
