import React from 'react';
import FormManager, { FormComponentRenderProps } from './FormManager';

export interface MutationsProps<TData, TInitData = Partial<TData>> {
  FormComponent: React.ComponentType<FormComponentRenderProps<TData>>;
  initialData?: TInitData | null;
  onSubmit: (formData: TData, originalData?: TInitData | null) => Promise<void> | void;
  isLoading: boolean;
  isOpen: boolean;
  onRequestClose: () => void;
  onChange?: (formData: TData) => void;
}

function Mutations<TData, TInitData = Partial<TData>>({
  FormComponent,
  initialData,
  onSubmit,
  isLoading,
  isOpen,
  onRequestClose,
  onChange,
}: MutationsProps<TData, TInitData>): React.ReactElement | null {
  const handleFormSubmission = (
    formData: TData,
    originalData?: TInitData | null,
  ): Promise<void> | void => onSubmit(formData, originalData);

  if (!isOpen) {
    return null;
  }

  return (
    <FormManager<TData, TInitData>
      FormComponent={FormComponent}
      initialData={initialData}
      onSubmit={handleFormSubmission}
      isLoading={isLoading}
      isOpen={isOpen}
      onRequestClose={onRequestClose}
      onChange={onChange}
    />
  );
}

Mutations.defaultProps = {
  initialData: null,
  onChange: () => {},
};

export default Mutations;
