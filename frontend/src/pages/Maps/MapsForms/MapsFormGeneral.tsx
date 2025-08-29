import { Box } from '@mui/material';
import React from 'react';
import { Control, FieldArrayWithId } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import '../../../assets/styles/components.scss';
import { MapError } from '../../../components/Maps/maps.interfaces';
import { MapLayer, MapsFormData } from '../../../models/maps.model';
import MapsFormListItem from './MapsFormListItem';
import { FormMapComponentRenderProps } from './MapsFormManager';
import MapsFormMap from './MapsFormMap';

export interface MapsFormGeneralProps {
  readonly control: Control<MapsFormData>;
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
  readonly mapStyleError?: MapError;
}

function MapsFormGeneral({
  control,
  validateName,
  expandedSections,
  onToggleSection,
  onAddLayer,
  onAddPlot,
  layerForm,
  plotForm,
  layers,
  plots,
  mapErrors,
  onEditLayer,
  onDeleteLayer,
  onToggleLayerVisibility,
  showLayerForm,
  showPlotForm,
  isReadOnly,
  mapStyleError,
}: MapsFormGeneralProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';

  return (
    <Box data-testid="map-form" display="flex" flexDirection="column" gap={2}>
      <MapsFormMap
        control={control}
        validateName={validateName}
        isReadOnly={isReadOnly}
        mapStyleError={mapStyleError}
      />
      <MapsFormListItem
        title={t(`${TRANSLATION_PREFIX}.sections.layersInformation`)}
        titleButton={t(`${TRANSLATION_PREFIX}.buttons.layer`)}
        items={layers}
        expanded={expandedSections.layers}
        onToggle={() => onToggleSection('layers')}
        onAdd={onAddLayer}
        form={layerForm}
        errors={mapErrors}
        onEditItem={(item) => onEditLayer(item as MapLayer)}
        onDeleteItem={(item) => onDeleteLayer(item as MapLayer)}
        onToggleVisibility={(item) => onToggleLayerVisibility(item as MapLayer)}
        showAddButton={!showLayerForm}
        isReadOnly={isReadOnly}
      />
      <MapsFormListItem
        title={t(`${TRANSLATION_PREFIX}.sections.plotsInformation`)}
        titleButton={t(`${TRANSLATION_PREFIX}.buttons.plot`)}
        items={plots}
        expanded={expandedSections.plots}
        onToggle={() => onToggleSection('plots')}
        onAdd={onAddPlot}
        form={plotForm}
        errors={mapErrors}
        onEditItem={(item) => onEditLayer(item as MapLayer)}
        onDeleteItem={(item) => onDeleteLayer(item as MapLayer)}
        onToggleVisibility={(item) => onToggleLayerVisibility(item as MapLayer)}
        showAddButton={!showPlotForm}
        isReadOnly={isReadOnly}
      />
    </Box>
  );
}

export function MapsFormGeneralAdapter({
  control,
  validateName,
  expandedSections,
  onToggleSection,
  onAddLayer,
  onAddPlot,
  layerForm,
  plotForm,
  layers,
  plots,
  mapErrors,
  onEditLayer,
  onDeleteLayer,
  onToggleLayerVisibility,
  showLayerForm,
  showPlotForm,
  isReadOnly,
}: Readonly<FormMapComponentRenderProps<MapsFormData>>): React.ReactElement {
  return (
    <MapsFormGeneral
      control={control}
      validateName={validateName}
      expandedSections={expandedSections}
      onToggleSection={onToggleSection}
      onAddLayer={onAddLayer}
      onAddPlot={onAddPlot}
      layerForm={layerForm}
      plotForm={plotForm}
      layers={layers}
      plots={plots}
      mapErrors={mapErrors}
      onEditLayer={onEditLayer}
      onDeleteLayer={onDeleteLayer}
      onToggleLayerVisibility={onToggleLayerVisibility}
      showLayerForm={showLayerForm}
      showPlotForm={showPlotForm}
      isReadOnly={isReadOnly}
    />
  );
}

MapsFormGeneral.defaultProps = {
  layerForm: null,
  plotForm: null,
  mapStyleError: undefined,
};

export default MapsFormGeneral;
