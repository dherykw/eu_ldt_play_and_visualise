// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 */
import React from 'react';
import { UseFormGetValues, UseFormReset, UseFormSetValue } from 'react-hook-form';
import { LayerFormData, MapLayer, MapsFormData } from '../models/maps.model';
import { withBeforeKeysFromOrder } from './layerOrder';
import { getMapLayerData, removeAuxiliaryColorFields } from './mapUtils';
import { LayerConfig } from '../components/Maps/maps.interfaces';

interface EditLayerDependencies {
  layerFields: MapLayer[];
  setEditLayerIndex: (index: number | null) => void;
  resetLayerForm: (data?: LayerFormData) => void;
  setShowLayerForm: (show: boolean) => void;
}

interface DeleteLayerDependencies {
  layerFields: MapLayer[];
  setValue: (name: 'layers', value: MapLayer[], options?: { shouldDirty?: boolean }) => void;
  setIs3DEnabled: (enabled: boolean) => void;
}

interface ToggleVisibilityDependencies {
  layerFields: MapLayer[];
  updateLayer: (index: number, layer: MapLayer) => void;
}

interface ValidateLayerNameDependencies {
  layerFields: MapLayer[];
  editLayerIndex: number | null;
  t(name: string): string;
}

interface ValidateLayerKeyDependencies {
  layerFields: MapLayer[];
  t(name: string): string;
}

export const validateLayerName = (
  value: string,
  { layerFields, editLayerIndex, t }: ValidateLayerNameDependencies,
): true | string => {
  const trimmedValue = value.trim().toLowerCase();

  const trimmedAllOtherNames = layerFields
    .filter((_, i) => i !== editLayerIndex)
    .map((l) => l.configuration.name.trim().toLowerCase());

  if (trimmedAllOtherNames.includes(trimmedValue)) {
    return t('domains.maps.errors.layerNameExists');
  }

  return true;
};

export const validateLayerKey = async (
  id: string,
  type: string,
  currentLayerIndex: number | null,
  { layerFields, t }: ValidateLayerKeyDependencies,
): Promise<true | string> => {
  if (!id || !type) {
    return true;
  }

  const newKey = `${id}-${type}`;
  const isDuplicate = layerFields.some(
    (layer, index) => index !== currentLayerIndex && layer.configuration.key === newKey,
  );

  if (isDuplicate) {
    return t('domains.maps.layers.errors.layerKeyExists');
  }

  return true;
};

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
  { layerFields, setValue, setIs3DEnabled }: DeleteLayerDependencies,
): void => {
  const next = layerFields.filter((l) => l.configuration.key !== layer.configuration.key);

  const normalized = withBeforeKeysFromOrder(next);
  setValue('layers', normalized, { shouldDirty: true });
  const layer3D = next.some((l) => l.configuration.type === 'fill-extrusion') ?? false;
  setIs3DEnabled(layer3D);
};

export const toBool = (v: unknown): boolean => v === true || v === 'true' || v === 1 || v === '1';

export const toggleMapLayerVisibility = (
  layer: MapLayer,
  { layerFields, updateLayer }: ToggleVisibilityDependencies,
): void => {
  const index = layerFields.findIndex((l) => l.configuration.key === layer.configuration.key);
  if (index >= 0) {
    const current = layerFields[index];
    const currentVisible = toBool(current.configuration.visibility);
    const newVisibility = !currentVisible;

    updateLayer(index, {
      ...current,
      configuration: {
        ...current.configuration,
        visibility: newVisibility,
      },
    });
  }
};

export interface HandleActualLayerSubmitDependencies {
  getValues: UseFormGetValues<MapsFormData>;
  setValue: UseFormSetValue<MapsFormData>;
  editLayerIndex: number | null;
  resetLayerForm: UseFormReset<LayerFormData>;
  setShowLayerForm: React.Dispatch<React.SetStateAction<boolean>>;
  setEditLayerIndex: React.Dispatch<React.SetStateAction<number | null>>;
}

export const handleActualLayerSubmit = async (
  layerData: LayerFormData,
  {
    getValues,
    setValue,
    editLayerIndex,
    resetLayerForm,
    setShowLayerForm,
    setEditLayerIndex,
  }: HandleActualLayerSubmitDependencies,
): Promise<void> => {
  const newLayer: MapLayer = getMapLayerData(layerData);

  const current = getValues('layers') ?? [];

  let next = [...current];
  if (editLayerIndex === null) {
    next = [newLayer, ...current];
  } else {
    next[editLayerIndex] = { ...newLayer, layerId: current[editLayerIndex]?.layerId };
  }

  const normalized = withBeforeKeysFromOrder(next);
  setValue('layers', normalized, { shouldDirty: true });
  resetLayerForm();
  setShowLayerForm(false);
  setEditLayerIndex(null);
};

const normalizeLayerColor = (color: unknown): string => {
  if (typeof color === 'string') {
    try {
      const parsed = JSON.parse(color);
      return JSON.stringify(parsed);
    } catch {
      return JSON.stringify({
        default: color,
        type: 'FIX',
      });
    }
  }
  return JSON.stringify(color);
};

export const getFormLayersToDB = (layers: MapLayer[]): MapLayer[] => {
  return layers.map((layer) => {
    const config = removeAuxiliaryColorFields({ ...layer.configuration });

    return {
      id: layer.id,
      ...(layer.layerId ? { layerId: layer.layerId } : {}),
      configuration: {
        ...config,
        color: normalizeLayerColor(layer.configuration.color),
      },
    };
  });
};

export const applyLayerComparisonResult = (
  layersFromCompare: LayerConfig[],
  currentLayers: MapLayer[],
): MapLayer[] =>
  currentLayers.map((layer) => {
    const compareLayer = layersFromCompare.find(
      (cmp) => cmp.configuration.key === layer.configuration.key,
    );
    if (compareLayer) {
      const newVis = toBool(compareLayer.configuration.visibility);
      if (layer.configuration.visibility !== newVis) {
        return {
          ...layer,
          configuration: {
            ...layer.configuration,
            visibility: newVis,
          },
        };
      }
    }
    return layer;
  });
