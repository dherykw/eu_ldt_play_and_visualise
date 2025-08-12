import { Box } from '@mui/material';
import React from 'react';
import { Control, FieldArrayWithId } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import '../../../assets/styles/components.scss';
import { MapsFormData } from '../../../models/maps.model';
import MapsFormListItem from './MapsFormListItem';
import MapsFormMap from './MapsFormMap';
import { FormMapComponentRenderProps } from './MapsFormManager';
import { MapError } from '../../../components/Maps/maps.interfaces'; // Importar MapError

interface MapsFormGeneralProps {
  control: Control<MapsFormData>;
  validateName: (value: string) => Promise<boolean | string>;
  expandedSections: Record<string, boolean>;
  onToggleSection: (section: string) => void;
  onAddLayer: () => void;
  onAddPlot: () => void;
  layerForm?: React.ReactNode;
  plotForm?: React.ReactNode;
  layers: FieldArrayWithId<MapsFormData, 'layers', 'rhfId'>[];
  plots: FieldArrayWithId<MapsFormData, 'plots', 'id'>[];
  mapErrors: MapError[]; // Nueva prop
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
  mapErrors, // Desestructurar la nueva prop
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
        errors={mapErrors} // Pasar los errores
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
        errors={mapErrors} // Pasar los errores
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
  mapErrors, // Desestructurar la nueva prop
}: FormMapComponentRenderProps<MapsFormData>): React.ReactElement {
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
