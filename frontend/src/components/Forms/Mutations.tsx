// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import React from 'react';
import FormManager, { FormComponentRenderProps } from './FormManager';

export interface MutationsProps<TData, TInitData = Partial<TData>> {
  readonly FormComponent: React.ComponentType<FormComponentRenderProps<TData>>;
  readonly initialData?: TInitData | null;
  readonly onSubmit: (formData: TData, originalData?: TInitData | null) => Promise<void> | void;
  readonly isLoading: boolean;
  readonly isOpen: boolean;
  readonly onRequestClose: () => void;
  readonly onChange?: (formData: TData) => void;
  readonly formTitle: string;
}

function Mutations<TData, TInitData = Partial<TData>>({
  FormComponent,
  initialData,
  onSubmit,
  isLoading,
  isOpen,
  onRequestClose,
  onChange,
  formTitle,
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
      formTitle={formTitle}
    />
  );
}

Mutations.defaultProps = {
  initialData: null,
  onChange: () => {},
};

export default Mutations;
