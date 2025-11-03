import { UseFormGetValues, UseFormSetValue } from 'react-hook-form';
import { MapPlot, MapsFormData, PlotFormData } from '../models/maps.model';
import { PlotsModel } from '../models/plots.model';

export interface HandleActualPlotSubmitDependencies {
  getValues: UseFormGetValues<MapsFormData>;
  setValue: UseFormSetValue<MapsFormData>;
  resetPlotForm: () => void;
  setShowPlotForm: (show: boolean) => void;
  selectedPlot: PlotsModel | null;
  editPlotIndex: number | null;
}
export interface EditPlotDependencies {
  plotFields: any[];
  resetPlotForm: (values?: any) => void;
  setShowPlotForm: (show: boolean) => void;
  setEditPlotIndex: (index: number | null) => void;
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
    },
  };

  const currentPlots = getValues('plots') || [];
  let updatedPlots: MapPlot[];

  if (typeof editPlotIndex === 'number' && editPlotIndex >= 0) {
    updatedPlots = currentPlots.map((plot, index) =>
      index === editPlotIndex ? newPlot : plot
    );
    console.log(`Edited plot at index ${editPlotIndex}:`, newPlot);
  } else {
    updatedPlots = [...currentPlots, newPlot];
    console.log('Added new plot:', newPlot);
  }

  setValue('plots', updatedPlots, { shouldDirty: true });

  resetPlotForm();
  setShowPlotForm(false);
};

export const deleteMapPlot = (
  plot: MapPlot,
  {
    plotFields,
    setValue,
  }: {
    plotFields: any[];
    setValue: UseFormSetValue<MapsFormData>;
  },
): void => {
  const plots = plotFields.filter((p) => p.id !== plot.id);
  setValue('plots', plots as MapPlot[], { shouldDirty: true });
};

export const prepareMapPlotForDeletion = (
  plot: MapPlot,
  { setItemToDelete }: { setItemToDelete: any },
): void => {
  setItemToDelete({ type: 'plot', item: plot });
};

export const toggleMapPlotVisibility = (
  plot: MapPlot,
  {
    plotFields,
    updatePlot,
  }: {
    plotFields: any[];
    updatePlot: (index: number, value: any) => void;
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

// export const editMapPlot = (
//   plot: MapPlot,
//   { plotFields, resetPlotForm, setShowPlotForm, setEditPlotIndex }: EditPlotDependencies,
// ): void => {
//   console.log('Editing plot:', plot);
//   const index = plotFields.findIndex((p) => p.id === plot.id);
//   setEditPlotIndex(index);
//   const exists = plotFields.find((p) => p.id === plot.id);
//   if (exists) {
//     resetPlotForm({
//       id: plot.id,
//       dataLayerId: plot.configuration.dataLayerId,
//       plotId: plot.id,
//       configuration: plot.configuration,
//     });

//     setShowPlotForm(true);
//   }
// };
export const editMapPlot = (
  plot: MapPlot,
  { plotFields, setEditPlotIndex, resetPlotForm, setShowPlotForm }: EditPlotDependencies,
): void => {
  const index = plotFields.findIndex((p) => p.id === plot.id);

  if (index >= 0) {
    setEditPlotIndex(index);
    resetPlotForm({
      id: plot.id,
      dataLayerId: (plot.configuration as any)?.dataLayerId || '',
      plotId: plot.id,
      configuration: plot.configuration,
    });
    setShowPlotForm(true);
  }
};
