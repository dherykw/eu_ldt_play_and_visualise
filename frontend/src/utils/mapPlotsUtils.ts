import { UseFormGetValues, UseFormSetValue } from 'react-hook-form';
import { MapPlot, MapsFormData, PlotFormData } from '../models/maps.model';
import { PlotsModel } from '../models/plots.model';

export interface HandleActualPlotSubmitDependencies {
  getValues: UseFormGetValues<MapsFormData>;
  setValue: UseFormSetValue<MapsFormData>;
  resetPlotForm: () => void;
  setShowPlotForm: (show: boolean) => void;
  selectedPlot: PlotsModel | null;
}

export const handleActualPlotSubmit = async (
  plotData: PlotFormData,
  {
    getValues,
    setValue,
    resetPlotForm,
    setShowPlotForm,
    selectedPlot,
  }: HandleActualPlotSubmitDependencies,
): Promise<void> => {
  if (!selectedPlot) {
    throw new Error('No plot selected');
  }

  console.log('Selected Plot in submit handler:', selectedPlot);

  const newPlot: MapPlot = {
    id: selectedPlot.id,
    configuration: {
      key: `plot-${selectedPlot.id}`,
      name: selectedPlot.name,
      visibility: true,
    },
  };

  const currentPlots = getValues('plots') || [];

  const updatedPlots = [...currentPlots, newPlot];

  setValue('plots', updatedPlots, { shouldDirty: true });

  resetPlotForm();
  setShowPlotForm(false);
};
