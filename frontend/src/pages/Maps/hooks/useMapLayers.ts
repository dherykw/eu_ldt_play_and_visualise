// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { useState, useCallback } from 'react';
import {
  useForm,
  useFieldArray,
  Control,
  UseFormGetValues,
  UseFormSetValue,
  UseFieldArrayReturn,
} from 'react-hook-form';
import { TFunction } from 'i18next';
import { LayerFormData, MapLayer, MapsFormData } from '../../../models/maps.model';
import {
  editMapLayer,
  deleteMapLayer,
  toggleMapLayerVisibility,
  validateLayerName as utilValidateLayerName,
  validateLayerKey as utilValidateLayerKey,
  handleActualLayerSubmit,
} from '../../../utils/mapLayerUtils';
import { handleReorderLayers } from '../../../utils/mapUtils';

interface UseMapLayersParams {
  control: Control<MapsFormData>;
  getValues: UseFormGetValues<MapsFormData>;
  setValue: UseFormSetValue<MapsFormData>;
  t: TFunction;
}

interface UseMapLayersReturn {
  layerFields: UseFieldArrayReturn<MapsFormData, 'layers', 'rhfId'>['fields'];
  showLayerForm: boolean;
  editLayerIndex: number | null;
  layerControl: Control<LayerFormData>;
  is3DEnabled: boolean;
  setIs3DEnabled: (enabled: boolean) => void;

  handleAddLayer: () => void;
  handleEditLayer: (layer: MapLayer) => void;
  handleDeleteLayer: (layer: MapLayer) => void;
  handleToggleVisibility: (layer: MapLayer) => void;
  handleReorder: (activeKey: string, overKey: string | undefined) => void;
  handleCancelLayer: () => void;
  handleLayerFormSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;

  validateLayerName: (value: string) => string | true;
  validateLayerKey: (id: string, type: string) => Promise<string | true>;

  setLayerValue: ReturnType<typeof useForm<LayerFormData>>['setValue'];
}

const EMPTY_LAYER: LayerFormData = {
  id: '',
  configuration: {
    key: '',
    name: '',
    type: '',
    color: '#000000ff',
    opacity: 100,
    visibility: true,
    interactive: false,
    beforeKey: null,
    height: 0,
    unit: 'M',
  },
};

export function useMapLayers({
  control,
  getValues,
  setValue,
  t,
}: UseMapLayersParams): UseMapLayersReturn {
  const [showLayerForm, setShowLayerForm] = useState(false);
  const [editLayerIndex, setEditLayerIndex] = useState<number | null>(null);
  const [is3DEnabled, setIs3DEnabled] = useState<boolean>(false);

  const {
    control: layerControl,
    handleSubmit: handleLayerSubmit,
    reset: resetLayerForm,
    setValue: setLayerValue,
  } = useForm<LayerFormData>({
    mode: 'all',
    defaultValues: {
      id: '',
      configuration: {
        name: '',
      },
    },
  });

  const { fields: layerFields, update: updateLayer } = useFieldArray({
    control,
    name: 'layers',
    keyName: 'rhfId',
  });

  const handleAddLayer = useCallback(() => {
    resetLayerForm(EMPTY_LAYER);
    setShowLayerForm(true);
    setEditLayerIndex(null);
  }, [resetLayerForm]);

  const handleCancelLayer = useCallback(() => {
    resetLayerForm();
    setShowLayerForm(false);
    setEditLayerIndex(null);
  }, [resetLayerForm]);

  const handleEditLayer = useCallback(
    (layer: MapLayer) => {
      editMapLayer(layer, {
        layerFields,
        setEditLayerIndex,
        resetLayerForm,
        setShowLayerForm,
      });
    },
    [layerFields, resetLayerForm],
  );

  const handleDeleteLayer = useCallback(
    (layer: MapLayer) => {
      deleteMapLayer(layer, {
        layerFields,
        setValue,
        setIs3DEnabled,
      });
    },
    [layerFields, setValue],
  );

  const handleToggleVisibility = useCallback(
    (layer: MapLayer) => {
      toggleMapLayerVisibility(layer, {
        layerFields,
        updateLayer,
      });
    },
    [layerFields, updateLayer],
  );

  const handleReorder = useCallback(
    (activeKey: string, overKey: string | undefined) => {
      handleReorderLayers(activeKey, overKey, layerFields, getValues, setValue);
    },
    [layerFields, getValues, setValue],
  );

  const validateLayerName = useCallback(
    (value: string): string | true => {
      return utilValidateLayerName(value, {
        layerFields,
        editLayerIndex,
        t,
      });
    },
    [layerFields, editLayerIndex, t],
  );

  const validateLayerKey = useCallback(
    async (id: string, type: string): Promise<string | true> => {
      return utilValidateLayerKey(id, type, editLayerIndex, {
        layerFields,
        t,
      });
    },
    [editLayerIndex, layerFields, t],
  );

  const handleLayerFormSubmit = handleLayerSubmit(
    useCallback(
      (layerData: LayerFormData) => {
        return handleActualLayerSubmit(layerData, {
          getValues,
          setValue,
          editLayerIndex,
          resetLayerForm,
          setShowLayerForm,
          setEditLayerIndex,
        });
      },
      [getValues, setValue, editLayerIndex, resetLayerForm],
    ),
  );

  return {
    layerFields,
    showLayerForm,
    editLayerIndex,
    layerControl,
    is3DEnabled,
    setIs3DEnabled,
    handleAddLayer,
    handleEditLayer,
    handleDeleteLayer,
    handleToggleVisibility,
    handleReorder,
    handleCancelLayer,
    handleLayerFormSubmit,
    validateLayerName,
    validateLayerKey,
    setLayerValue,
  };
}
