import { Box } from '@mui/material';
import React from 'react';
import { Control, FieldArrayWithId } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import '../../../assets/styles/components.scss';
import { MapsFormData } from '../../../models/maps.model';
import MapsFormListItem from './MapsFormListItem';
import MapsFormMap from './MapsFormMap';
import { FormMapComponentRenderProps } from './MapsFormManager';
import { MapError } from '../../../components/Maps/maps.interfaces';

interface MapsFormGeneralProps {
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
}: MapsFormGeneralProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';

  return (
    <Box data-testid="map-form">
      <MapsFormMap control={control} validateName={validateName} />
      <MapsFormListItem
        title={t(`${TRANSLATION_PREFIX}.sections.layersInformation`)}
        titleButton={t(`${TRANSLATION_PREFIX}.buttons.layer`)}
        items={layers}
        expanded={expandedSections.layers}
        onToggle={() => onToggleSection('layers')}
        onAdd={onAddLayer}
        // onMenuClick={() => console.log('Layer menu')}
        form={layerForm}
        errors={mapErrors}
      />
      <MapsFormListItem
        title={t(`${TRANSLATION_PREFIX}.sections.plotsInformation`)}
        titleButton={t(`${TRANSLATION_PREFIX}.buttons.plot`)}
        items={plots}
        expanded={expandedSections.plots}
        onToggle={() => onToggleSection('plots')}
        onAdd={onAddPlot}
        // onMenuClick={() => console.log('Layer menu')}
        form={plotForm}
        errors={mapErrors}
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
    />
  );
}

MapsFormGeneral.defaultProps = {
  layerForm: null,
  plotForm: null,
};

export default MapsFormGeneral;
