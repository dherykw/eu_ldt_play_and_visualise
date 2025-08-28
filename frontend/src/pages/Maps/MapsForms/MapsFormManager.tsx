import { ReactElement } from 'react';
import { Control, FieldArrayWithId, FieldValues } from 'react-hook-form';
import { MapError } from '../../../components/Maps/maps.interfaces';
import { MapLayer, MapsFormData } from '../../../models/maps.model';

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
  readonly control: Control<TData>;
  readonly validateName: (value: string) => Promise<boolean | string>;
  readonly expandedSections: Record<string, boolean>;
  readonly onToggleSection: (section: string) => void;
  readonly onAddLayer: () => void;
  readonly onAddPlot: () => void;
  readonly layerForm?: React.ReactNode;
  readonly plotForm?: React.ReactNode;
  readonly layers: FieldArrayWithId<MapsFormData, 'layers', 'rhfId'>[];
  readonly plots: FieldArrayWithId<MapsFormData, 'plots', 'id'>[];
  readonly mapErrors: MapError[];
  readonly onEditLayer: (layer: MapLayer) => void;
  readonly onDeleteLayer: (layer: MapLayer) => void;
  readonly onToggleLayerVisibility: (layer: MapLayer) => void;
  readonly showLayerForm: boolean;
  readonly showPlotForm: boolean;
  readonly isReadOnly: boolean;
  readonly onErrors: (errors: MapError[]) => void;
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
