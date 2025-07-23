import React from 'react';
import { MapsFormAdapter } from './MapsForms/MapsForm';
import Mutations from '../../components/Forms/Mutations';
import { MapsModel, MapsFormData as DSFormData } from '../../models/maps.model';

interface MapsMutationsProps {
  recordToManage?: MapsModel;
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
}: MapsMutationsProps): React.ReactElement {
  const handleSubmission = (formData: DSFormData): Promise<void> | void => onFormSubmit(formData);

  const isOpen = isFormOpen;

  return (
    <Mutations<DSFormData, MapsModel>
      FormComponent={MapsFormAdapter}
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
