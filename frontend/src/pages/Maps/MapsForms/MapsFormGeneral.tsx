import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, Typography } from '@mui/material';
import React from 'react';
import { Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { MapsFormData } from '../../../models/maps.model';
import PVTextField from '../../../components/Forms/PVTextField';
import { FormMapComponentRenderProps } from '../../../components/Forms/FormManager';
import PVSelect from '../../../components/Forms/PVSelect';
import '../../../assets/styles/components.scss';
import MapsFormListItem from './MapsFormListItem';

interface MapsFormGeneralProps {
  control: Control<MapsFormData>;
  onSubmit: (e?: React.BaseSyntheticEvent) => void;
  validateName: (value: string) => Promise<boolean | string>;
  expandedSections: Record<string, boolean>;
  onToggleSection: (section: string) => void;
}

const mockLayers = [
  { name: 'Roads', type: 'Line', color: '#1E88E5' },
  { name: 'Buildings', type: 'Polygon', color: '#E91E63' },
  { name: 'Rivers', type: 'Line', color: '#4CAF50' },
];

function MapsFormGeneral({
  control,
  onSubmit,
  validateName,
  expandedSections,
  onToggleSection,
}: MapsFormGeneralProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.maps';

  return (
    <Box component="form" onSubmit={onSubmit} data-testid="map-form">
      <Accordion className="accordion-style" defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography>{t(`${TRANSLATION_PREFIX}.sections.mapInformation`)}</Typography>
        </AccordionSummary>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 4,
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
                InputProps: { className: 'input-style' },
              }}
            />
          </Box>
          <Box sx={{ flex: '1 1 48%', maxWidth: '402px' }}>
            <PVTextField
              name="data"
              control={control}
              label={t(`${TRANSLATION_PREFIX}.fields.data`)}
              rules={{
                required: t('common.required_field'),
              }}
              muiProps={{
                InputProps: { className: 'input-style' },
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
            name="scope"
            control={control}
            label={t(`${TRANSLATION_PREFIX}.fields.style`)}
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
        onAdd={() => console.log('Add layer')}
        onMenuClick={() => console.log('Layer menu')}
      />
      <MapsFormListItem
        title={t(`${TRANSLATION_PREFIX}.sections.plotsInformation`)}
        titleButton={t(`${TRANSLATION_PREFIX}.buttons.plot`)}
        items={mockLayers}
        expanded={expandedSections.plots}
        onToggle={() => onToggleSection('plots')}
        onAdd={() => console.log('Add layer')}
        onMenuClick={() => console.log('Layer menu')}
      />
    </Box>
  );
}

export function MapsFormGeneralAdapter({
  control,
  onSubmit,
  validateName,
  expandedSections,
  onToggleSection,
}: FormMapComponentRenderProps<MapsFormData>): React.ReactElement {
  return (
    <MapsFormGeneral
      control={control}
      onSubmit={onSubmit}
      validateName={validateName}
      expandedSections={expandedSections}
      onToggleSection={onToggleSection}
    />
  );
}

export default MapsFormGeneral;
