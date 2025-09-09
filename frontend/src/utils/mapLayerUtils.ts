import { MapLayer, LayerFormData } from '../models/maps.model';
import { withBeforeKeysFromOrder } from './layerOrder';

interface EditLayerDependencies {
  layerFields: MapLayer[];
  setEditLayerIndex: (index: number | null) => void;
  resetLayerForm: (data?: LayerFormData) => void;
  setShowLayerForm: (show: boolean) => void;
}

interface DeleteLayerDependencies {
  layerFields: MapLayer[];
  setValue: (name: 'layers', value: MapLayer[], options?: { shouldDirty?: boolean }) => void;
}

interface PrepareLayerForDeletionDependencies {
  setItemToDelete: (item: { type: 'layer' | 'plot'; item: MapLayer } | null) => void;
}

interface ToggleVisibilityDependencies {
  layerFields: MapLayer[];
  updateLayer: (index: number, layer: MapLayer) => void;
}

export const editMapLayer = (
  layer: MapLayer,
  { layerFields, setEditLayerIndex, resetLayerForm, setShowLayerForm }: EditLayerDependencies,
): void => {
  const index = layerFields.findIndex((l) => l.configuration.key === layer.configuration.key);
  if (index >= 0) {
    setEditLayerIndex(index);
    resetLayerForm(layer);
    setShowLayerForm(true);
  }
};

export const deleteMapLayer = (
  layer: MapLayer,
  { layerFields, setValue }: DeleteLayerDependencies,
): void => {
  const next = layerFields.filter((l) => l.configuration.key !== layer.configuration.key);

  const normalized = withBeforeKeysFromOrder(next);
  setValue('layers', normalized, { shouldDirty: true });
};

export const prepareLayerForDeletion = (
  layer: MapLayer,
  { setItemToDelete }: PrepareLayerForDeletionDependencies,
): void => {
  setItemToDelete({ type: 'layer', item: layer });
};

export const toggleMapLayerVisibility = (
  layer: MapLayer,
  { layerFields, updateLayer }: ToggleVisibilityDependencies,
): void => {
  const index = layerFields.findIndex((l) => l.configuration.key === layer.configuration.key);
  if (index >= 0) {
    const current = layerFields[index];
    const newVisibility = !current.configuration.visibility;

    updateLayer(index, {
      ...current,
      configuration: {
        ...current.configuration,
        visibility: newVisibility,
      },
    });
  }
};
