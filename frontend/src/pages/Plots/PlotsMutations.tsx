import React from 'react';
import Mutations from '../../components/Forms/Mutations';
import { PlotsModel } from '../../models/plots.model';
import { PlotsFormData as DSFormData, PlotsFormAdapter } from './PlotsForm';

interface PlotsMutationsProps {
  recordToManage?: PlotsModel;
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
}: PlotsMutationsProps): React.ReactElement {
  const handleSubmission = (formData: DSFormData): Promise<void> | void => onFormSubmit(formData);

  const isOpen = isFormOpen;

  return (
    <Mutations<DSFormData, PlotsModel>
      FormComponent={PlotsFormAdapter}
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
