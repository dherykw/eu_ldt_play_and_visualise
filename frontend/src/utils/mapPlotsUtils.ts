// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { UseFormGetValues, UseFormSetValue } from 'react-hook-form';
import { MapLayer, MapsFormData, PlotFormData } from '../models/maps.model';
import { PlotsModel } from '../models/plots.model';
import { MapPlot } from '../pages/Plots/utils/shared';

export interface HandleActualPlotSubmitDependencies {
  getValues: UseFormGetValues<MapsFormData>;
  setValue: UseFormSetValue<MapsFormData>;
  resetPlotForm: () => void;
  setShowPlotForm: (show: boolean) => void;
  selectedPlot: PlotsModel | null;
  editPlotIndex: number | null;
  setEditPlotIndex?: (index: number | null) => void;
}

export interface EditPlotDependencies {
  plotFields: MapPlot[];
  resetPlotForm: (values?: Partial<PlotFormData>) => void;
  setShowPlotForm: (show: boolean) => void;
  setEditPlotIndex: (index: number | null) => void;
}

export interface ItemToDelete {
  type: 'layer' | 'plot';
  item: MapLayer | MapPlot;
}

export const handleActualPlotSubmit = async (
  plotData: PlotFormData,
  {
    getValues,
    setValue,
    resetPlotForm,
    setShowPlotForm,
    selectedPlot,
    editPlotIndex,
    setEditPlotIndex,
  }: HandleActualPlotSubmitDependencies,
): Promise<void> => {
  if (!selectedPlot) {
    throw new Error('No plot selected');
  }
  const newPlot: MapPlot = {
    id: selectedPlot.id,
    configuration: {
      key: `plot-${selectedPlot.id}`,
      name: selectedPlot.name,
      visibility: true,
      dataLayerId: plotData.dataLayerId,
      hasBatch: selectedPlot.configuration.hasBatch,
    },
  };

  const currentPlots = getValues('plots') || [];
  let updatedPlots: MapPlot[];

  if (typeof editPlotIndex === 'number' && editPlotIndex >= 0) {
    updatedPlots = currentPlots.map((plot, index) => (index === editPlotIndex ? newPlot : plot));
  } else {
    updatedPlots = [...currentPlots, newPlot];
  }

  setValue('plots', updatedPlots, { shouldDirty: true });

  resetPlotForm();
  setShowPlotForm(false);
  if (setEditPlotIndex) {
    setEditPlotIndex(null);
  }
};

export const deleteMapPlot = (
  plot: MapPlot,
  {
    plotFields,
    setValue,
  }: {
    plotFields: MapPlot[];
    setValue: UseFormSetValue<MapsFormData>;
  },
): void => {
  const plots = plotFields.filter((p) => p.id !== plot.id);
  setValue('plots', plots, { shouldDirty: true });
};

export const prepareMapPlotForDeletion = (
  plot: MapPlot,
  { setItemToDelete }: { setItemToDelete: (item: ItemToDelete | null) => void },
): void => {
  setItemToDelete({ type: 'plot', item: plot });
};

export const toggleMapPlotVisibility = (
  plot: MapPlot,
  {
    plotFields,
    updatePlot,
  }: {
    plotFields: MapPlot[];
    updatePlot: (index: number, value: MapPlot) => void;
  },
): void => {
  const plotIndex = plotFields.findIndex((p) => p.id === plot.id);
  if (plotIndex >= 0) {
    const current = plotFields[plotIndex];
    updatePlot(plotIndex, {
      ...current,
      configuration: {
        ...current.configuration,
        visibility: !current.configuration.visibility,
      },
    });
  }
};

export const editMapPlot = (
  plot: MapPlot,
  { plotFields, setEditPlotIndex, resetPlotForm, setShowPlotForm }: EditPlotDependencies,
): void => {
  const index = plotFields.findIndex((p) => p.id === plot.id);

  if (index >= 0) {
    setEditPlotIndex(index);
    resetPlotForm({
      id: plot.id,
      dataLayerId: plot.configuration.dataLayerId || '',
      plotId: plot.id,
      name: plot.configuration.name,
      configuration: plot.configuration,
    });
    setShowPlotForm(true);
  }
};
