import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, Typography } from '@mui/material';
import React from 'react';
import { Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import '../../../assets/styles/components.scss';
import { FormMapComponentRenderProps } from '../../../components/Forms/FormManager';
import PVSelect from '../../../components/Forms/PVSelect';
import PVTextField from '../../../components/Forms/PVTextField';
import { MapsFormData } from '../../../models/maps.model';
import MapsFormListItem from './MapsFormListItem';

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
      <Accordion className="accordion-style" defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>{t(`${TRANSLATION_PREFIX}.sections.mapInformation`)}</Typography>
        </AccordionSummary>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 3,
            paddingLeft: '16px',
            paddingRight: '16px',
          }}
        >
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVTextField
              name="name"
              control={control}
              label={t(`${TRANSLATION_PREFIX}.fields.name`)}
              rules={{
                required: t('common.required_field'),
                validate: validateName,
              }}
              muiProps={{
                InputProps: { className: 'input-style' },
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVTextField
              name="description"
              control={control}
              label={t(`${TRANSLATION_PREFIX}.fields.description`)}
              rules={{
                required: t('common.required_field'),
              }}
              muiProps={{
                multiline: true,
                rows: 2,
                InputProps: {
                  className: 'input-style',
                },
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVSelect
              name="scope"
              control={control}
              label={t(`${TRANSLATION_PREFIX}.fields.scope`)}
              options={[
                { label: t(`${TRANSLATION_PREFIX}.scopeTypes.PUBLIC`), value: 'PUBLIC' },
                {
                  label: t(`${TRANSLATION_PREFIX}.scopeTypes.RESTRICTED`),
                  value: 'RESTRICTED',
                },
                {
                  label: t(`${TRANSLATION_PREFIX}.scopeTypes.PRIVATE`),
                  value: 'PRIVATE',
                },
              ]}
              rules={{ required: t('common.required_field') }}
              textFieldProps={{
                fullWidth: true,
                InputProps: { className: 'input-style' },
                placeholder: t(`${TRANSLATION_PREFIX}.placeholders.scope`),
              }}
            />
          </Box>
        </Box>
      </Accordion>
      <Accordion className="accordion-style" defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>{t(`${TRANSLATION_PREFIX}.sections.mapStyleInformation`)}</Typography>
        </AccordionSummary>
        <Box sx={{ flex: '1 1 48%', maxWidth: '402px', paddingLeft: '16px', paddingRight: '16px' }}>
          <PVSelect
            name="style_url"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.style`)}
            defaultValue="liberty"
            options={[
              { label: 'Positron', value: 'positron' },
              {
                label: 'Bright',
                value: 'bright',
              },
              {
                label: 'Liberty',
                value: 'liberty',
              },
            ]}
            rules={{ required: t('common.required_field') }}
            textFieldProps={{
              fullWidth: true,
              InputProps: { className: 'input-style' },
              placeholder: t(`${TRANSLATION_PREFIX}.placeholders.style`),
            }}
          />
        </Box>
      </Accordion>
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
