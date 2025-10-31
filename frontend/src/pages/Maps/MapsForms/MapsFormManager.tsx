// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 */
import { ReactElement } from 'react';
import { Control, FieldValues } from 'react-hook-form';
import { BaseMapFormProps, MapError } from '../../../components/Maps/maps.interfaces';

export interface FormManagerProps<TData, TInitData = Partial<TData>> {
  readonly FormComponent: React.ComponentType<FormComponentRenderProps<TData>>;
  readonly initialData?: TInitData | null;
  readonly onSubmit: (formData: TData, originalData?: TInitData | null) => Promise<void> | void;
  readonly isLoading: boolean;
  readonly isOpen: boolean;
  readonly onRequestClose: () => void;
  readonly onChange?: (formData: TData) => void;
}

export interface FormComponentRenderProps<TData> {
  initialData?: Partial<TData>;
  onSubmit: (data: TData) => void;
  onCancel: () => void;
  isLoading: boolean;
  formTitle: string;
  onChange?: (formData: TData) => void;
}

export interface FormMapComponentRenderProps<TData extends FieldValues> extends BaseMapFormProps {
  readonly control: Control<TData>;
  readonly onErrors: (errors: MapError[]) => void;
  readonly onReorderLayers?: (activeId: string, overId?: string) => void;
}

function MapsFormManager<TData, TInitData = Partial<TData>>({
  FormComponent,
  initialData,
  onSubmit,
  isLoading,
  isOpen,
  onRequestClose,
  onChange,
}: Readonly<FormManagerProps<TData, TInitData>>): ReactElement | null {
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
    />
  );
}

MapsFormManager.defaultProps = {
  initialData: null,
  onChange: () => {},
};

export default MapsFormManager;
