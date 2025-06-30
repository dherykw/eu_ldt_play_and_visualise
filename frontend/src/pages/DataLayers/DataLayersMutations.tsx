import React from 'react';
import { DataLayersFormAdapter, DataLayersFormData as DSFormData } from './DataLayersForm';
import Mutations from '../../components/Forms/Mutations';
import { DataLayerModel } from '../../models/dataLayers.model';

interface DataLayersMutationsProps {
  recordToManage?: DataLayerModel;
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
}: DataLayersMutationsProps): React.ReactElement {
  const handleSubmission = (formData: DSFormData): Promise<void> | void => onFormSubmit(formData);

  const isOpen = isFormOpen;

  return (
    <Mutations<DSFormData, DataLayerModel>
      FormComponent={DataLayersFormAdapter}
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
