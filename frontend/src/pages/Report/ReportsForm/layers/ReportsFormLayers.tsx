// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Accordion, AccordionSummary, Box, Typography } from '@mui/material';
import React from 'react';
import { Control } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { accordionStyleSx } from '../../../../assets/styles/ComponentStyles';
import { MapError } from '../../../../components/Maps/maps.interfaces';
import PVDataSelectLayers from '../../../../components/PVDataSelectLayers/PVDataSelectLayers';
import { LayerItem, ReportsFormData } from '../../../../models/reports.model';
import theme from '../../../../theme/theme';
import ReportsFormList from '../shared/ReportsFormList';
import ReportsFormDetailsLayers from './ReportsFormDetailsLayers';

type LayerOption = LayerItem & { [key: string]: unknown };

interface ReportsFormLayersProps {
  readonly control: Control<ReportsFormData>;
  readonly initialLayers: string[];
  readonly watchedLayers: string[];
  readonly availableLayers: LayerItem[];
  readonly selectedLayerItems: LayerItem[];
  readonly mapErrors: MapError[];
  readonly onSelectionChange: (selectedIds: (string | number)[]) => void;
  readonly onReorderLayers: (activeId: string, overId: string) => void;
  readonly onRemoveLayer: (id: string) => void;
  readonly isReadOnly?: boolean;
}

function ReportsFormLayers({
  control,
  initialLayers,
  watchedLayers,
  availableLayers,
  selectedLayerItems,
  mapErrors,
  onSelectionChange,
  onReorderLayers,
  onRemoveLayer,
  isReadOnly = false,
}: ReportsFormLayersProps): React.ReactElement {
  const { t } = useTranslation();
  const TRANSLATION_PREFIX = 'domains.reports';

  if (isReadOnly) {
    return <ReportsFormDetailsLayers selectedLayerItems={selectedLayerItems} />;
  }

  return (
    <Accordion defaultExpanded sx={accordionStyleSx}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography sx={{ ...theme.typography.labelLarge }}>
          {t(`${TRANSLATION_PREFIX}.sections.layers`)}
        </Typography>
      </AccordionSummary>
      <Box sx={{ padding: '16px' }}>
        <PVDataSelectLayers
          name="layers"
          control={control}
          label={t(`${TRANSLATION_PREFIX}.fields.layers`) + ' *'}
          placeholder={t(`${TRANSLATION_PREFIX}.placeholders.layers`)}
          DOMAIN="dataLayers"
          width="100%"
          defaultValue={initialLayers}
          onSelectionChange={onSelectionChange}
          selectedLayerIds={watchedLayers}
          options={availableLayers as LayerOption[]}
          rules={{
            required: t('common.required_field'),
            validate: (val) => (Array.isArray(val) && val.length > 0) || t('common.required_field'),
          }}
          disabled={isReadOnly}
        />
        {selectedLayerItems.length > 0 && (
          <ReportsFormList
            layers={selectedLayerItems}
            errors={mapErrors}
            onReorder={onReorderLayers}
            onRemove={onRemoveLayer}
          />
        )}
      </Box>
    </Accordion>
  );
}

export default ReportsFormLayers;
