// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { ReactElement } from 'react';
import { FormComponentRenderProps } from '../../../components/Forms/FormManager';

export interface ReportsFormManagerProps<TData, TInitData = Partial<TData>> {
  readonly FormComponent: React.ComponentType<FormComponentRenderProps<TData>>;
  readonly initialData?: TInitData | null;
  readonly onSubmit: (formData: TData, originalData?: TInitData | null) => Promise<void> | void;
  readonly isLoading: boolean;
  readonly isOpen: boolean;
  readonly onRequestClose: () => void;
  readonly onChange?: (formData: TData) => void;
  readonly formMode?: 'edit' | 'view';
  readonly onSwitchToEdit?: () => void;
  readonly onRemove?: (record: TInitData) => void;
}

function ReportsFormManager<TData, TInitData = Partial<TData>>({
  FormComponent,
  initialData,
  onSubmit,
  isLoading,
  isOpen,
  onRequestClose,
  onChange,
  formMode,
  onSwitchToEdit,
  onRemove,
}: Readonly<ReportsFormManagerProps<TData, TInitData>>): ReactElement | null {
  const handleFormSubmit = (formDataFromComponent: TData): void => {
    onSubmit(formDataFromComponent, initialData);
  };

  if (!isOpen) {
    return null;
  }

  return (
    <FormComponent
      initialData={initialData as Partial<TData>}
      onSubmit={handleFormSubmit}
      onCancel={onRequestClose}
      isLoading={isLoading}
      formTitle=""
      onChange={onChange}
      formMode={formMode}
      onSwitchToEdit={onSwitchToEdit}
      onRemove={onRemove as ((record: Partial<TData>) => void) | undefined}
    />
  );
}

ReportsFormManager.defaultProps = {
  initialData: null,
  onChange: () => {},
  formMode: 'edit',
  onSwitchToEdit: undefined,
  onRemove: undefined,
};

export default ReportsFormManager;
