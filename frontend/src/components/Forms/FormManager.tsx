// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 *   Diego Urseira
 *   Pablo Bruixola
 */
export interface FormManagerProps<TData, TInitData = Partial<TData>> {
  readonly FormComponent: React.ComponentType<FormComponentRenderProps<TData>>;
  readonly initialData?: TInitData | null;
  readonly onSubmit: (formData: TData, originalData?: TInitData | null) => Promise<void> | void;
  readonly isLoading: boolean;
  readonly isOpen: boolean;
  readonly onRequestClose: () => void;
  readonly onChange?: (formData: TData) => void;
  readonly formTitle: string;
}

export interface FormComponentRenderProps<TData> {
  readonly initialData?: Partial<TData>;
  readonly onSubmit: (data: TData) => void;
  readonly onCancel: () => void;
  readonly isLoading: boolean;
  readonly formTitle: string;
  readonly onChange?: (formData: TData) => void;
  readonly formMode?: 'edit' | 'view';
  readonly onSwitchToEdit?: () => void;
  readonly onRemove?: (record: Partial<TData>) => void;
}

function FormManager<TData, TInitData = Partial<TData>>({
  FormComponent,
  initialData,
  onSubmit,
  isLoading,
  isOpen,
  onRequestClose,
  onChange,
  formTitle,
}: FormManagerProps<TData, TInitData>): React.ReactElement | null {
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
      formTitle={formTitle}
      onChange={onChange}
    />
  );
}

FormManager.defaultProps = {
  initialData: null,
  onChange: () => {},
};

export default FormManager;
