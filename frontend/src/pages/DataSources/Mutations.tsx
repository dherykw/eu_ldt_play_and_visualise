import React from 'react';
import { DataSourceModel } from '../../models/datasources.model';
import FormManager from '../../components/Forms/FormManager';
import { DataSourceFormAdapter, DataSourceFormData as DSFormData } from './DataSourceForm';

interface MutationsProps {
  recordToManage?: DataSourceModel;
  onFormSubmit: (formData: DSFormData) => Promise<void> | void;
  onClosePanel: () => void;
  isParentLoading?: boolean;
  onFormChange?: (formData: DSFormData) => void;
}

function Mutations({
  recordToManage,
  onFormSubmit,
  onClosePanel,
  isParentLoading,
  onFormChange,
}: MutationsProps): React.ReactElement {
  const handleSubmission = (formData: DSFormData): Promise<void> | void => onFormSubmit(formData);
  return (
    <FormManager<DSFormData, DataSourceModel | undefined>
      FormComponent={DataSourceFormAdapter}
      initialData={recordToManage}
      onSubmit={handleSubmission}
      isLoading={isParentLoading || false}
      isOpen
      onRequestClose={onClosePanel}
      onChange={onFormChange}
      createTitle="Create Data Source"
      editTitle="Edit Data Source"
    />
  );
}

Mutations.defaultProps = {
  recordToManage: undefined,
  isParentLoading: false,
  onFormChange: () => {},
};

export default Mutations;
