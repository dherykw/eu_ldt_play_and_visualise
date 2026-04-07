// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import React, { useState, useCallback, useMemo } from 'react';
import {
  useForm,
  useFieldArray,
  Control,
  UseFormGetValues,
  UseFormSetValue,
  UseFieldArrayReturn,
} from 'react-hook-form';
import { MapPlot, MapsFormData, PlotFormData } from '../../../models/maps.model';
import { PlotsModel } from '../../../models/plots.model';
import { IApiService } from '../../../services/api/IApiService';
import {
  editMapPlot,
  deleteMapPlot,
  toggleMapPlotVisibility,
  handleActualPlotSubmit,
} from '../../../utils/mapPlotsUtils';

interface UseMapPlotsParams {
  control: Control<MapsFormData>;
  getValues: UseFormGetValues<MapsFormData>;
  setValue: UseFormSetValue<MapsFormData>;
  apiService: IApiService;
}

interface UseMapPlotsReturn {
  plotFields: UseFieldArrayReturn<MapsFormData, 'plots', 'rhfId'>['fields'];
  showPlotForm: boolean;
  editPlotIndex: number | null;
  plotControl: Control<PlotFormData>;
  isPlotFormValid: boolean;
  hasPlotChanges: boolean;

  handleAddPlot: () => void;
  handleEditPlot: (plot: MapPlot) => void;
  handleDeletePlot: (plot: MapPlot) => void;
  handleToggleVisibility: (plot: MapPlot) => void;
  handlePlotFormSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  handleCancelPlot: () => void;

  selectedPlotIds: string[];
}

export function useMapPlots({
  control,
  getValues,
  setValue,
  apiService,
}: UseMapPlotsParams): UseMapPlotsReturn {
  const [showPlotForm, setShowPlotForm] = useState(false);
  const [editPlotIndex, setEditPlotIndex] = useState<number | null>(null);

  const {
    control: plotControl,
    handleSubmit: handlePlotSubmit,
    reset: resetPlotForm,
    formState: { dirtyFields: plotDirtyFields, isValid: isPlotFormValid },
  } = useForm<PlotFormData>({
    mode: 'all',
    defaultValues: {
      id: '',
      configuration: {},
    },
  });

  const { fields: plotFields, update: updatePlot } = useFieldArray({
    control,
    name: 'plots',
    keyName: 'rhfId',
  });

  const handleAddPlot = useCallback(() => {
    resetPlotForm({ id: '', configuration: {} });
    setShowPlotForm(true);
    setEditPlotIndex(null);
  }, [resetPlotForm]);

  const handleCancelPlot = useCallback(() => {
    resetPlotForm({ id: '', configuration: {} });
    setShowPlotForm(false);
    setEditPlotIndex(null);
  }, [resetPlotForm]);

  const handleEditPlot = useCallback(
    (plot: MapPlot) => {
      editMapPlot(plot, {
        plotFields,
        setEditPlotIndex,
        resetPlotForm,
        setShowPlotForm,
      });
    },
    [plotFields, resetPlotForm],
  );

  const handleDeletePlot = useCallback(
    (plot: MapPlot) => {
      deleteMapPlot(plot, {
        plotFields,
        setValue,
      });
    },
    [plotFields, setValue],
  );

  const handleToggleVisibility = useCallback(
    (plot: MapPlot) => {
      toggleMapPlotVisibility(plot, {
        plotFields,
        updatePlot,
      });
    },
    [plotFields, updatePlot],
  );

  const handlePlotFormSubmit = handlePlotSubmit(
    useCallback(
      async (plotData: PlotFormData) => {
        let selectedPlot: PlotsModel | null = null;
        try {
          selectedPlot = await apiService.request(
            `dataLayers/${plotData.dataLayerId}/plots/${plotData.plotId}`,
            'GET',
          );
          await handleActualPlotSubmit(plotData, {
            getValues,
            setValue,
            editPlotIndex,
            resetPlotForm,
            setShowPlotForm,
            selectedPlot,
            setEditPlotIndex,
          });
        } catch {
          // Silently fail
        }
      },
      [getValues, setValue, editPlotIndex, resetPlotForm, apiService],
    ),
  );

  const selectedPlotIds = useMemo(
    () =>
      plotFields
        .map((plot, index) =>
          typeof editPlotIndex === 'number' && index === editPlotIndex ? null : plot.id,
        )
        .filter((id): id is string => id !== null),
    [plotFields, editPlotIndex],
  );

  const hasPlotChanges = Object.keys(plotDirtyFields).length > 0;

  return {
    plotFields,
    showPlotForm,
    editPlotIndex,
    plotControl,
    isPlotFormValid,
    hasPlotChanges,
    handleAddPlot,
    handleEditPlot,
    handleDeletePlot,
    handleToggleVisibility,
    handlePlotFormSubmit,
    handleCancelPlot,
    selectedPlotIds,
  };
}
