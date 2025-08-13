import { Control, FieldValues, FieldArrayWithId } from 'react-hook-form';
import { ReactElement } from 'react';
import { MapsFormData } from '../../../models/maps.model';
import { MapError } from '../../../components/Maps/maps.interfaces';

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

export interface FormMapComponentRenderProps<TData extends FieldValues> {
  control: Control<TData>;
  validateName: (value: string) => Promise<boolean | string>;
  expandedSections: Record<string, boolean>;
  onToggleSection: (section: string) => void;
  onAddLayer: () => void;
  onAddPlot: () => void;
  layerForm?: React.ReactNode;
  plotForm?: React.ReactNode;
  layers: FieldArrayWithId<MapsFormData, 'layers', 'rhfId'>[];
  plots: FieldArrayWithId<MapsFormData, 'plots', 'id'>[];
  mapErrors: MapError[];
}

function MapsFormManager<TData, TInitData = Partial<TData>>({
  FormComponent,
  initialData,
  onSubmit,
  isLoading,
  isOpen,
  onRequestClose,
  onChange,
}: FormManagerProps<TData, TInitData>): ReactElement | null {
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
