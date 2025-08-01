import { Control, FieldValues } from 'react-hook-form';
import { MapsFormData } from '../../models/maps.model';

export interface FormManagerProps<TData, TInitData = Partial<TData>> {
  FormComponent: React.ComponentType<FormComponentRenderProps<TData>>;
  initialData?: TInitData | null;
  onSubmit: (formData: TData, originalData?: TInitData | null) => Promise<void> | void;
  isLoading: boolean;
  isOpen: boolean;
  onRequestClose: () => void;
  onChange?: (formData: TData) => void;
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
  layers: MapsFormData['layers'];
  plots: MapsFormData['plots'];
}

function FormManager<TData, TInitData = Partial<TData>>({
  FormComponent,
  initialData,
  onSubmit,
  isLoading,
  isOpen,
  onRequestClose,
  onChange,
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
      formTitle=""
      onChange={onChange}
    />
  );
}

FormManager.defaultProps = {
  initialData: null,
  onChange: () => {},
};

export default FormManager;
