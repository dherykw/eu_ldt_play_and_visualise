import { Box } from '@mui/material';
import React from 'react';
import { Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import '../../../assets/styles/components.scss';
import { FormMapComponentRenderProps } from '../../../components/Forms/FormManager';
import { MapsFormData } from '../../../models/maps.model';
import MapsFormListItem from './MapsFormListItem';
import MapsFormMap from './MapsFormMap';

interface MapsFormGeneralProps {
  control: Control<MapsFormData>;
  validateName: (value: string) => Promise<boolean | string>;
  expandedSections: Record<string, boolean>;
  onToggleSection: (section: string) => void;
  onAddLayer: () => void;
  onAddPlot: () => void;
  layerForm?: React.ReactNode;
  plotForm?: React.ReactNode;
}

const mockLayers = [
  { name: 'Roads', type: 'Line', color: '#1E88E5' },
  { name: 'Buildings', type: 'Polygon', color: '#E91E63' },
  { name: 'Rivers', type: 'Line', color: '#4CAF50' },
];

function MapsFormGeneral({
  control,
  validateName,
  expandedSections,
  onToggleSection,
  onAddLayer,
  onAddPlot,
  layerForm,
  plotForm,
}: MapsFormGeneralProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';

  return (
    <Box data-testid="map-form">
      <MapsFormMap control={control} validateName={validateName} />
      <MapsFormListItem
        title={t(`${TRANSLATION_PREFIX}.sections.layersInformation`)}
        titleButton={t(`${TRANSLATION_PREFIX}.buttons.layer`)}
        items={mockLayers}
        expanded={expandedSections.layers}
        onToggle={() => onToggleSection('layers')}
        onAdd={onAddLayer}
        // onMenuClick={() => console.log('Layer menu')}
        form={layerForm}
      />
      <MapsFormListItem
        title={t(`${TRANSLATION_PREFIX}.sections.plotsInformation`)}
        titleButton={t(`${TRANSLATION_PREFIX}.buttons.plot`)}
        items={mockLayers}
        expanded={expandedSections.plots}
        onToggle={() => onToggleSection('plots')}
        onAdd={onAddPlot}
        // onMenuClick={() => console.log('Layer menu')}
        form={plotForm}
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
    />
  );
}

MapsFormGeneral.defaultProps = {
  layerForm: null,
  plotForm: null,
};

export default MapsFormGeneral;
