import React from 'react';
import { DataSourceModel } from '../../models/datasources.model';
import { DataSourceFormAdapter, DataSourceFormData as DSFormData } from './DataSourceForm';
import Mutations from '../../components/Forms/Mutations';

interface DataSourceMutationsProps {
  recordToManage?: DataSourceModel;
  onFormSubmit: (formData: DSFormData) => Promise<void> | void;
  onClosePanel: () => void;
  isParentLoading?: boolean;
  onFormChange?: (formData: DSFormData) => void;
  isFormOpen: boolean;
}

function DataSourceMutations({
  recordToManage,
  onFormSubmit,
  onClosePanel,
  isParentLoading,
  onFormChange,
  isFormOpen,
}: DataSourceMutationsProps): React.ReactElement {
  const handleSubmission = (formData: DSFormData): Promise<void> | void => onFormSubmit(formData);

  const isOpen = isFormOpen;

  return (
    <Mutations<DSFormData, DataSourceModel>
      FormComponent={DataSourceFormAdapter}
      initialData={recordToManage}
      onSubmit={handleSubmission}
      isLoading={isParentLoading || false}
      isOpen={isOpen}
      onRequestClose={onClosePanel}
      onChange={onFormChange || DataSourceMutations.defaultProps.onFormChange}
    />
  );
}

DataSourceMutations.defaultProps = {
  recordToManage: undefined,
  isParentLoading: false,
  onFormChange: () => {},
};

export default DataSourceMutations;
