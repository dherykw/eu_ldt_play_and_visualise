// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { Control, UseFormSetValue, SubmitHandler } from 'react-hook-form';
import { LayerFormData, PlotFormData, MapsFormData } from '../../../models/maps.model';
import { MapStyleInfo } from '../../../components/Maps/maps.interfaces';

export interface MapsFormProps {
  readonly initialData?: Partial<MapsFormData>;
  readonly onSubmit: SubmitHandler<MapsFormData>;
  readonly onCancel: () => void;
  readonly isLoading: boolean;
  readonly onChange?: (formData: MapsFormData) => void;
  readonly onMapStyleData: (mapStyleInfo: MapStyleInfo) => void;
  readonly mapStyleInfo: MapStyleInfo;
}

export interface LayerFormProps {
  showLayerForm: boolean;
  layerControl: Control<LayerFormData>;
  setLayerValue: UseFormSetValue<LayerFormData>;
  handleCancelLayer: () => void;
  handleLayerFormSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  validateLayerName: (value: string) => string | true;
  validateLayerKey: (id: string, type: string) => Promise<string | true>;
  mapStyleInfo: MapStyleInfo;
}

export interface PlotFormProps {
  showPlotForm: boolean;
  plotControl: Control<PlotFormData>;
  hasPlotChanges: boolean;
  isPlotFormValid: boolean;
  handleCancelPlot: () => void;
  handlePlotFormSubmit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  selectedPlotIds: string[];
}
